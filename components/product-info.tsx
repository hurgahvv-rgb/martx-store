"use client";

import {useState, type FormEvent} from "react";
import type {Product} from "@/lib/types";
import {AccordionItem, PanelInput, PanelTextarea} from "./panel-fields";

export function ProductInfo({product}:{product:Product}) {
  const [open,setOpen]=useState<string|null>(null);
  const [sending,setSending]=useState(false);
  const [message,setMessage]=useState("");
  const sizes=Array.from(new Set(product.variants?.map(v=>v.size).filter(Boolean)));
  const specs=product.specs?.filter(Boolean)??[];
  const toggle=(key:string)=>()=>setOpen(current=>current===key?null:key);

  async function ask(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form=event.currentTarget;
    const data=new FormData(form);
    const question=String(data.get("question")??"").trim();
    if(!question||!String(data.get("name")??"").trim()){
      setMessage("Нэр, асуултаа бөглөнө үү.");
      return;
    }
    setSending(true);
    setMessage("");
    try {
      const response=await fetch("/api/contact",{
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({
          name:data.get("name"),email:data.get("email"),phone:data.get("phone"),
          comment:[product.name,product.slug,question].join("\n")
        })
      });
      if(!response.ok)throw new Error();
      form.reset();
      setMessage("Асуултыг илгээлээ.");
    }catch{
      setMessage("Асуултыг илгээж чадсангүй. Дахин оролдоно уу.");
    }finally{
      setSending(false);
    }
  }

  return (
    <div className="mt-6">
      <div className="border-y border-stone-200">
        <AccordionItem title="Хэмжээ" isOpen={open==="size"} onClick={toggle("size")}>
          {sizes.length>0&&<p>{sizes.join(" · ")}</p>}
          {specs.map((line,i)=><p key={i}>{line}</p>)}
          {!sizes.length&&!specs.length&&<p>Хэмжээний мэдээлэл хараахан ороогүй байна. Доорх маягтаар биднээс лавлаарай.</p>}
        </AccordionItem>
        <AccordionItem title="Арчилгаа" isOpen={open==="care"} onClick={toggle("care")}>
          <p>Багажийг хуурай, чийггүй газар хадгална уу. Цэвэрлэгээ, арчилгааны зааврыг тухайн загварын STIHL гарын авлагаас үзээрэй.</p>
        </AccordionItem>
      </div>
      <div className="mt-5 border-y border-stone-200">
        <AccordionItem title="Энэ барааны талаар асуух зүйл байна уу?" eyebrow isOpen={open==="question"} onClick={toggle("question")}>
          <form onSubmit={ask} className="space-y-4">
            <PanelInput label="Нэр *" name="name" required/>
            <PanelInput label="Цахим шуудан *" name="email" type="email" required/>
            <PanelInput label="Утас" name="phone" type="tel"/>
            <PanelTextarea label="Таны асуулт *" name="question" required/>
            <button disabled={sending} className="bg-[#2d241f] px-8 py-4 text-xs font-bold uppercase tracking-[0.2em] text-white transition hover:bg-black disabled:bg-stone-400">
              {sending?"Илгээж байна…":"Асуулт илгээх"}
            </button>
            <p role="status">{message}</p>
          </form>
        </AccordionItem>
      </div>
      <div className="mt-5">
        <h2 className="text-sm font-medium text-[#2d241f]">Барааны тухай</h2>
        <div className="mt-2 whitespace-pre-line text-sm leading-[1.8] text-[#887b70]">
          {product.subtitle&&product.subtitle!==product.description&&<p>{product.subtitle}</p>}
          <p>{product.about?.intro ?? product.description}</p>
          {product.about && (
            <ul className="mt-3 list-disc space-y-2 pl-5">
              {product.about.points.map(([label, text]) => (
                <li key={label}><strong className="font-semibold text-[#2d241f]">{label}:</strong> {text}</li>
              ))}
            </ul>
          )}
          {product.features.map((feature,i)=><p key={i}>{feature}</p>)}
        </div>
      </div>
    </div>
  );
}
