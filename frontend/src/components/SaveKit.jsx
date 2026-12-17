"use client";
import {useEffect,useState} from "react";
import {useAuth} from "@/context/AuthContext";
import {apiRequest} from "@/services/api";

export default function SaveKit({kit}){
  const {user,loading}=useAuth();
  const id=kit._id||kit.id;
  const [saved,set]=useState(false),[busy,wait]=useState(false),[error,fail]=useState("");
  useEffect(()=>{
    set(user?.wishlist?.includes(id)||false);
    function sync(e){if(e.detail.id===id)set(e.detail.next)}
    window.addEventListener("wishlist",sync);
    return ()=>window.removeEventListener("wishlist",sync);
  },[user,id]);
  async function toggle(next){
    if(!user){
      sessionStorage.setItem("pendingKit",id);
      location.assign("/login?redirect="+encodeURIComponent("/products/"+kit.slug));
      return;
    }
    wait(true);fail("");set(next);
    try{
      await apiRequest("/wishlist/"+id,{method:next?"POST":"DELETE"});
      window.dispatchEvent(new CustomEvent("wishlist",{detail:{id,next}}));
    }catch(e){set(!next);fail(e.message)}
    finally{wait(false)}
  }
  useEffect(()=>{
    if(user&&id&&sessionStorage.getItem("pendingKit")===id){
      sessionStorage.removeItem("pendingKit");toggle(true);
    }
  },[user,id]);
  if(!/^[a-f0-9]{24}$/i.test(id))return null;
  return <div className="px-4 py-2 text-sm text-clay-dark"><button type="button" disabled={busy||loading} aria-pressed={saved} onClick={()=>toggle(!saved)}>{saved?"♥ Saved":"♡ Save kit"}</button>{error&&<p role="alert">{error}</p>}</div>
}
