"use client";
import {useState,useEffect} from "react";
import {useAuth} from "@/context/AuthContext";
import {useCart} from "@/context/CartContext";
import {apiRequest} from "@/services/api";
import Orders from "./Orders";

const sections={Profile:"/auth/me",Addresses:"/addresses",Wishlist:"/wishlist",Orders:"/orders",Notifications:"/auth/me/notifications"};
const states="Andaman and Nicobar Islands|Andhra Pradesh|Arunachal Pradesh|Assam|Bihar|Chandigarh|Chhattisgarh|Dadra and Nagar Haveli and Daman and Diu|Delhi|Goa|Gujarat|Haryana|Himachal Pradesh|Jammu and Kashmir|Jharkhand|Karnataka|Kerala|Ladakh|Lakshadweep|Madhya Pradesh|Maharashtra|Manipur|Meghalaya|Mizoram|Nagaland|Odisha|Puducherry|Punjab|Rajasthan|Sikkim|Tamil Nadu|Telangana|Tripura|Uttar Pradesh|Uttarakhand|West Bengal".split("|");
export const money=n=>new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR"}).format(n/100);
export const send=(path,body,method="POST")=>apiRequest(path,{method,body:JSON.stringify(body)});
export const values=form=>Object.fromEntries(new FormData(form));

function Profile({user,act}){
  const {refreshSession,logout}=useAuth();
  return <div className="space-y-6">
    <form className="grid gap-3" onSubmit={e=>{
      e.preventDefault();
      const d=values(e.currentTarget);
      act(async()=>{
        await send("/auth/me",{name:d.name,phone:d.phone,marketingConsent:!!d.emailMarketing,notificationPrefs:{emailMarketing:!!d.emailMarketing,smsMarketing:!!d.smsMarketing,smsOrderUpdates:!!d.smsOrderUpdates}},"PATCH");
        await refreshSession();
      });
    }}>
      <label>Name<input name="name" required minLength={2} defaultValue={user.name}/></label>
      <label>Email<input readOnly value={user.email}/></label>
      <label>Phone<input name="phone" type="tel" defaultValue={user.phone}/></label>
      {Object.entries({emailMarketing:"Email offers",smsMarketing:"SMS offers",smsOrderUpdates:"Order updates by SMS"}).map(([key,label])=><label key={key}><input type="checkbox" name={key} defaultChecked={user.notificationPrefs?.[key]??user.marketingConsent}/> {label}</label>)}
      <button>Save profile</button>
    </form>
    <form className="grid gap-3" onSubmit={e=>{
      e.preventDefault();const body=values(e.currentTarget);
      act(async()=>{await send("/auth/me/change-password",body);await logout()});
    }}>
      <label>Current password<input required type="password" name="currentPassword" autoComplete="current-password"/></label>
      <label>New password<input required minLength={8} type="password" name="newPassword" autoComplete="new-password"/></label>
      <button>Change password and sign out</button>
    </form>
  </div>
}
function Addresses({rows,act}){
  const [edit,set]=useState(null);
  if(edit)return <form className="grid gap-3 sm:grid-cols-2" onSubmit={e=>{
    e.preventDefault();const d=values(e.currentTarget);
    act(async()=>{await send("/addresses"+(edit._id?"/"+edit._id:""),{...d,isDefault:!!d.isDefault},edit._id?"PUT":"POST");set(null)});
  }}>
    <label>Label<select name="label" defaultValue={edit.label}>{["Home","Work","Other"].map(x=><option key={x}>{x}</option>)}</select></label>
    {Object.entries({fullName:"Recipient",phone:"Phone",streetLine1:"Street address",streetLine2:"Apartment (optional)",landmark:"Landmark (optional)",city:"City",postalCode:"Pincode"}).map(([k,label])=><label key={k}>{label}<input name={k} defaultValue={edit[k]} required={!label.includes("optional")} pattern={k==="postalCode"?"[1-9][0-9]{5}":undefined}/></label>)}
    <label>State / UT<select required name="state" defaultValue={edit.state||""}><option value="">Choose state</option>{states.map(x=><option key={x}>{x}</option>)}</select></label>
    <label><input name="isDefault" type="checkbox" defaultChecked={edit.isDefault}/> Default address</label>
    <button>Save address</button><button type="button" onClick={()=>set(null)}>Cancel</button>
  </form>
  return <><button disabled={rows.length>=10} onClick={()=>set({})}>Add address</button>
    {rows.map(a=><article key={a._id}><strong>{a.label} {a.isDefault?"· Default":""}</strong>
      <p>{[a.fullName,a.streetLine1,a.streetLine2,a.city,a.state,a.postalCode,a.phone].filter(Boolean).join(", ")}</p>
      <button onClick={()=>set(a)}>Edit</button>
      {!a.isDefault&&<button onClick={()=>act(()=>send("/addresses/"+a._id,{isDefault:true},"PUT"))}>Make default</button>}
      <button onClick={()=>confirm("Delete saved address?")&&act(()=>send("/addresses/"+a._id,null,"DELETE"))}>Delete</button>
    </article>)}</>
}

