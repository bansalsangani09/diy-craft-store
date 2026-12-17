"use client";
import {useState} from "react";

export default function InvoiceDownload({order}){
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  async function download(){
    setBusy(true);setError("");
    try{
      const base="/api";
      const guest = sessionStorage.getItem("order:"+order.orderNumber);
      const response=await fetch(base+"/orders/"+encodeURIComponent(order.orderNumber)+"/invoice",{headers:guest?{"X-Guest-Token":guest}:{},credentials:"include",cache:"no-store"});
      if(!response.ok)throw new Error((await response.json()).message||"Invoice unavailable");
      const link=document.createElement("a");
      link.href=URL.createObjectURL(await response.blob());
      link.download="receipt-"+order.orderNumber+".pdf";
      link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),30000);
    }catch(e){setError(e.message)}finally{setBusy(false)}
  }
  return <div><button type="button" disabled={busy} onClick={download}>{busy?"Preparing…":"Download demo receipt"}</button>
    {error&&<p role="alert">{error}</p>}</div>
}
