"use client";
import { brandedCopy } from "@/services/branding";
import {useParams,notFound} from "next/navigation";
import {useState,useEffect} from "react";
import {apiRequest} from "@/services/api";
const pages={about:"about",shipping:"shipping-policy",returns:"returns-policy",cancellation:"cancellation-policy",privacy:"privacy-policy",terms:"terms",faq:"faq",contact:"contact"};
export default function Info(){
  const {info}=useParams();
  if(!Object.hasOwn(pages,info))notFound();
  return <Content key={info} info={info} slug={pages[info]}/>;
}
function pageText(body){
  return new DOMParser().parseFromString(body.replace(/<\/(p|h[1-6]|li)>/gi,"$&\n"),"text/html").body.textContent;
}
function Content({slug,info}){
  const [data,set]=useState(null),[message,show]=useState(""),[busy,wait]=useState(false);
  useEffect(()=>{
    if (!data || info === "contact") return;
    const text = info === "faq"
      ? data.map(f => f.question + "\n" + f.answer).join("\n\n")
      : pageText(data.body);
    try {
      localStorage.setItem("craft:reading:" + info, text);
    } catch { /* Reading remains available online when storage is disabled. */ }
  },[info,data]);
  useEffect(()=>{
    if(slug==="contact"){
      apiRequest("/cms/home").then(r=>set(brandedCopy(r.data.store))).catch(()=>{});
      return;
    }
    apiRequest(slug==="faq"?"/cms/faqs":"/cms/pages/"+slug).then(r=>set(brandedCopy(r.data))).catch(e=>{
      if (e.status === 404) {
        try { localStorage.removeItem("craft:reading:" + info); } catch { /* Storage may be disabled. */ }
      }
      show(e.message);
    });
  },[slug]);
  async function contact(e){
    e.preventDefault();const form=e.currentTarget;wait(true);
    try{
      const r=await apiRequest("/contact",{method:"POST",body:JSON.stringify(Object.fromEntries(new FormData(form)))});
      show(r.message);form.reset();
    }catch(err){show(err.message)}finally{wait(false)}
  }
  return <main className="mx-auto min-h-[50vh] max-w-3xl space-y-5 px-5 py-14">
    <h1 className="font-serif text-4xl capitalize">{data?.title||slug.replace("-"," ")}</h1>
    <p role="status">{message||(!data&&slug!=="contact"?"Loading…":"")}</p>
    {slug==="contact"?<form className="grid gap-4" onSubmit={contact}>
      {data && <p>{[data.displayName,data.supportEmail,data.supportPhone,data.workingHours].filter(Boolean).join(" | ")}</p>}
      {["name","email","subject","message"].map(k=><label key={k} className="capitalize">{k}
        {k==="message"?<textarea name={k} required minLength={10} className="block w-full rounded-xl border p-3"/>:<input name={k} required type={k==="email"?"email":"text"} className="block w-full rounded-xl border p-3"/>}</label>)}
      <button disabled={busy} className="rounded-full bg-espresso p-3 text-white">Send message</button>
    </form>:slug==="faq"?data?.map(f=><details key={f._id}><summary className="cursor-pointer font-semibold">{f.question}</summary>{f.answer}</details>):
    data&&<>
      <p className="text-xs text-charcoal">
        Last updated: {new Date(data.updatedAt || data.publishedAt || Date.now()).toLocaleDateString("en-IN")}
        {data.approvalStatus && data.approvalStatus !== "approved" ? " · Pending final legal review" : ""}
      </p>
      <article className="whitespace-pre-line leading-8">{pageText(data.body)}</article>
    </>}
  </main>
}
