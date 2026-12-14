import { isOrderPhone } from "@/lib/order-phone";
import { NextResponse } from "next/server";
import { shouldSkipDatabaseReads } from "@/lib/database-guard";

import { randomInt } from "node:crypto";
import { FREE_SHIPPING_THRESHOLD, CartItem } from "@/lib/cart";
import { products as catalog, formatPrice } from "@/lib/data";
import { prisma } from "@/lib/prisma";
import { getStoreSettings } from "@/lib/store-settings";

type OrderRequest = {
  orderCode: string;
  total: number;
  subtotal: number;
  shippingFee: number;
  customer: {
    firstName: string;
    lastName: string;
    phone: string;
    email: string;
    city: string;
    district: string;
    address: string;
  };
  paymentMethod?: string;
  items: CartItem[];
};

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function createOrderCode() {
  return "ORD-"+randomInt(100000,1000000);
}

function getVariantLabel(variant: { color: string | null; size: string | null } | null, fallback: string) {
  if (!variant) {
    return fallback || "Standard";
  }

  return [variant.color, variant.size].filter(Boolean).join(" / ") || fallback || "Standard";
}

async function verifyOrder(order: OrderRequest): Promise<OrderRequest> {
  const settings = await getStoreSettings();
  const method=settings.paymentMethods.find(m=>m.id===order.paymentMethod&&m.isActive);
  if(method?.id!=="bank_transfer" || !settings.paymentAccounts.some(a=>a.isActive&&a.bank?.trim()&&a.owner?.trim()&&a.number?.trim()))throw new Error("Төлбөрийн хэлбэрийг шалгана уу.");
  const incomingItems = Array.isArray(order.items) ? order.items : [];

  if (incomingItems.length === 0) {
    throw new Error("Košík je prázdný.");
  }

  if (incomingItems.length > 50) {
    throw new Error("V jedné objednávce je příliš mnoho položek.");
  }

  if (shouldSkipDatabaseReads()) {
    const items = incomingItems.map(item=>{
      const product = catalog.find(p=>p.id===item.productId && p.slug===item.slug);
      if(!product || !Number.isInteger(item.quantity) || item.quantity<1 || item.quantity>99 || item.variantId)
        throw new Error("Бараа болон тоо ширхгээ шалгана уу.");
      return {productId:"",slug:product.slug,name:product.name,category:product.category,
        price:product.price,currency:"MNT",image:product.image,variant:"Үндсэн",quantity:item.quantity};
    });
    const subtotal=items.reduce((sum,i)=>sum+i.price*i.quantity,0);
    const shippingFee=subtotal>=FREE_SHIPPING_THRESHOLD?0:order.customer.city==="Ulaanbaatar"?5000:10000;
    return {...order,items,orderCode:createOrderCode(),subtotal,shippingFee,total:subtotal+shippingFee};
  }
  const productIds = Array.from(new Set(incomingItems.map((item) => item.productId).filter(Boolean)));
  const slugs = Array.from(new Set(incomingItems.map((item) => item.slug).filter(Boolean)));

  if (productIds.length === 0 && slugs.length === 0) {
    throw new Error("V košíku je nerozpoznaný produkt.");
  }

  const products = await prisma.product.findMany({
    where: {
      isActive: true,
      slug: { startsWith: "stihl-" }, currency: "MNT",
      OR: [
        ...(productIds.length ? [{ id: { in: productIds } }] : []),
        ...(slugs.length ? [{ slug: { in: slugs } }] : [])
      ]
    },
    include: {
      variants: {
        where: { isActive: true }
      }
    }
  });
  const productsById = new Map(products.map((product) => [product.id, product]));
  const productsBySlug = new Map(products.map((product) => [product.slug, product]));

  const verifiedItems = incomingItems.map((item) => {
    const product = productsById.get(item.productId) ?? productsBySlug.get(item.slug);
    const quantity = Math.max(1, Math.min(99, Math.floor(Number(item.quantity) || 0)));

    if (!product) {
      throw new Error("Бараа худалдаанд байхгүй байна.");
    }

    const variant = item.variantId ? product.variants.find((entry) => entry.id === item.variantId) ?? null : null;
    if((product.variants.length&&!variant)||(variant?.price??product.price)<=0)throw new Error("Барааны хувилбар, үнийг шалгана уу.");
    const availableStock = variant ? variant.stock : product.stock;

    if (quantity > availableStock) {
      throw new Error(`${product.name} барааны үлдэгдэл хүрэлцэхгүй байна.`);
    }

    return {
      productId: product.id,
      slug: product.slug,
      name: product.name,
      category: product.category,
      price: variant?.price ?? product.price,
      currency: product.currency,
      image: variant?.image ?? product.image,
      variantId: variant?.id,
      variant: getVariantLabel(variant, item.variant),
      quantity
    };
  });
  const subtotal = verifiedItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const qualifiesForFreeShipping = settings.freeShippingThreshold > 0 && subtotal >= settings.freeShippingThreshold;
  const isUlaanbaatar = order.customer.city === "Ulaanbaatar";
  const shippingFee = qualifiesForFreeShipping ? 0 : isUlaanbaatar ? settings.shippingUlaanbaatarFee : settings.shippingProvinceFee;

  return {
    ...order,
    orderCode: createOrderCode(),
    items: verifiedItems,
    subtotal,
    shippingFee,
    total: subtotal + shippingFee
  };
}

