"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Minus, Plus, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { CART_OPEN_EVENT, getCartQuantity, CartItem, readCart, writeCart } from "@/lib/cart";
import { formatPrice } from "@/lib/data";

function matchesCartItem(left: CartItem, right: CartItem) {
  return left.productId === right.productId && (left.variantId ? left.variantId === right.variantId : left.variant === right.variant);
}

export function CartDrawer({threshold}:{threshold:number}) {
  const panel=useRef<HTMLDialogElement>(null);
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<CartItem[]>([]);
  const isCheckout = pathname === "/checkout";
  const subtotal = useMemo(() => items.reduce((sum, item) => sum + item.price * item.quantity, 0), [items]);

  const syncCart = () => {
    setItems(readCart());
  };

  useEffect(() => {
    syncCart();

    const handleCartUpdate = () => syncCart();
    const handleOpen = () => {
      syncCart();
      if (!isCheckout) {
        setOpen(true);
      }
    };

    window.addEventListener("martx-cart-updated", handleCartUpdate);
    window.addEventListener(CART_OPEN_EVENT, handleOpen);
    window.addEventListener("storage", handleCartUpdate);

    return () => {
      window.removeEventListener("martx-cart-updated", handleCartUpdate);
      window.removeEventListener(CART_OPEN_EVENT, handleOpen);
      window.removeEventListener("storage", handleCartUpdate);
    };
  }, [isCheckout]);

  useEffect(() => {
    if (isCheckout) {
      setOpen(false);
    }
  }, [isCheckout]);

  useEffect(() => {
    const dialog = panel.current;
    if (!open || !dialog) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog.showModal();
    return () => {
      dialog.close();
      document.body.style.overflow = previous;
    };
  }, [open]);

  const saveCart = (nextItems: CartItem[]) => {
    setItems(nextItems);
    writeCart(nextItems);
  };

  const updateQuantity = (item: CartItem, quantity: number) => {
    const nextQuantity = Math.max(0, Math.min(99, quantity));
    const nextItems = items
      .map((cartItem) => (matchesCartItem(cartItem, item) ? { ...cartItem, quantity: nextQuantity } : cartItem))
      .filter((cartItem) => cartItem.quantity > 0);

    saveCart(nextItems);
  };

  const removeItem = (item: CartItem) => {
    saveCart(items.filter((cartItem) => !matchesCartItem(cartItem, item)));
  };

  const goToCheckout = () => {
    if (items.length === 0) {
      return;
    }

    setOpen(false);
    router.push("/checkout");
  };

  if (isCheckout) {
    return null;
  }

  const remaining = Math.max(0,threshold-subtotal);
  return (
    <dialog
      ref={panel}
      aria-labelledby="drawer-title"
      onCancel={()=>setOpen(false)}
      onClick={e=>{if(e.clientX<e.currentTarget.getBoundingClientRect().left)setOpen(false)}}
      className="stihl-drawer fixed inset-y-0 left-auto right-0 m-0 h-dvh max-h-none w-[380px] max-w-[96vw] bg-white text-[#2d241f] backdrop:bg-black/25"
    >
      <div className="flex h-full flex-col">
        <div className="flex h-[68px] shrink-0 items-center justify-between border-b border-[#eee] px-6">
          <h2 id="drawer-title" className="font-serif text-xl">Сагс <span className="ml-1 text-sm text-stone-500">({getCartQuantity(items)})</span></h2>
          <button onClick={()=>setOpen(false)} aria-label="Сагс хаах" className="text-[#91847b] hover:text-black"><X size={24} strokeWidth={1.5}/></button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-6">
          {threshold>0&&items.length>0&&(
            <div className="mt-4 text-[11px]">
              <div className="mb-2 h-[3px] bg-[#eee]">
                <div className="h-full bg-[#a38b6b] transition-all" style={{width:Math.min(100,subtotal/threshold*100)+"%"}}/>
              </div>
              <p aria-live="polite">{remaining?"Дахин "+formatPrice(remaining)+"-ийн бараа авбал хүргэлт үнэгүй.":"Хүргэлт үнэгүй боллоо."}</p>
            </div>
          )}
          <div className="my-8 space-y-7">
            {items.map(item=>(
              <div key={item.productId+(item.variantId??item.variant)} className="grid grid-cols-[72px_minmax(0,1fr)] gap-4">
                <Image src={item.image} alt={item.name} width={72} height={90} className="h-[90px] w-[72px] bg-stone-50 object-contain mix-blend-multiply"/>
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <Link className="truncate font-serif text-lg leading-6" href={"/products/"+item.slug} onClick={()=>setOpen(false)}>{item.name}</Link>
                    <button className="shrink-0 text-[#91847b] hover:text-black" aria-label={item.name+" барааг хасах"} onClick={()=>removeItem(item)}><X size={18}/></button>
                  </div>
                  <p className="truncate text-xs text-[#91847b]">{item.variant||item.category}</p>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-1 pr-1 sm:pr-6">
                    <div className="inline-flex items-center border border-[#eee] text-xs">
                      <button className="grid size-7 place-items-center text-[#91847b]" aria-label="Тоо хасах" onClick={()=>updateQuantity(item,item.quantity-1)}><Minus size={14}/></button>
                      <span className="min-w-8 text-center">{item.quantity}</span>
                      <button className="grid size-7 place-items-center text-[#91847b]" aria-label="Тоо нэмэх" disabled={item.quantity>=99} onClick={()=>updateQuantity(item,item.quantity+1)}><Plus size={14}/></button>
                    </div>
                    <span className="font-serif text-lg">{formatPrice(item.price*item.quantity,item.currency)}</span>
                  </div>
                </div>
              </div>
            ))}
            {!items.length&&<div className="pt-20 text-center"><p className="mb-4 font-serif text-xl">Сагс хоосон байна.</p><Link href="/products" onClick={()=>setOpen(false)} className="text-sm underline">Бараа үзэх</Link></div>}
          </div>
        </div>
        <div className="shrink-0 border-t border-[#eee] px-6 py-5">
          <div className="flex items-baseline justify-between">
            <span className="text-sm text-[#91847b]">Барааны дүн</span>
            <span className="font-serif text-2xl" aria-live="polite">{subtotal?formatPrice(subtotal):"0 ₮"}</span>
          </div>
          <p className="mb-4 mt-2 text-[11px] text-[#91847b]">Хүргэлтийн төлбөрийг дараагийн алхамд тооцно.</p>
          <button onClick={goToCheckout} disabled={!items.length} className="w-full bg-[#2d241f] px-6 py-4 text-xs font-semibold uppercase tracking-[0.16em] text-white hover:bg-black disabled:bg-stone-300">Захиалах</button>
        </div>
      </div>
    </dialog>
  );
}