function Wishlist({rows,act}){
  const {addItem}=useCart();
  return rows.map(p=>{
    const variants=p.variants.filter(v=>v.isActive!==false);
    const remove=()=>send("/wishlist/"+p._id,undefined,"DELETE");
    return <form className="flex flex-wrap items-center gap-3 border-t py-4" key={p._id} onSubmit={e=>{
      e.preventDefault();const variant=variants[e.currentTarget.elements.choice?.value];
      act(async()=>{await addItem(p,1,variant);await remove()});
    }}>
      <a href={"/products/"+p.slug}>{p.name} · {money(p.price)}</a>
      {!!variants.length&&<select name="choice" required><option value="">Select variant</option>{variants.map((v,i)=><option key={i} disabled={v.stock<=v.reserved} value={i}>{v.value}</option>)}</select>}
      <button disabled={p.stock<=p.reserved}>{p.stock<=p.reserved?"Unavailable":"Move to cart"}</button>
      <button type="button" onClick={()=>act(remove)}>Remove</button>
    </form>
  });
}
export default function CustomerHub(){
  const [tab,setTab]=useState("Profile"),[data,setData]=useState(null),[revision,reload]=useState(0);
  const [busy,setBusy]=useState(false),[message,setMessage]=useState("");
  const path=sections[tab];
  useEffect(()=>{
    let active=true;
    apiRequest(path).then(r=>{if(active)setData(r.data)}).catch(e=>{if(active)setMessage(e.message)});
    return ()=>{active=false};
  },[path,revision]);
  async function act(fn){
    setBusy(true);setMessage("");
    try{await fn();setMessage("Saved");reload(n=>n+1)}
    catch(e){setMessage(e.message)}
    finally{setBusy(false)}
  }
  const props={rows:data,act};
  return <section className="mt-6 rounded-3xl border border-sand bg-white p-5 text-sm shadow-card [&_button]:m-1 [&_button]:rounded-full [&_button]:bg-oat [&_button]:px-4 [&_button]:py-2 [&_button:disabled]:opacity-50 [&_input:not([type=checkbox])]:block [&_input:not([type=checkbox])]:w-full [&_input]:rounded-xl [&_input]:border [&_input]:p-2 [&_select]:max-w-full [&_select]:rounded-xl [&_select]:border [&_select]:p-2 [&_article]:space-y-2 [&_article]:border-t [&_article]:py-4">
    <fieldset disabled={busy} className="min-w-0">
      <nav aria-label="Account">{Object.keys(sections).map(x=><button key={x} aria-pressed={tab===x} className="aria-pressed:!bg-espresso aria-pressed:text-white" onClick={()=>{setTab(x);setData(null);setMessage("");reload(n=>n+1)}}>{x}</button>)}</nav>
      <h2 className="my-4 font-serif text-2xl">{tab}</h2>
      <p role="status">{busy?"Saving…":message||(!data?"Loading…":"")}</p>
      {data?.length===0&&<p>No {tab.toLowerCase()} yet.</p>}
      {data&&tab==="Profile"&&<Profile user={data.user} act={act}/>}
      {data&&tab==="Addresses"&&<Addresses {...props}/>}
      {data&&tab==="Wishlist"&&<Wishlist {...props}/>}
      {data&&tab==="Orders"&&<Orders {...props} revision={revision}/>}
      {data&&tab==="Notifications"&&<>
        <button onClick={()=>act(()=>send(path+"/read-all",{}))}>Mark all read</button>
        {data.map(n=><article key={n._id}><strong>{n.subject}</strong><p>{n.body}</p>{!n.readAt&&<button onClick={()=>act(()=>send(path+"/"+n._id+"/read",{},"PATCH"))}>Mark read</button>}</article>)}
      </>}
    </fieldset>
  </section>
}