async function saveOrder(order: OrderRequest) {
  return prisma.$transaction(async (tx) => {
    const savedOrder = await tx.order.create({
      data: {
        orderNumber: order.orderCode,
        status: "PENDING",
        paymentStatus: "PENDING",
        subtotal: order.subtotal,
        shippingFee: order.shippingFee,
        total: order.total,
        paymentMethod: order.paymentMethod || "bank_transfer",
        customerName: `${order.customer.firstName} ${order.customer.lastName}`.trim() || "Jméno neuvedeno",
        customerEmail: order.customer.email || null,
        customerPhone: order.customer.phone,
        shippingCity: order.customer.city,
        shippingDistrict: order.customer.district || null,
        shippingAddress: order.customer.address,
        items: {
          create: order.items.map((item) => ({
            productId: item.productId || undefined,
            productName: item.name,
            variant: item.variant,
            quantity: item.quantity,
            price: item.price
          }))
        }
      }
    });

    for (const item of order.items) {
      if (!item.productId) continue;
      if (item.variantId) {
        const result=await tx.productVariant.updateMany({
          where:{id:item.variantId,isActive:true,stock:{gte:item.quantity}},
          data:{stock:{decrement:item.quantity}}
        });
        if(!result.count)throw new Error("Үлдэгдэл хүрэлцэхгүй байна.");
      }
      const result=await tx.product.updateMany({
        where:{id:item.productId,isActive:true,stock:{gte:item.quantity}},
        data:{stock:{decrement:item.quantity}}
      });
      if(!result.count)throw new Error("Үлдэгдэл хүрэлцэхгүй байна.");
    }

    return savedOrder;
  });
}

async function renderOrderEmail(order: OrderRequest, savedToDatabase: boolean) {
  const settings = await getStoreSettings();
  const customerName = `${order.customer.firstName} ${order.customer.lastName}`.trim();
  const paymentMethod = settings.paymentMethods.find((method) => method.id === order.paymentMethod);
  const paymentAccounts = settings.paymentAccounts.filter((account) => account.isActive);
  const items = order.items
    .map(
      (item) => `
        <tr>
          <td style="padding: 10px; border-bottom: 1px solid #e5e7eb;">${escapeHtml(item.name)}</td>
          <td style="padding: 10px; border-bottom: 1px solid #e5e7eb;">${escapeHtml(item.variant)}</td>
          <td style="padding: 10px; border-bottom: 1px solid #e5e7eb;">${item.quantity}</td>
          <td style="padding: 10px; border-bottom: 1px solid #e5e7eb;">${formatPrice(item.price * item.quantity, item.currency)}</td>
        </tr>
      `
    )
    .join("");

  return `
    <div style="font-family: Arial, sans-serif; color: #111827; line-height: 1.6;">
      <h1 style="margin: 0 0 12px;">Nová objednávka: ${escapeHtml(order.orderCode)}</h1>
      <p style="margin: 0 0 24px;">V obchodě STIHL byla vytvořena nová objednávka.</p>
      <p><strong>Database:</strong> ${savedToDatabase ? "Uloženo" : "Neuloženo, zkontrolujte DATABASE_URL"}</p>

      <h2>Zákazník</h2>
      <p>
        <strong>Jméno:</strong> ${escapeHtml(customerName || "Jméno neuvedeno")}<br />
        <strong>Telefon:</strong> ${escapeHtml(order.customer.phone)}<br />
        <strong>E-mail:</strong> ${escapeHtml(order.customer.email)}<br />
        <strong>Město:</strong> ${escapeHtml(order.customer.city)}<br />
        <strong>Doplňující údaj:</strong> ${escapeHtml(order.customer.district)}<br />
        <strong>Adresa:</strong> ${escapeHtml(order.customer.address)}
      </p>

      <h2>Produkty</h2>
      <table style="width: 100%; border-collapse: collapse;">
        <thead>
          <tr>
            <th align="left" style="padding: 10px; border-bottom: 2px solid #111827;">Produkt</th>
            <th align="left" style="padding: 10px; border-bottom: 2px solid #111827;">Varianta</th>
            <th align="left" style="padding: 10px; border-bottom: 2px solid #111827;">Množství</th>
            <th align="left" style="padding: 10px; border-bottom: 2px solid #111827;">Cena</th>
          </tr>
        </thead>
        <tbody>${items}</tbody>
      </table>

      <h2>Platba</h2>
      <p>
        <strong>Mezisoučet:</strong> ${formatPrice(order.subtotal, "MNT")}<br />
        <strong>Doprava:</strong> ${formatPrice(order.shippingFee, "MNT")}<br />
        <strong>Celkem:</strong> ${formatPrice(order.total, "MNT")}<br />
        <strong>Způsob platby:</strong> ${escapeHtml(paymentMethod?.label ?? "Bankovní převod")}<br />
        <strong>Гүйлгээний утга:</strong> ${order.orderCode} ${escapeHtml(order.customer.phone)}
      </p>

      <h2>Účet</h2>
      ${paymentAccounts
        .map(
          (account) => `
            <p>
              <strong>${escapeHtml(account.bank)}</strong><br />
              ${escapeHtml(account.owner)}<br />
              ${escapeHtml(account.number)}
            </p>
          `
        )
        .join("")}
      <p>Гүйлгээний утгад захиалгын дугаар болон утсаа бичнэ үү.</p>
    </div>
  `;
}

