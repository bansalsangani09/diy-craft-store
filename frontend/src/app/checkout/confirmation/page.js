"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import InvoiceDownload from "@/components/InvoiceDownload";
import {apiRequest} from "@/services/api";
import {useAuth} from "@/context/AuthContext";

const money=n=>"\u20b9"+(n/100).toFixed(2);

export default function Confirmation(){
  const {loading}=useAuth();
  const [confirmedOrder,setOrder]=useState(null);
  const [error,setError]=useState("");
  useEffect(()=>{
    if(loading)return;
    let live=true;
    const number=new URLSearchParams(location.search).get("order");
    if(!number){setError("Missing order number.");return}
    const token=sessionStorage.getItem("order:"+number);
    apiRequest("/orders/"+encodeURIComponent(number),{headers:token?{"X-Guest-Token":token}:{}})
      .then(({data:{order}})=>{
        if(!live)return;
        if(order.paymentStatus!=="paid" || order.status==="cancelled")setError("This order is not confirmed. Check your order status.");
        else setOrder(order);
      }).catch(e=>{if(live)setError(e.message)});
    return ()=>{live=false};
  },[loading]);
  if(!confirmedOrder)return <main className="p-10 text-center" role="status">{error || "Loading order..."}
    {error && <p><button onClick={()=>location.reload()}>Try again</button> | <Link href="/account">My account</Link></p>}</main>;

    return (
      <main className="mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-sand bg-white p-8 shadow-card sm:p-10">
          <span className="inline-block rounded-full bg-sage-soft px-3.5 py-1 text-xs font-semibold text-sage-dark">
            Order Confirmed
          </span>
          <h1 className="mt-3 font-serif text-3xl font-semibold text-espresso">
            Thank you for ordering from Hunarloom, {confirmedOrder.shippingAddress?.fullName}!
          </h1>
          <p className="mt-2 text-sm text-charcoal">
            Order <span className="font-semibold text-espresso">{confirmedOrder.orderNumber}</span>{" "}
            has been placed. Estimated delivery:{" "}
            <span className="font-medium text-espresso">
              {confirmedOrder.shippingMethod?.estimatedDays}
            </span>
            .
          </p>

          <p className="mt-3 font-semibold">Payment status: Paid</p>
          <p className="break-words">Deliver to: {[confirmedOrder.shippingAddress.streetLine1, confirmedOrder.shippingAddress.streetLine2, confirmedOrder.shippingAddress.city, confirmedOrder.shippingAddress.state, confirmedOrder.shippingAddress.postalCode].filter(Boolean).join(", ")}</p>
          <ul className="mt-6 divide-y divide-sand/60 border-y border-sand py-3 text-sm">
            {(confirmedOrder.items || []).map((item, idx) => (
              <li key={idx} className="flex justify-between py-2">
                <span>
                  {item.quantity} &times; {item.name}
                  {item.variantLabel ? ` (${item.variantLabel})` : ""}
                </span>
                <span className="font-semibold">{money(item.price * item.quantity)}</span>
              </li>
            ))}
          </ul>

          <dl className="mt-4 space-y-1.5 text-sm">
            <div className="flex justify-between text-charcoal">
              <dt>Subtotal</dt>
              <dd>{money(confirmedOrder.subtotal)}</dd>
            </div>
            {confirmedOrder.discountAmount > 0 && (
              <div className="flex justify-between text-sage-dark">
                <dt>Discount ({confirmedOrder.couponCode})</dt>
                <dd>-{money(confirmedOrder.discountAmount)}</dd>
              </div>
            )}
            <div className="flex justify-between text-charcoal">
              <dt>Shipping ({confirmedOrder.shippingMethod?.label})</dt>
              <dd>{confirmedOrder.shippingFee === 0 ? "Free" : money(confirmedOrder.shippingFee)}</dd>
            </div>
            <div className="flex justify-between pt-2 font-serif text-lg font-semibold text-espresso">
              <dt>Total</dt>
              <dd>{money(confirmedOrder.totalAmount)}</dd>
            </div>
          </dl>

          <InvoiceDownload order={confirmedOrder} />
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/shop"
              className="rounded-full bg-espresso px-6 py-3 text-sm font-semibold text-linen hover:bg-clay"
            >
              Continue Shopping
            </Link>
            <Link
              href="/account"
              className="rounded-full border border-sand px-6 py-3 text-sm font-semibold text-espresso hover:bg-oat"
            >
              View Account
            </Link>
          </div>
        </div>
      </main>
    );
  }
