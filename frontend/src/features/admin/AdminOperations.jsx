"use client";
import {useState} from "react";
import {Panel,Pager,useResource,useAccess,send} from "./AdminWorkspace";
import {apiRequest} from "@/services/api";

const money=n=>new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR"}).format(n/100);

export function Reports(){
  const can=useAccess();
  const [range,setRange]=useState("30d");
  const {result,notice,run,saving}=useResource("/admin/reports/sales?range="+range);
  const data=result?.data;
  return <Panel title="Sales reports">
    <select aria-label="Sales period" value={range} onChange={e=>setRange(e.target.value)}>
      <option value="today">Today</option><option value="7d">Last 7 days</option><option value="month">This month</option><option value="30d">Last 30 days</option>
    </select>
    {notice}
    {data&&<>
      {can("report:export")&&<a className="block underline" href={("/api")+"/admin/reports/sales?format=csv&range="+range}>Download sales CSV</a>}
      <div className="overflow-auto"><table className="w-full text-left"><thead><tr>{["Day","Orders","Gross","Discount","Shipping","Net"].map(h=><th key={h} className="pr-4">{h}</th>)}</tr></thead>
      <tbody>{data.rows.map(r=><tr key={r._id}><td>{r._id}</td><td>{r.orders}</td>{["grossSales","discounts","shipping","netRevenue"].map(k=><td key={k}>{money(r[k])}</td>)}</tr>)}</tbody></table></div>
      {!data.rows.length&&<p>No sales in this period.</p>}
    </>}
  </Panel>
}
const states=["pending","label_created","picked_up","in_transit","out_for_delivery","delivered","failed_delivery","rto_initiated","rto_delivered"];
export function Shipping(){
  const can=useAccess();
  const [page,setPage]=useState(1),[status,setStatus]=useState("all"),[pin,setPin]=useState(null);
  const {result,notice,run,saving}=useResource("/admin/shipments?page="+page+"&status="+status);
  return <Panel title="Shipping and tracking">
    <form onSubmit={e=>{
      e.preventDefault();const code=e.target.pincode.value;setPin(null);
      run(async()=>setPin((await apiRequest("/shipping/serviceability?pincode="+code)).data));
    }}><input name="pincode" placeholder="6-digit pincode" required pattern="[0-9]{6}"/><button disabled={saving}>Check delivery</button></form>
    {pin&&<pre className="whitespace-pre-wrap">{JSON.stringify(pin,null,2)}</pre>}
    {can("settings:view")&&<p>Configure zones and methods under Settings.</p>}
    {notice}
    <select aria-label="Shipment status" value={status} onChange={e=>{setPage(1);setStatus(e.target.value)}}>{["all",...states].map(s=><option key={s}>{s}</option>)}</select>
    {result&&!result.data.length&&<p>No shipments found.</p>}
    {result?.data.map(s=><article className="space-y-3 border-t py-4" key={s._id}>
      <strong>{s.orderId?.orderNumber} · {s.courier.name} · {s.trackingNumber} · {s.status}</strong>
      {s.events.map((x,i)=><p key={i}>{new Date(x.at).toLocaleString()} · {x.status} · {x.description} {x.location}</p>)}
      {can("shipment:update")&&<form className="flex flex-wrap gap-2" onSubmit={e=>{e.preventDefault();const patch=Object.fromEntries(new FormData(e.currentTarget));run(()=>send("/admin/shipments/"+s._id,patch,"PATCH"))}}>
        <select name="status" defaultValue={s.status}>{states.map(x=><option key={x}>{x}</option>)}</select><input name="description" placeholder="Tracking update" required/><input name="location" placeholder="Location"/><button disabled={saving}>Add event</button>
      </form>}
    </article>)}
    <Pager pagination={result?.pagination} onPage={setPage}/>
  </Panel>
}
export function Refunds(){
  const [page,setPage]=useState(1);
  const {result,notice,run,saving}=useResource("/admin/refunds?page="+page);
  const can=useAccess();
  return <Panel title="Refund requests">{notice}
    {result&&!result.data.length&&<p>No requests.</p>}
    {result?.data.map(r=><article key={r._id} className="border-t py-3">
      <p>{r.orderId?.orderNumber} · {money(r.amount)} · {r.reason} · {r.status}</p>
      {can("refund:approve")&&["requested","failed"].includes(r.status)&&<form className="flex flex-wrap gap-2" onSubmit={e=>{
        e.preventDefault();
        const {decision,message}=Object.fromEntries(new FormData(e.currentTarget));
        if(confirm("Confirm "+decision+" for "+money(r.amount)+" in test mode?"))run(()=>send("/admin/refunds/"+r._id+"/decide",{decision,message,amount:r.amount}));
      }}>
        <select name="decision"><option value="reject">Reject</option><option value="approve">Submit sandbox refund</option></select>
        <input name="message" required placeholder="Decision note"/><button disabled={saving}>Record decision</button>
      </form>}
    </article>)}
    <Pager pagination={result?.pagination} onPage={setPage}/>
  </Panel>
}

export function Dispatch({order,onDone}){
  const {notice,run,saving}=useResource("/admin/orders/"+order._id);
  return <form className="space-y-2" onSubmit={async e=>{
    e.preventDefault();const {name,trackingNumber,trackingUrlTemplate}=Object.fromEntries(new FormData(e.currentTarget));
    if(await run(()=>send("/admin/orders/"+order._id+"/shipments",{courier:{name,trackingUrlTemplate},trackingNumber})))onDone();
  }}>{notice}<input required name="name" placeholder="Courier"/><input name="trackingNumber" required minLength={5} placeholder="Tracking number"/><input type="url" name="trackingUrlTemplate" placeholder="https://carrier/track/{awb}"/><button disabled={saving}>Dispatch order</button></form>
}
