"use client";
import { useEffect, useState } from "react";
import { apiRequest } from "@/services/api";
import { useAuth } from "@/context/AuthContext";

export function useAccess(){
  const {user}=useAuth();
  return key=>user.role==="super_admin" || user.permissions?.includes(key);
}

export function Panel({title,children}){
  return <section className="space-y-4 rounded-3xl border border-sand bg-white p-5 text-sm text-espresso shadow-card [&_button]:rounded-xl [&_button]:bg-oat [&_button]:px-3 [&_button]:py-2 [&_button:disabled]:opacity-50 [&_input]:max-w-full [&_input]:rounded-xl [&_input]:border [&_input]:p-2 [&_select]:rounded-xl [&_select]:border [&_select]:p-2 [&_textarea]:w-full [&_textarea]:rounded-xl [&_textarea]:border [&_textarea]:p-3">
    <h2 className="font-serif text-2xl">{title}</h2>{children}
  </section>
}

export function useResource(path){
  const [result,setResult]=useState(null), [error,setError]=useState(""), [saving,setSaving]=useState(false);
  const [revision,setRevision]=useState(0);
  const reload=()=>setRevision(n=>n+1);
  useEffect(()=>{
    let active=true;
    setResult(null);setError("");
    apiRequest(path).then(r=>{if(active)setResult(r)}).catch(e=>{if(active)setError(e.message)});
    return ()=>{active=false};
  },[path,revision]);
  async function run(fn){
    setSaving(true);setError("");
    try{await fn();reload();return true}
    catch(e){setError(e.message);return false}
    finally{setSaving(false)}
  }
  const notice=error?<div role="alert" className="text-clay-dark">{error} <button onClick={reload}>Reload</button></div>:(!result||saving)?<p role="status">{saving?"Saving…":"Loading…"}</p>:null;
  return {result,notice,run,saving,reload};
}
export function send(path,body,method="POST"){
  return apiRequest(path,{method,body:JSON.stringify(body)});
}
export function Pager({pagination,onPage}){
  if(!pagination || pagination.totalPages<=1)return null;
  const {page,totalPages}=pagination;
  return <div className="flex items-center gap-3"><button disabled={page<=1} onClick={()=>onPage(page-1)}>Previous</button>{page} / {totalPages}<button disabled={page>=totalPages} onClick={()=>onPage(page+1)}>Next</button></div>
}

export function Reviews(){
  const can=useAccess();
  const [filters,setFilters]=useState({page:1,status:"pending"});
  const [selected,setSelected]=useState([]);
  const {result,notice,run,saving}=useResource("/admin/reviews?"+new URLSearchParams(filters));
  const change=patch=>{setSelected([]);setFilters({...filters,page:1,...patch})};
  const moderate=(id,status,rejectionReason)=>send("/admin/reviews/"+id+"/status",{status,rejectionReason},"PATCH");
  const rows=result?.data||[];
  useEffect(()=>{setSelected([])},[result]);
  return <Panel title="Review moderation">
    <form className="flex flex-wrap gap-2" onSubmit={e=>{e.preventDefault();change(Object.fromEntries(new FormData(e.currentTarget)))}}>
      <select name="status" aria-label="Review status">{["pending","approved","rejected","all"].map(s=><option key={s}>{s}</option>)}</select>
      <input name="product" placeholder="Product name"/><input name="date" type="date" aria-label="Date (UTC)"/>
      <input name="rating" type="number" min="1" max="5" placeholder="Stars"/>
      <label><input type="checkbox" name="reported" value="true"/> Reported</label><button>Filter</button>
    </form>
    {notice}
    {result&&!rows.length&&<p>No matching reviews.</p>}
    {selected.length>0&&<button disabled={saving} onClick={()=>run(async()=>{for(const id of selected)await moderate(id,"approved");setSelected([])})}>Approve selected ({selected.length})</button>}
    {rows.map(r=><article key={r._id} className="space-y-2 border-t py-4">
      <strong>{r.product?.name} · {r.rating}/5 · {r.status}</strong>
      <p>{r.authorName} {r.isVerifiedPurchase?"· Verified purchase":""} · {new Date(r.createdAt).toLocaleDateString()}</p>
      <p>{r.title} — {r.comment}</p>
      {r.photos?.filter(url=>/^https?:/.test(url)).map((url,i)=><a key={i} href={url} target="_blank" rel="noreferrer">Photo {i+1} </a>)}
      {r.reports?.map((report,i)=><p key={i}>Report {i+1}: {report.reason}</p>)}
      {can("review:moderate")&&<fieldset disabled={saving} className="flex flex-wrap items-center gap-2">
        {r.status==="pending"&&!r.reportCount&&<label><input type="checkbox" checked={selected.includes(r._id)} onChange={e=>setSelected(e.target.checked?[...selected,r._id]:selected.filter(id=>id!==r._id))}/> Select</label>}
        {r.status!=="approved"&&<button onClick={()=>run(()=>moderate(r._id,"approved"))}>Approve</button>}
        <form onSubmit={e=>{e.preventDefault();const reason=e.currentTarget.reason.value;run(()=>moderate(r._id,"rejected",reason))}}><input name="reason" required minLength={5} placeholder="Reason for rejection"/><button>Reject</button></form>
        {!!r.reportCount&&<button onClick={()=>run(()=>send("/admin/reviews/"+r._id+"/dismiss-reports",{}))}>Dismiss reports</button>}
      </fieldset>}
    </article>)}
    <Pager pagination={result?.pagination} onPage={page=>change({page})}/>
  </Panel>
}
