"use client";
import {useEffect,useState} from "react";
import {apiRequest} from "@/services/api";
import {useCart} from "@/context/CartContext";
import InvoiceDownload from "@/components/InvoiceDownload";
import {pay} from "../checkout/payment";
import {money,send,values} from "./CustomerHub";

function address(a){
  return [a?.fullName,a?.streetLine1,a?.streetLine2,a?.city,a?.state,a?.postalCode].filter(Boolean).join(", ");
}
function Details({number,revision,act}){
  const [data,set]=useState(null),[error,fail]=useState("");
  const {addItem}=useCart();
  const path="/orders/"+encodeURIComponent(number);
  useEffect(()=>{
    let live=true;
    apiRequest(path).then(r=>{if(live)set(r.data)}).catch(e=>{if(live)fail(e.message)});
    return ()=>{live=false};
  },[path,revision]);
  if(!data)return <p>{error||"Loading order…"}</p>;
  const {order:o,shipment:s,refunds}=data;
  async function reorder(){
    const skipped=[];
    for(const item of o.items){
      try{
        const {data:p}=await apiRequest("/products/"+encodeURIComponent(item.slug));
        const variant=p.variants.find(v=>v.sku===item.sku&&v.isActive);
        if(item.variantLabel&&!variant){skipped.push(item.name);continue}
        await addItem(p,item.quantity,variant);
      }catch{skipped.push(item.name)}
    }
    if(skipped.length)throw new Error("Not added: "+skipped.join(", ")+". Check your cart before retrying.");
  }
  return <div className="space-y-3">
    <p>Ship to: {address(o.shippingAddress)}</p><p>Bill to: {address(o.billingAddress)}</p>
    {o.gift?.isGift&&<p>Gift {o.gift.giftWrap?"with wrapping":""}: {o.gift.message}</p>}
    {o.items.map((i,index)=><article key={index}>
      <strong>{i.name} {i.variantLabel} × {i.quantity} · {money(i.lineTotal??i.price*i.quantity)}</strong>
      {o.status==="delivered"&&<details><summary>Review this kit</summary>
        <form onSubmit={e=>{
          e.preventDefault();const d=values(e.currentTarget);
          act(()=>send("/products/"+i.product+"/reviews",{...d,rating:Number(d.rating)}));
        }}>
          <select aria-label="Rating" name="rating">{[5,4,3,2,1].map(x=><option key={x} value={x}>{x} stars</option>)}</select>
          <input name="title" placeholder="Review title" maxLength={120}/>
          <textarea required className="w-full border p-2" minLength={10} maxLength={1500} name="comment" placeholder="How was your kit?"/>
          <button>Submit for moderation</button>
        </form>
      </details>}
    </article>)}
    {Object.entries({itemsSubtotal:"Items",discountTotal:"Discount",shippingFee:"Shipping",taxTotal:"GST",grandTotal:"Total"}).map(([k,label])=>o.pricing?.[k]!=null&&<p key={k}>{label}: {money(o.pricing[k])}</p>)}
    <h3>Order updates</h3>
    {o.timeline.map((t,i)=><p key={i}>{new Date(t.at).toLocaleString()} · {t.status}</p>)}
    {s&&<><p>{s.courier.name} · {s.trackingNumber} · {s.status}</p>
      {/^https:\/\//.test(s.trackingUrl)&&<a href={s.trackingUrl} rel="noreferrer" target="_blank">Track parcel</a>}
      {s.events.map((t,i)=><p key={i}>{new Date(t.at).toLocaleString()} · {t.description} {t.location}</p>)}</>}
    <button onClick={()=>act(reorder)}>Reorder available items</button>
    {o.invoice?.number&&<InvoiceDownload order={o}/>}
    {o.status==="pending_payment"&&Date.parse(o.reservationExpiresAt)>Date.now()&&
      <button onClick={()=>act(async()=>{
        const {data}=await apiRequest(path+"/payment-status",{method:"POST"});
        if(data.paymentStatus!=="paid"){
          if(!data.retry)throw new Error("Payment retry unavailable");
          const signature=await pay(data.retry);
          if(signature.razorpay_order_id!==data.retry.razorpayOrderId)throw new Error("Unexpected payment order");
          await send("/payments/verify",signature);
        }
        window.location.assign("/checkout/confirmation?order="+encodeURIComponent(number));
      })}>Check status / retry payment</button>}
    {["pending_payment","confirmed","processing"].includes(o.status)&&<button onClick={()=>confirm("Cancel this order?")&&act(()=>send(path+"/cancel",{reason:"Customer cancellation"}))}>Cancel order</button>}
    {refunds.map(r=><p key={r._id}>Refund: {r.status} · {money(r.amount)}</p>)}
    {o.status==="delivered"&&!refunds.length&&Date.now()-Date.parse(o.deliveredAt||o.updatedAt)<=172800000&&
      <form onSubmit={e=>{e.preventDefault();const d=values(e.currentTarget);act(()=>send(path+"/refund-requests",d))}}>
        <select aria-label="Refund reason" name="reason">{["damaged","missing_item","wrong_item","other"].map(r=><option key={r}>{r}</option>)}</select>
        <input name="description" placeholder="Describe the issue" required maxLength={1000}/><button>Request refund</button>
      </form>}
  </div>
}
export default function Orders({rows,act,revision}){
  const [filter,change]=useState(""),[page,go]=useState(0),[selected,open]=useState("");
  const matches=rows.filter(o=>!filter||filter===o.status);
  return <>
    <select aria-label="Filter orders" value={filter} onChange={e=>{change(e.target.value);go(0)}}>
      <option value="">All orders</option>{[...new Set(rows.map(o=>o.status))].map(x=><option key={x}>{x}</option>)}
    </select>
    {matches.slice(page*10,page*10+10).map(o=><article key={o._id}>
      <strong>{o.orderNumber} · {new Date(o.createdAt).toLocaleDateString("en-IN")} · {money(o.totalAmount)}</strong>
      <p>{o.status} · {o.paymentStatus}</p>
      <button onClick={()=>open(selected===o.orderNumber?"":o.orderNumber)}>{selected===o.orderNumber?"Close":"Details and tracking"}</button>
      {selected===o.orderNumber&&<Details number={selected} revision={revision} act={act}/>}
    </article>)}
    {page>0&&<button onClick={()=>go(page-1)}>Previous</button>}
    {(page+1)*10<matches.length&&<button onClick={()=>go(page+1)}>Next</button>}
  </>
}
