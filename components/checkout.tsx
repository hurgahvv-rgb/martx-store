"use client";
import {useEffect,useState,type FormEvent} from "react";
import {districts,soums} from "@/lib/locations";
import {isOrderPhone,phonePattern} from "@/lib/order-phone";
import Link from "next/link";
import {formatPrice} from "@/lib/data";
import {type CartItem,readCart,writeCart,createCartItem} from "@/lib/cart";
import type {Product} from "@/lib/types";
import {getPaymentStatusLabel,paymentStatuses} from "@/lib/payment-status";
import {orderStatusLabels,orderStatuses} from "@/lib/order-status";
import "./store.css";

type SampleOrder={
 code:string; date:string; lines:string[]; total:number; method:string;
 payment:typeof paymentStatuses[number]; state:typeof orderStatuses[number];
};
const key="stihl-trial-orders";
function historyList():SampleOrder[]{return JSON.parse(localStorage.getItem(key)??"[]")}
type Props={demo:boolean;catalog:Product[];methods:{id:string;label:string}[];cityFee:number;provinceFee:number;threshold:number};

export function Checkout({demo,catalog,methods,cityFee,provinceFee,threshold}:Props){
 const [items,setItems]=useState<CartItem[]>([]);
 const [city,setCity]=useState("Ulaanbaatar");
 const method=methods[0]?.id;
 const [region,setRegion]=useState("");
 const urban=city==="Ulaanbaatar";
 const areas=urban?Object.keys(districts):Object.keys(soums);
 const localities=urban
   ? Array.from({length:districts[region]??0},(_,i)=>(i+1)+"-р хороо")
   : soums[region]??[];
 const [error,warn]=useState("");
 const [busy,lock]=useState(false);
 const [direct,buy]=useState(false);
 useEffect(()=>{
  const single=new URLSearchParams(location.search).has("buy");
  buy(single);
  try{
   const rows:CartItem[]=single?[JSON.parse(sessionStorage.getItem("stihl-direct")??"null")].filter(Boolean):readCart();
   setItems(rows.map(i=>{
    const p=catalog.find(p=>p.id===i.productId);
    const v=p?.variants?.find(v=>v.id===i.variantId);
    if(!p||(p.variants?.length&&!v)||(v?.stock??p.stock??99)<i.quantity||(v?.price??p.price)<=0)throw Error();
    return createCartItem(p,i.variant,i.quantity,v?.id);
   }));
  }catch{warn("Барааны үнэ, үлдэгдэл өөрчлөгдсөн байна. Бараагаа дахин сонгоно уу.")}
 },[catalog]);
 const subtotal=items.reduce((sum,i)=>sum+i.price*i.quantity,0);
 const shipping=!items.length?0:threshold>0&&subtotal>=threshold?0:city==="Ulaanbaatar"?cityFee:provinceFee;
 const total=subtotal+shipping;
 const lines=items.map(i=>[i.name,i.variant,"×",i.quantity].filter(Boolean).join(" "));
 const [customer,setCustomer]=useState({firstName:"",lastName:"",email:"",phone:"",district:"",address:""});
 const updateCustomer=(key:keyof typeof customer,value:string)=>setCustomer(prev=>({...prev,[key]:value}));
 function changeRegion(next:string){
   setRegion(next);
   setCustomer(prev=>({...prev,district:"",address:""}));
   warn("");
 }
 const [companyOpen,setCompanyOpen]=useState(false);
 const [noteOpen,setNoteOpen]=useState(false);
 const [company,setCompany]=useState("");
 const [note,setNote]=useState("");
 const qualifiesForFreeShipping=threshold>0&&subtotal>=threshold;
 const money=(n:number)=>n?formatPrice(n):"0 ₮";
 const deliveryOptions=[
   {id:"Ulaanbaatar",label:"Улаанбаатар",helper:"Хот доторх хүргэлт",fee:cityFee},
   {id:"Province",label:"Орон нутаг",helper:"Аймаг, сум руу хүргүүлэх",fee:provinceFee}
 ];
 async function submit(e:FormEvent<HTMLFormElement>){
  e.preventDefault();
  if(busy||!items.length||!method)return;
  if(!region||!customer.firstName.trim()||!customer.address.trim()||!customer.district.trim())return warn("Нэр, хүргэлтийн хаягаа бүрэн оруулна уу.");
  if(!isOrderPhone(customer.phone))return warn("Утасны дугаараа шалгана уу.");
  lock(true);warn("");
  try{
   let url="/thank-you";
   if(demo){
    const code="TEST-"+Date.now();
    const row:SampleOrder={code,date:new Date().toLocaleString("mn-MN"),lines,total,method:methods.find(m=>m.id===method)!.label,payment:"PENDING",state:"PENDING"};
    localStorage.setItem(key,JSON.stringify([row,...historyList()]));
    url+="?demo="+code;
   }else{
    const details={...customer,city:urban?"Ulaanbaatar":region,district:urban?region+" дүүрэг, "+customer.district:customer.district+" сум",address:[customer.address,companyOpen&&company,noteOpen&&note].filter(Boolean).join(" · ")};
    const res=await fetch("/api/orders",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({customer:details,items,paymentMethod:method})});
    const data=await res.json();
    if(!res.ok){warn(data.error||"Захиалга бүртгэж чадсангүй.");lock(false);return}
    sessionStorage.setItem("stihl-receipt",JSON.stringify({code:data.orderCode,total:data.total,method,phone:customer.phone}));
   }
   if(direct) sessionStorage.removeItem("stihl-direct");else writeCart([]);
   location.replace(url);
  }catch{warn("Захиалгын төлөвийг шалгаж чадсангүй. Хадгалалт болон холболтоо шалгана уу.");lock(false)}
 }
  return (
    <form onSubmit={submit} className="public-shell min-h-screen bg-white">
      <div className="mx-auto grid max-w-6xl gap-12 px-5 py-14 sm:px-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:px-8 lg:py-20">
        <div className="max-w-2xl">
          <Link href="/" className="mb-6 inline-block text-sm text-stone-600">← STIHL дэлгүүр</Link>
          <h1 className="font-serif text-5xl font-normal tracking-tight text-stone-950">Захиалга</h1>

          <section className="mt-12 border-b border-stone-200 pb-8">
            <h2 className="text-xl font-medium text-stone-950">Таны мэдээлэл</h2>
            <CheckoutInput label="Цахим шуудан (заавал биш)" value={customer.email} onChange={(value) => updateCustomer("email", value)} type="email" />
            <div className="grid gap-6 sm:grid-cols-2">
              <CheckoutInput label="Нэр" value={customer.firstName} onChange={(value) => updateCustomer("firstName", value)} />
              <CheckoutInput label="Овог" value={customer.lastName} onChange={(value) => updateCustomer("lastName", value)} />
            </div>
            <CheckoutInput
              label="Утасны дугаар"
              value={customer.phone}
              onChange={(value) => updateCustomer("phone", value)}
              type="tel"
              inputMode="numeric"
              helper="Утасны дугаараа 8 оронтой бичнэ үү."
            />
          </section>

          <section className="border-b border-stone-200 py-8">
            <h2 className="text-xl font-medium text-stone-950">Хүргэлт</h2>
            <div className="mt-7 space-y-5">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-stone-400">Улс</p>
                <p className="mt-5 border-b border-stone-200 pb-4 text-sm text-stone-950">Монгол Улс</p>
              </div>

              {threshold > 0 && !qualifiesForFreeShipping ? (
                <div className="text-sm text-stone-500">
                  <p>
                    Нэмж {money(threshold - subtotal)}-ийн бараа авбал хүргэлт үнэгүй.
                  </p>
                  <div className="mt-3 h-1.5 bg-stone-100">
                    <div
                      className="h-full bg-[#9f8767]"
                      style={{ width: `${Math.min(100, (subtotal / threshold) * 100)}%` }}
                    />
                  </div>
                </div>
              ) : null}

              <div className="grid gap-2">
                {deliveryOptions.map((option) => (
                  <label
                    key={option.id}
                    className={[
                      "flex cursor-pointer items-center justify-between border px-4 py-4 text-sm transition",
                      city === option.id ? "border-stone-950" : "border-stone-200 hover:border-stone-400"
                    ].join(" ")}
                  >
                    <span className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="delivery"
                        checked={city === option.id}
                        onChange={() => {setCity(option.id);changeRegion("")}}
                        className="h-4 w-4 accent-stone-950"
                      />
                      <span>
                        <span className="block text-stone-950">{option.label}</span>
                        <span className="mt-1 block text-xs text-stone-500">{option.helper}</span>
                      </span>
                    </span>
                    <span className="shrink-0 text-stone-600">
                      {qualifiesForFreeShipping ? "Үнэгүй" : money(option.fee)}
                    </span>
                  </label>
                ))}
              </div>

              <div className="grid gap-6 sm:grid-cols-2">
                <AreaSelect label={urban?"Дүүрэг":"Аймаг"} options={areas} value={region} onChange={changeRegion}/>
                <AreaSelect label={urban?"Хороо":"Сум"} options={localities} value={customer.district}
                  onChange={value=>updateCustomer("district",value)}/>
              </div>
              <CheckoutInput label={urban?"Гудамж, байр, орц, тоот":"Баг, гудамж, тоот"} value={customer.address} onChange={value=>updateCustomer("address",value)} />
            </div>
          </section>

          <section className="border-b border-stone-200 py-8">
            <h2 className="text-xl font-medium text-stone-950">Төлбөрийн хэлбэр</h2>
            {methods.map(m=>(
              <label key={m.id} className="mt-6 flex cursor-pointer items-start gap-3 text-sm text-stone-950">
                <input className="mt-0.5 h-4 w-4 accent-stone-950" type="radio" name="payment" checked readOnly value={m.id}/>
                {m.label}
              </label>
            ))}
            {!methods.length&&<p className="mt-4">Төлбөрийн тохиргоо хийгдээгүй байна.</p>}
          </section>
          <section className="border-b border-stone-200 py-8">
            <h2 className="text-xl font-medium text-stone-950">Нэмэлт сонголт</h2>
            <div className="mt-6 divide-y divide-stone-100 text-sm">
              <OptionToggle open={companyOpen} onClick={()=>setCompanyOpen(!companyOpen)} title="Байгууллагын нэрээр захиалах"/>
              {companyOpen&&<CheckoutInput label="Байгууллагын нэр, регистр" value={company} onChange={setCompany}/>}
              <OptionToggle open={noteOpen} onClick={()=>setNoteOpen(!noteOpen)} title="Захиалгад тайлбар нэмэх"/>
              {noteOpen&&<CheckoutInput label="Тайлбар" value={note} onChange={setNote}/>}
            </div>
          </section>
          <div className="mt-8 bg-[#e8ded0] px-5 py-4 text-sm leading-7 text-[#876947]">
            ✦ {demo?"Туршилтын захиалга. Бодит төлбөр авахгүй.":"Захиалгаа баталгаажуулсны дараа дансны мэдээлэл харагдана."}
          </div>
          <label className="mt-8 flex cursor-pointer items-start gap-3 text-sm leading-6 text-stone-600">
            <input type="checkbox" required className="mt-1 h-4 w-4 accent-stone-950"/>
            Захиалгын мэдээлэл, хүргэлтийн хаяг, төлөх дүнг шалгалаа.
          </label>
          {error ? (
            <p className="mt-6 border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-700">{error}</p>
          ) : null}

          <button
            type="submit"
            disabled={!items.length || busy || !method}
            className="mt-6 w-full bg-[#2d241f] px-6 py-4 text-xs font-bold uppercase tracking-[0.22em] text-white transition hover:bg-black disabled:cursor-not-allowed disabled:bg-stone-300"
          >
            {busy ? "Илгээж байна…" : `Захиалга баталгаажуулах · ${money(total)}`}
          </button>
        </div>

        <aside className="h-fit bg-[#f8f7f5] p-6 lg:sticky lg:top-28">
          <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-stone-400">Захиалгын хураангуй</p>

          <div className="mt-5 divide-y divide-stone-200">
            {items.length > 0 ? (
              items.map((item) => (
                <div key={`${item.productId}-${item.variant}`} className="py-4">
                  <div className="flex items-start justify-between gap-4 text-sm">
                    <div className="min-w-0">
                      <p className="truncate text-stone-950">{item.name}</p>
                      <p className="mt-1 text-xs text-stone-500">
                        {item.variant || "Үндсэн"} · × {item.quantity}
                      </p>
                    </div>
                    <p className="shrink-0 text-stone-950">{money(item.price * item.quantity)}</p>
                  </div>
                </div>
              ))
            ) : (
              <p className="py-4 text-sm leading-6 text-stone-500">Сагс хоосон байна. <Link href="/products" className="underline">Бараа үзэх</Link></p>
            )}
          </div>

          <div className="mt-4 space-y-4 border-t border-stone-200 pt-5 text-sm text-stone-600">
            <SummaryRow label="Барааны дүн" value={money(subtotal)} />
            <SummaryRow label="Хүргэлт" value={items.length > 0 ? money(shipping) : money(0)} />
            {qualifiesForFreeShipping ? <SummaryRow label="Үнэгүй хүргэлт" value="Тийм" /> : null}
            <div className="flex items-end justify-between border-t border-stone-200 pt-5">
              <span>Нийт</span>
              <span className="font-serif text-3xl text-stone-950">{money(total)}</span>
            </div>
          </div>

          <Link href="/cart" className="mt-6 block text-sm text-stone-600 underline">Сагсаа үзэх</Link>
        </aside>
      </div>
    </form>
  );
}

