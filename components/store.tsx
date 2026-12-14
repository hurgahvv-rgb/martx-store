"use client";
import {useEffect,useState} from "react";
import {ArrowRight,ArrowUpRight,ShoppingBag,Search,X,Menu,Plus,Minus} from "lucide-react";
import {CartDrawer} from "./cart-drawer";
import {openCartDrawer,readCart,writeCart,createCartItem,addCartItem,getCartQuantity,CartItem} from "@/lib/cart";
import {formatPrice} from "@/lib/data";
import type {Product} from "@/lib/types";
import Link from "next/link";
import {ProductShowcase} from "@/components/product-showcase";
import {ReviewSection} from "@/components/review-section";
import Image from "next/image";
import "./store.css";

export function Store({products,mode="home",slug,demo,initialImage,threshold}:{threshold:number,initialImage?:string,demo:boolean,products:Product[],mode?:string,slug?:string}){
 const [items,setItems]=useState<CartItem[]>([]);
 const [query,setQuery]=useState("");
 const [category,select]=useState("Бүгд");
 const [menu,toggle]=useState(false);
 const [search,show]=useState(false);
 const [chosenImage,selectImage]=useState(initialImage);
 const [variantId,pick]=useState("");
 useEffect(()=>{
  const sync=()=>setItems(readCart());
  sync();
  window.addEventListener("martx-cart-updated",sync);
  window.addEventListener("storage",sync);
  return ()=>{window.removeEventListener("martx-cart-updated",sync);window.removeEventListener("storage",sync)};
 },[]);
 const active=products.find(p=>p.slug===slug);
 const variant=active?.variants?.find(v=>v.id===variantId)??active?.variants?.[0];
 const price=variant?.price??active?.price??0;
 const available=(variant?.stock??active?.stock??1)>0&&price>0;
 const chosen=active&&createCartItem(active,[variant?.color,variant?.size].filter(Boolean).join(" / "),1,variant?.id);
 const home=mode==="home";
 const cart=mode==="cart";
 const list=products.filter(p=>p!==active&&(category==="Бүгд"||category===p.category)&&(p.name+" "+p.category).toLowerCase().includes(query.trim().toLowerCase()));
 function change(index:number,delta:number){
  writeCart(items.map((item,i)=>i===index?{...item,quantity:item.quantity+delta}:item).filter(i=>i.quantity>0));

 }
 return <><CartDrawer threshold={threshold}/><div className="tools">
 <header><div className="wrap bar">
 <Link href="/"><Image src="/stihl/logo.svg" width={126} height={55} alt="STIHL"/></Link>
 <nav className={menu?"open":""} onClick={()=>toggle(false)}>
 <Link href="/products">Бүх бараа</Link><Link href="/categories">Ангилал</Link>
 <Link href="/#featured">Онцлох бараа</Link><Link href="/#about">Бидний тухай</Link></nav>
 <button aria-label="Хайх" onClick={()=>{show(!search);setQuery("");toggle(false)}}>{search?<X/>:<Search/>}</button>
 <button className="bag" onClick={openCartDrawer}><ShoppingBag/> Сагс <b>{getCartQuantity(items)}</b></button>
 <button className="mobile" aria-label="Цэс" onClick={()=>{toggle(!menu);show(false);setQuery("")}}>{menu?<X/>:<Menu/>}</button>
 </div></header>
 {demo&&<div className="trial">Туршилтын үнэ · Бодит төлбөр авахгүй <Link href="/demo-orders">Төлбөрийн хяналт →</Link></div>}
 {search&&<div className="wrap"><input autoFocus placeholder="Барааны нэр, ангиллаар хайх" value={query} onChange={e=>setQuery(e.target.value)}/></div>}
 {!search&&home&&<section className="hero"><div className="wrap">
 <small>STIHL • Модны арчилгаа</small>
 <h1>Гинжин хөрөө</h1>
 <p>Түлээ бэлтгэх, мод тайрах ажилдаа тохирох хөрөөг сонгоорой.</p>
 <div className="actions"><Link className="cta" href={"/products/"+(products.find(p=>p.slug==="stihl-chainsaw")??products[0]).slug}>Дэлгэрэнгүй <ArrowRight size={19}/></Link><Link href="/products">Бүх барааг үзэх <ArrowUpRight size={18}/></Link></div>
 </div></section>}
 </div>
 {!search&&active&&<ProductShowcase product={active} selectedImage={chosenImage??variant?.image??active.image}>
 <div><small>{active.category}</small><h1>{active.name}</h1>
 {variant&&<select aria-label="Хувилбар" value={variant.id} onChange={e=>{pick(e.target.value);selectImage(active.variants?.find(v=>v.id===e.target.value)?.image??active.image)}}>{active.variants?.map(v=><option key={v.id} value={v.id}>{[v.color,v.size].filter(Boolean).join(" / ")||v.sku||"Үндсэн"}</option>)}</select>}
 <strong>{formatPrice(price,active.currency)}</strong>
 <div className="actions"><button disabled={!available} className="cta" onClick={()=>{if(chosen){sessionStorage.setItem("stihl-direct",JSON.stringify(chosen));window.location.assign("/checkout?buy=1")}}}>{available?"Шууд авах":"Захиалах боломжгүй"}</button>
 <button disabled={!available} className="outlineBtn" onClick={()=>{if(chosen){addCartItem(chosen);openCartDrawer()}}}>Сагсанд нэмэх <Plus size={18}/></button></div>
 </div></ProductShowcase>}
 {active&&!search&&<ReviewSection key={active.slug} slug={active.slug} initialReviews={active.reviews??[]}/>}
 <div className="tools">
 {!search&&cart?<section className="wrap blockstore"><h2>Сагс</h2>
 {!items.length?<p>Сагс хоосон байна. <Link href="/products"><u>Бүх барааг үзэх</u></Link></p>:<>
 {items.map((item,i)=><div className="rowitem" key={item.productId+item.variantId}><Image width={90} height={70} src={item.image} alt=""/><Link href={"/products/"+item.slug}>{item.name} {item.variant}<br/>{formatPrice(item.price*item.quantity)}</Link><button aria-label="Хасах" onClick={()=>change(i,-1)}><Minus/></button>{item.quantity}<button disabled={item.quantity>=99} aria-label="Нэмэх" onClick={()=>change(i,1)}><Plus/></button></div>)}
 <div className="actions"><strong>Нийт {formatPrice(items.reduce((sum,i)=>sum+i.price*i.quantity,0))}</strong>
 <Link className="cta" href="/checkout">Захиалах <ArrowRight/></Link><Link href="/products">Бараа нэмж сонгох</Link></div></>}
 </section>:<section className="wrap blockstore" id="featured">
 <div className="heading"><div><small>STIHL багаж</small><h2>{search?"Хайлтын үр дүн":home?"Онцлох бараа":active?"Бусад бараа":mode==="categories"?"Ангилал":"Бүх бараа"}</h2></div>
 {home&&!search&&<Link href="/products">Бүх барааг үзэх <ArrowRight size={18}/></Link>}</div>
 {(!home&&!active||search)&&<div className="filters">{["Бүгд",...new Set(products.map(p=>p.category))].map(c=><button key={c} aria-pressed={category===c} onClick={()=>select(c)}>{c}</button>)}</div>}
 <div className="cards">{list.slice(0,(home||active)&&!search?3:undefined).map(p=><Link key={p.id} href={"/products/"+p.slug}>
 <Image src={p.image} width={440} height={300} alt={p.name}/><div><small>{p.category}</small><h3>{p.name}</h3><p>{p.description}</p>
 <strong>{formatPrice(p.price,p.currency)}<ArrowUpRight/></strong></div></Link>)}</div>
 {!list.length&&<p>Тохирох бараа олдсонгүй.</p>}</section>}
 {home && !search && (
   <section id="about" className="wrap split">
     <Image width={620} height={350} src="/stihl/52.jpg" alt="Өвлийн ойд ажиллаж буй хүн"/>
     <div>
       <small>БИДНИЙ ТУХАЙ</small>
       <h2>Altai Log Home ХХК</h2>
       <p>Бид дүнзэн болон модон каркасан барилга угсралтын салбарт олон жилийн туршлагатай, мэргэжлийн хамт олон юм. Мод боловсруулах болон барилга угсралтын хүнд нөхцөлд шалгарсан дэлхийн тэргүүлэгч <b>Германы STIHL брэндийн албан ёсны борлуулагчаар</b> ажиллаж, хэрэглэгчдэдээ чанар, найдвартай байдлыг санал болгож байна.</p>
       <p>Манай дэлгүүрээс та барилгын гинжин хөрөөнөөс эхлээд ой мод, цэцэрлэгжүүлэлт, талбай цэвэрлэгээний зориулалттай STIHL-ийн бүх төрлийн багаж хэрэгсэл, сэлбэгийг албан ёсны баталгаа, мэргэжлийн зөвлөгөөний хамт авах боломжтой.</p>
     </div>
   </section>
 )}
 </div>
 </>
}
