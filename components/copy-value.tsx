"use client";
import {useState} from "react";

export function CopyValue({value,label}:{value:string;label:string}){
  const [status,setStatus]=useState("");
  async function copy(){
    try{
      await navigator.clipboard.writeText(value);
      setStatus("Хууллаа");
    }catch{
      setStatus("Текстийг сонгож хуулна уу.");
    }
  }
  return <div className="flex flex-wrap items-center gap-2">
    <strong className="select-all break-all tabular-nums">{value}</strong>
    <button type="button" aria-label={label+" хуулах"} onClick={copy}
      className="border border-stone-300 px-3 py-2 text-xs hover:border-orange-500">Хуулах</button>
    <span role="status" className="text-xs text-stone-600">{status}</span>
  </div>;
}