function AreaSelect({label,options,value,onChange}:{
  label:string; options:string[]; value:string; onChange:(value:string)=>void;
}){
  return (
    <label className="block min-w-0">
      <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-stone-500">{label}</span>
      <select required disabled={!options.length} value={value} onChange={e=>onChange(e.target.value)}
        className="mt-3 w-full border-b border-stone-200 bg-transparent py-3 text-base text-stone-950 focus:border-stone-950 disabled:text-stone-400">
        <option value="">{label} сонгох</option>
        {options.map(option=><option key={option} value={option}>{option}</option>)}
      </select>
    </label>
  );
}

function CheckoutInput({
  label,
  value,
  onChange,
  type = "text",
  inputMode,
  helper
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  inputMode?: "numeric";
  helper?: string;
}) {
  return (
    <label className="mt-6 block">
      <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-stone-400">{label}</span>
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        type={type}
        inputMode={inputMode}
        required={type==="tel"}
        pattern={type==="tel"?phonePattern:undefined}
        autoComplete={type==="tel"?"tel-national":undefined}
        onInvalid={e=>{if(type==="tel")e.currentTarget.setCustomValidity("Утасны дугаараа 8 цифрээр зөв оруулна уу.")}}
        onInput={e=>e.currentTarget.setCustomValidity("")}
        className="mt-3 w-full border-0 border-b border-stone-200 bg-transparent px-0 py-3 text-base text-stone-950 outline-none transition placeholder:text-stone-300 focus:border-stone-950 focus:ring-0"
      />
      {type==="tel" && value && !isOrderPhone(value) ? <span className="mt-2 block text-xs text-red-700">Утасны дугаараа 8 цифрээр зөв оруулна уу.</span> : helper ? <span className="mt-2 block text-xs text-stone-400">{helper}</span> : null}
    </label>
  );
}