async function sendOrderEmail(order: OrderRequest, savedToDatabase: boolean) {
  const resendApiKey = process.env.RESEND_API_KEY;
  const orderEmail = process.env.STIHL_ORDER_EMAIL;
  const fromEmail = process.env.ORDER_FROM_EMAIL ?? "STIHL <onboarding@resend.dev>";

  if (!resendApiKey || !orderEmail) {
    throw new Error("Chybí nastavení e-mailu. Je potřeba RESEND_API_KEY a ORDER_EMAIL.");
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${resendApiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      from: fromEmail,
      to: [orderEmail],
      subject: `STIHL nová objednávka ${order.orderCode}`,
      html: await renderOrderEmail(order, savedToDatabase)
    })
  });

  if (!response.ok) {
    console.error("Order email send failed", await response.text());
    throw new Error("E-mailové oznámení se nepodařilo odeslat. E-mailová služba ještě není plně nastavena.");
  }
}

export async function POST(request: Request) {

  const rawOrder = (await request.json().catch(()=>null)) as OrderRequest;

  if (!rawOrder?.customer || !Array.isArray(rawOrder.items) || !rawOrder.items.length ||
      ![rawOrder.customer.firstName,rawOrder.customer.city,rawOrder.customer.district,rawOrder.customer.address]
        .every(field=>typeof field==="string"&&field.trim()&&field.length<=500)) {
    return NextResponse.json({ error: "Захиалгын мэдээлэл дутуу байна." }, { status: 400 });
  }

  if (!isOrderPhone(rawOrder.customer.phone)) {
    return NextResponse.json({ error: "Утасны дугаараа 8 цифрээр зөв оруулна уу." }, { status: 400 });
  }

  let order: OrderRequest;

  try {
    order = await verifyOrder(rawOrder);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error && /[а-яөү]/i.test(error.message) ? error.message : "Захиалгын мэдээллээ шалгана уу." },
      { status: 400 }
    );
  }

  if (rawOrder.total!==order.total) return NextResponse.json({error:"Үнэ өөрчлөгдсөн байна. Хуудсаа шинэчилж дүнг шалгана уу."},{status:409});
  let saved;
  try {
    for(let attempt=0;attempt<5;attempt++){
      try {saved=await saveOrder(order);break}
      catch(error){
        if((error as {code?:string})?.code!=="P2002")throw error;
        order.orderCode=createOrderCode();
      }
    }
    if(!saved)throw new Error("order number unavailable");
  } catch {
    return NextResponse.json({error:"Захиалга хадгалагдсангүй. Барааны үлдэгдлийг шалгана уу."},{status:409});
  }
  if(process.env.STIHL_ORDER_EMAIL) try {await sendOrderEmail(order,true)} catch {console.error("Захиалгын мэдэгдэл илгээгдсэнгүй",order.orderCode)}
  const response=NextResponse.json({ok:true,savedToDatabase:true,orderCode:order.orderCode,total:order.total});
  response.cookies.set("stihl-"+order.orderCode,saved.id,{
    httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"lax",path:"/thank-you",maxAge:86400*7
  });
  return response;
}

