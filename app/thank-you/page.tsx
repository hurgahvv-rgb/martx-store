import {cookies} from "next/headers";
import {redirect} from "next/navigation";
import Link from "next/link";
import {getStoreSettings} from "@/lib/store-settings";
import {prisma} from "@/lib/prisma";
import {formatPrice} from "@/lib/data";
import {getPaymentStatusLabel} from "@/lib/payment-status";
import {CopyValue} from "@/components/copy-value";

export const dynamic="force-dynamic";
export const metadata={robots:{index:false,follow:false}};
export default async function Page({searchParams}:{searchParams:Promise<{order?:string}>}){
  const {order}=await searchParams;
  if(!order||!/^ORD-[0-9]{6}$/.test(order))redirect("/cart");
  const id=(await cookies()).get("stihl-"+order)?.value;
  if(!id) redirect("/cart");
  const row=await prisma.order.findFirst({
    where:{id,orderNumber:order},
    select:{total:true,paymentStatus:true,status:true,customerPhone:true,items:{select:{productName:true,quantity:true}}}
  });
  if(!row)redirect("/cart");
  const settings=await getStoreSettings();
  const account=settings.paymentAccounts.find(a=>a.isActive&&a.number?.trim()&&a.bank?.trim()&&a.owner?.trim());
  const canceled=row.status==="CANCELED";
  const pending=!canceled&&row.paymentStatus==="PENDING";
  return <main className="mx-auto max-w-2xl px-5 py-14 text-stone-900">
    <Link href="/" className="text-sm underline">← STIHL дэлгүүр</Link>
    <h1 className="mt-8 font-serif text-4xl">{canceled?"Захиалга цуцлагдсан":"Захиалга бүртгэгдлээ"}</h1>
    <div className="my-6 flex flex-wrap items-center justify-between gap-3">
      <h2 className="text-xl font-semibold">{order}</h2>
      {!canceled&&<span className="bg-stone-100 px-3 py-2 text-sm">{getPaymentStatusLabel(row.paymentStatus)}</span>}
    </div>
    {row.items.map((item,i)=><p key={i}>{item.productName} × {item.quantity}</p>)}
    <p className="mt-4 flex justify-between border-t pt-4">Захиалгын дүн <strong>{formatPrice(row.total)}</strong></p>
    {pending&&account&&<section className="my-8 space-y-5 border border-stone-200 border-t-4 border-t-orange-500 bg-white p-6">
      <h2 className="text-xl font-semibold">Дансаар шилжүүлэх заавар</h2>
      <dl className="space-y-4 [&_dt]:text-sm [&_dt]:text-stone-500">
        <div><dt>Банк</dt><dd>{account.bank}</dd></div>
        <div><dt>Дансны дугаар</dt><dd><CopyValue value={account.number} label="Дансны дугаар"/></dd></div>
        <div><dt>Хүлээн авагч</dt><dd>{account.owner}</dd></div>
        <div><dt>Шилжүүлэх дүн</dt><dd className="font-semibold">{formatPrice(row.total)}</dd></div>
        <div><dt>Гүйлгээний утга</dt><dd><CopyValue value={order+" "+row.customerPhone} label="Гүйлгээний утга"/></dd></div>
      </dl>
    </section>}
    {pending&&<p className="my-5 leading-7">Төлбөр баталгаажсаны дараа манай менежер тантай холбогдож хүргэлтийг баталгаажуулна.</p>}
    <p>Лавлах утас <a className="underline" href="tel:+97688108101">88108101</a></p>
  </main>;
}