function OptionToggle({ title, open, onClick }: { title: string; open: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-3 py-3 text-left text-stone-950 transition hover:text-stone-600"
    >
      <span className="w-3 text-center text-stone-500">{open ? "-" : "+"}</span>
      <span>{title}</span>
    </button>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <span>{label}</span>
      <span className="text-stone-950">{value}</span>
    </div>
  );
}
export function DemoOrders({receipt=false}:{receipt?:boolean}){
 const [rows,set]=useState<SampleOrder[]>([]);
 useEffect(()=>{
  function load(){
   const id=new URLSearchParams(location.search).get("demo");
   set(historyList().filter(row=>!receipt||row.code===id));
  }
  load();window.addEventListener("storage",load);window.addEventListener("pageshow",load);
  return ()=>{window.removeEventListener("storage",load);window.removeEventListener("pageshow",load)};
 },[receipt]);
 function update(code:string,patch:Partial<SampleOrder>){
  const next=historyList().map(r=>r.code===code?{...r,...patch}:r);
  localStorage.setItem(key,JSON.stringify(next));set(next.filter(r=>!receipt||r.code===code));
 }
 return <main className="tools"><div className="checkout">
 <Link href="/">← STIHL дэлгүүр</Link><h2>{receipt?"Туршилтын захиалга":"Захиалга, төлбөрийн хяналт"}</h2>
 <div className="trial">Зөвхөн энэ хөтөч дээр хадгална. Бодит төлбөр авахгүй.</div>
 {!rows.length&&<p>Туршилтын захиалга алга.</p>}
 {rows.map(r=><section key={r.code}><small>{r.date}</small><h3>{r.code}</h3>
 {r.lines.map((line,n)=><p key={n}>{line}</p>)}
 <strong>{formatPrice(r.total)} · {r.method}</strong>
 {receipt?<><p>{orderStatusLabels[r.state]} · {getPaymentStatusLabel(r.payment)}</p>
 {r.payment==="PENDING"&&r.state!=="CANCELED"&&<button className="cta" onClick={()=>update(r.code,{payment:"CONFIRMED",state:"PAID"})}>Төлбөр төлж турших</button>}</>:<>
 <label>Захиалгын төлөв<select value={r.state} onChange={e=>update(r.code,{state:e.target.value as SampleOrder["state"]})}>{orderStatuses.map(s=><option key={s} value={s}>{orderStatusLabels[s]}</option>)}</select></label>
 <label>Төлбөрийн төлөв<select value={r.payment} onChange={e=>update(r.code,{payment:e.target.value as SampleOrder["payment"]})}>{paymentStatuses.map(s=><option key={s} value={s}>{getPaymentStatusLabel(s)}</option>)}</select></label>
 <Link href={"/thank-you?demo="+r.code}>Захиалга үзэх →</Link></>}</section>)}
 {receipt&&<Link href="/demo-orders">Төлбөрийн хяналт →</Link>}</div></main>;
}

export function Receipt({accounts}:{accounts:{bank:string;number:string;owner:string}[]}){
 const [row,set]=useState<{code:string;total:number;method:string;phone:string}>();
 useEffect(()=>{set(JSON.parse(sessionStorage.getItem("stihl-receipt")??"null"))},[]);
 return <main className="tools"><div className="checkout"><Link href="/">← STIHL дэлгүүр</Link>
 {row?<><h2>Захиалга бүртгэгдлээ</h2><h3>{row.code} · {formatPrice(row.total)}</h3>
 {row.method==="bank_transfer"?<><p>Гүйлгээний утга хэсэгт {row.phone} гэж бичнэ үү.</p>
 {accounts.map(a=><section key={a.number}>{a.bank} · {a.owner} · {a.number}</section>)}</>:<p>Бараагаа хүлээн авахдаа төлбөрөө төлнө үү.</p>}</>:<p>Захиалгын мэдээлэл алга.</p>}</div></main>;
}
