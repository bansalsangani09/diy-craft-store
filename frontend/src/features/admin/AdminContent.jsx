"use client";
import { brandedCopy } from "@/services/branding";
import { useState } from "react";
import { Panel,useResource,useAccess,send } from "./AdminWorkspace";

const templates={
  banners:{title:"",imageDesktop:{url:"",alt:""},imageMobile:{url:"",alt:""},heading:"",subheading:"",ctaLabel:"",ctaLink:"/shop",startsAt:null,endsAt:null,sortOrder:0,isActive:false},
  pages:{title:"",slug:"",body:"",status:"draft",approvalStatus:"draft",seo:{title:"",description:""}},
  faqs:{question:"",answer:"",group:"ordering",sortOrder:0,isActive:true}
};
const choices={status:["draft","published"],approvalStatus:["draft","pending_approval","approved"],group:["ordering","shipping","kits","payments","returns"]};
const label=k=>k.replace(/([A-Z])/g," $1").replace(/^./,s=>s.toUpperCase());
const zone={id:"",name:"",states:[],pincodePrefixes:[],baseFee:0,freeShippingThreshold:0,minDays:1,maxDays:5,isServiceable:true};
function Fields({value,onChange}){
  return <div className="grid gap-3">{Object.entries(value).map(([k,v])=>{
    const set=next=>onChange({...value,[k]:next});
    const title=label(k);
    if(/secret|pass(word)?|masked|token/i.test(k))return null;
    if(Array.isArray(v)){
      const sample=v[0]??(k==="zones"?zone:k==="couriers"?{name:"",trackingUrlTemplate:""}:"");
      return <fieldset key={k} className="space-y-3 rounded-xl border p-3"><legend>{title}</legend>
        {v.map((item,i)=>{
          const replace=next=>set(v.map((x,j)=>j===i?next:x));
          return <div key={i} className="border-t py-2">{item&&typeof item==="object"?<Fields value={item} onChange={replace}/>:<input aria-label={title} value={item??""} onChange={e=>replace(e.target.value)}/>}
            <button type="button" onClick={()=>set(v.filter((_,j)=>j!==i))}>Remove {i+1}</button></div>
        })}
        <button type="button" onClick={()=>set([...v,typeof sample==="object"?Object.fromEntries(Object.entries(sample).map(([key,x])=>[key,Array.isArray(x)?[]:typeof x==="string"?"":x])):""])}>Add to {title}</button>
      </fieldset>
    }
    if(v&&typeof v==="object")return <fieldset key={k}><legend>{title}</legend><Fields value={v} onChange={set}/></fieldset>
    const props={value:v??"",onChange:e=>set(e.target.value)};
    return <label className="grid gap-1" key={k}>{title}
      {typeof v==="boolean"?<input className="justify-self-start" type="checkbox" checked={v} onChange={e=>set(e.target.checked)}/>:
       choices[k]?<select {...props}>{choices[k].map(x=><option key={x}>{x}</option>)}</select>:
       ["body","answer","description"].includes(k)?<textarea rows={6} {...props}/>:
       ["startsAt","endsAt"].includes(k)?<input aria-label={title+" UTC"} type="datetime-local" value={v?.slice(0,16)||""} onChange={e=>set(e.target.value?e.target.value+":00Z":null)}/>:
       typeof v==="number"?<input type="number" required step="any" value={v} onChange={e=>set(e.target.valueAsNumber||0)}/>:
       <input {...props}/>}
    </label>
  })}</div>
}
function Editor({initial,save,cancel,busy}){
  const [draft,set]=useState(initial);
  const [preview,setPreview]=useState(false);
  return <form className="space-y-3" onSubmit={e=>{e.preventDefault();save(draft)}}>
    <fieldset disabled={busy}><Fields value={draft} onChange={set}/></fieldset>
    {preview&&<section aria-label="Content preview" className="whitespace-pre-line rounded-xl border p-4">
      <strong>{draft.heading||draft.title||draft.question}</strong>
      <p>{draft.body ? new DOMParser().parseFromString(draft.body,"text/html").body.textContent : draft.answer||draft.subheading}</p>
    </section>}
    {cancel&&<button type="button" aria-pressed={preview} onClick={()=>setPreview(!preview)}>Preview</button>}{" "}
    <button disabled={busy}>Save</button> {cancel&&<button type="button" onClick={cancel}>Cancel</button>}
  </form>
}

function ContentList({kind}){
  const can=useAccess(), path="/admin/content/"+kind;
  const {result,notice,run,saving}=useResource(path);
  const [edit,setEdit]=useState(null),[search,setSearch]=useState("");
  const model=templates[kind];
  const rows=brandedCopy(result?.data||[]).filter(x=>(x.title||x.question).toLowerCase().includes(search.toLowerCase()));
  return <div className="space-y-4">{notice}
    {edit?<Editor busy={saving} initial={Object.fromEntries(Object.keys(model).map(k=>[k,edit[k]??model[k]]))} cancel={()=>setEdit(null)}
      save={async draft=>{if(await run(()=>send(edit._id?path+"/"+edit._id:path,draft,edit._id?"PATCH":"POST")))setEdit(null)}}/>:
      <><input placeholder="Search content" value={search} onChange={e=>setSearch(e.target.value)}/>
      {can("content:create")&&<button onClick={()=>setEdit(model)}>New entry</button>}
      {rows.map(x=><div key={x._id} className="flex flex-wrap items-center gap-2 border-t py-2"><span className="flex-1">{x.title||x.question} · {x.status||(x.isActive?"Active":"Hidden")}</span>
        {can("content:update")&&<button onClick={()=>setEdit(x)}>Edit</button>}
        {can("content:delete")&&<button disabled={saving} onClick={()=>{if(confirm("Delete this entry permanently?"))run(()=>send(path+"/"+x._id,undefined,"DELETE"))}}>Delete</button>}
      </div>)}
      {result&&!rows.length&&<p>No matches.</p>}</>}
  </div>
}
function Configuration({kind}){
  const can=useAccess(), path="/admin/settings/"+kind;
  const {result,notice,run,saving}=useResource(path);
  const [saved,setSaved]=useState(false);
  const values=kind==='homepage'?{
    announcement:result?.data.values.announcement || {text:'',isActive:false},
    companyIntro:{heading:'',body:'',mission:'',vision:'',...result?.data.values.companyIntro},
  }:Object.fromEntries(Object.entries(result?.data.values||{}).filter(([k])=>!/secret|password|masked|token/i.test(k)));
  return <div className="space-y-3"><p>Amounts in paise · Dates in UTC</p>{notice}{saved&&<p role="status">Configuration saved</p>}
    {result&&<fieldset disabled={!can("settings:update")}><Editor key={result.data.version} initial={brandedCopy(values)} busy={saving} save={async draft=>{
      setSaved(false);
      if(await run(()=>send(path,draft,"PATCH")))setSaved(true);
    }}/></fieldset>}
  </div>
}
export default function AdminContent({settings=false}){
  const options=settings?["store","shipping","homepage"]:Object.keys(templates);
  const [kind,setKind]=useState(options[0]);
  return <Panel title={settings?"Settings":"Content"}>
    <select aria-label="Section" value={kind} onChange={e=>setKind(e.target.value)}>{options.map(x=><option key={x} value={x}>{label(x)}</option>)}</select>
    {settings?<Configuration key={kind} kind={kind}/>:<ContentList key={kind} kind={kind}/>}
  </Panel>
}
