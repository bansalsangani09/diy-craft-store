"use client";

import { useMemo, useRef, useState, useEffect } from "react";
import Link from "next/link";
import {pay} from "./payment";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { apiRequest } from "@/services/api";

const money=n=>"₹"+(n/100).toFixed(2);
const post=(path,body,method="POST")=>apiRequest(path,{method,body:JSON.stringify(body)});

const EMPTY_ADDRESS = {
  fullName: "",
  phone: "",
  streetLine1: "",
  streetLine2: "",
  city: "",
  state: "",
  postalCode: "",
  country: "IN",
};

function CheckoutFlow() {
  const { user, loading: authLoading } = useAuth();
  const { items, loading, cartError, subtotal, discountAmount, couponCode, clearCart } = useCart();

  const [step, setStep] = useState(1);
  const [shippingAddress, setShippingAddress] = useState({
    ...EMPTY_ADDRESS,
    fullName: user?.name || "",
  });
  const [sameAsShipping, setSameAsShipping] = useState(true);
  const [billingAddress, setBillingAddress] = useState(EMPTY_ADDRESS);
  const [shippingMethod, setShippingMethod] = useState("standard");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const redirecting=useRef(false);
  const busy=useRef(false);
  const [restoring,setRestoring]=useState(true);

  const idempotencyKey = useMemo(
    () => `ord_${user?.id || "guest"}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    [user?.id]
  );

  const [email,setEmail]=useState(user?.email||"");
  const [addresses,setAddresses]=useState([]);
  const [gift,setGift]=useState({isGift:false,giftWrap:false,hidePrices:true,message:""});
  const [quote,setQuote]=useState(null);
  const [pending,setPending]=useState(null);
  const [receipt,setReceipt]=useState(null);
  const recoveryKey="checkout:"+ (user?.id || "guest");

  function finish(order){
    if(redirecting.current || order.paymentStatus!=="paid" || order.status==="cancelled")return;
    redirecting.current=true;
    sessionStorage.removeItem(recoveryKey);
    if(!user)void clearCart();
    window.location.replace("/checkout/confirmation?order="+encodeURIComponent(order.orderNumber));
  }

  useEffect(()=>{
    if(authLoading)return;
    const number=sessionStorage.getItem(recoveryKey);
    if(!number){setRestoring(false);return}
    const guestToken=sessionStorage.getItem("order:"+number);
    const headers=guestToken?{"X-Guest-Token":guestToken}:{};
    let live=true;
    apiRequest("/orders/"+encodeURIComponent(number),{headers}).then(({data:{order}})=>{
      if(!live)return;
      if(order.status==="cancelled" || order.paymentStatus==="refunded"){
        sessionStorage.removeItem(recoveryKey);
        setRestoring(false);
        return;
      }
      if(order.paymentStatus==="paid")return finish(order);
      setPending({order,guestToken});
      setShippingAddress(order.shippingAddress);
      setQuote({delivery:order.shippingMethod,pricing:order.pricing});
      setStep(3);
      setRestoring(false);
    }).catch(e=>{
      if(!live)return;
      if(e.status===404){sessionStorage.removeItem(recoveryKey);setRestoring(false)}
      else setError("Cannot restore your payment yet. Reload to check the original order.");
    });
    return ()=>{live=false};
  },[authLoading,recoveryKey]);

  useEffect(()=>{
    if(!restoring)document.querySelector("main h1")?.focus({preventScroll:true});
    window.scrollTo({top:0,behavior:"instant"});
  },[step,error,restoring]);

  useEffect(()=>{
    if(!user)return;
    setEmail(user.email);
    apiRequest("/addresses").then(({data})=>{
      setAddresses(data);
      const home=data.find(a=>a.isDefault);
      if(home)setShippingAddress(prev=>prev.streetLine1?prev:home);
    }).catch(e=>setError(e.message));
  },[user]);
  const selectedMethodObj=quote?.delivery||{};
  const SHIPPING_OPTIONS=quote?[{...quote.delivery,id:"standard"}]:[];
  const shippingFee=quote?.pricing.shippingFee??0;
  const grandTotal=quote?.pricing.grandTotal??subtotal-discountAmount;
  const payload={contact:{email,phone:shippingAddress.phone},shippingAddress,billingAddress:sameAsShipping?shippingAddress:billingAddress,sameAsShipping,shippingMethod,couponCode,gift,idempotencyKey};

  async function validateStepOne(event){
    event.preventDefault();
    setSubmitting(true);setError("");
    try{
      if(!user)await post("/cart/guest",{items:items.map(i=>({productId:i.product.id,quantity:i.quantity,variant:i.variant}))},"PUT");
      const {data}=await post("/checkout/quote",payload);
      setQuote(data);setStep(2);
    }catch(e){setError(e.message)}
    finally{setSubmitting(false)}
  }


  async function status({order,guestToken},method="POST"){
    const {data}=await apiRequest("/orders/"+encodeURIComponent(order.orderNumber)+"/payment-status",{
      method,headers:guestToken?{"X-Guest-Token":guestToken}:{}
    });
    return data;
  }

  // Watch the same reservation even after dismissal or an interrupted SDK response.
  useEffect(()=>{
    if(!pending)return;
    let stopped=false, checking=false, timer;
    async function check(event){
      if(stopped || checking || document.hidden || redirecting.current)return;
      clearTimeout(timer);
      checking=true;
      try{
        // The server polls Razorpay; ordinary ticks only read local state.
        const data=await status(pending,event ? "POST" : "GET");
        if(stopped)return;
        if(data.paymentStatus==="paid")return finish(data);
        if(!data.retry){
          stopped=true;
          sessionStorage.removeItem(recoveryKey);
          setError("Reservation ended. Check your orders before starting again.");
          return;
        }
      }catch{ /* A temporary gateway error does not invalidate the reservation. */ }
      finally{
        checking=false;
        if(!stopped && !redirecting.current)timer=setTimeout(check,8000);
      }
    }
    timer=setTimeout(()=>check(true),pending.payment?6000:0);
    window.addEventListener("focus",check);
    document.addEventListener("visibilitychange",check);
    return ()=>{
      stopped=true;
      clearTimeout(timer);
      window.removeEventListener("focus",check);
      document.removeEventListener("visibilitychange",check);
    };
  },[pending]);

  async function handlePlaceOrder(){
    if(busy.current || redirecting.current)return;
    busy.current=true;
    setSubmitting(true);
    setError("");
    try{
      const created=pending||(await post("/checkout/orders",{...payload,quotedTotal:grandTotal})).data;
      const number=created.order.orderNumber;
      setPending(created);
      if(created.guestToken)sessionStorage.setItem("order:"+number,created.guestToken);
      sessionStorage.setItem(recoveryKey,number);
      let payment=created.payment;
      if(pending){
        const data=await status(created);
        if(data.paymentStatus==="paid")return finish(data);
        if(!data.retry)throw new Error("Reservation ended. Check your orders.");
        payment=data.retry;
      }
      if(redirecting.current)return;
      if(payment.amount!==grandTotal || payment.amount!==created.order.totalAmount)
        throw new Error("Amount changed. Check your order before paying.");
      const signature=receipt||await pay(payment);
      if(signature.razorpay_order_id!==payment.razorpayOrderId)throw new Error("Unexpected payment order.");
      setReceipt(signature);
      const {data}=await post("/payments/verify",signature);
      if(data.orderNumber!==number || data.paymentStatus!=="paid")throw new Error("Awaiting payment verification.");
      finish(data);
    }catch(err){
      setError(err.code==="CAPTURE_PENDING" ? "Waiting for payment confirmation. Do not pay again." : err.message || "Unable to place order.");
    }finally{
      busy.current=false;
      setSubmitting(false);
    }
  }

  if(restoring)return <main className="p-10 text-center" role="status">{error || "Checking checkout..."}</main>;
  const summaryItems=pending?pending.order.items.map(i=>({quantity:i.quantity,product:{id:i.product,name:i.name,price:i.price},variant:{value:i.variantValue}}))
    :quote?quote.items.map(i=>({quantity:i.quantity,product:{id:i.productId,name:i.title,price:i.unitPrice},variant:{value:i.variantLabel}})):items;
  const discount=quote?.pricing.discountTotal ?? discountAmount;
  if (!pending && (loading || cartError)) return <main className="p-10 text-center" role="status">{cartError || "Loading your cart..."}</main>;
  if (!pending && items.length === 0) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-sand bg-white p-10 shadow-card">
          <h1 className="font-serif text-3xl font-semibold text-espresso">Your cart is empty</h1>
          <p className="mt-2 text-sm text-charcoal">Add a DIY craft kit before checking out.</p>
          <Link
            href="/shop"
            className="mt-6 inline-block rounded-full bg-espresso px-6 py-3 text-sm font-semibold text-linen hover:bg-clay"
          >
            Browse Kits
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl [&_button]:min-h-11 [&_input]:min-w-0 [&_select]:max-w-full px-4 py-12 sm:px-6 lg:px-8">
      <div className="border-b border-sand pb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-clay">
          Step {step} of 3
        </p>
        <h1 tabIndex={-1} className="mt-2 font-serif text-3xl font-semibold text-espresso sm:text-4xl">
          Hunarloom Checkout
        </h1>
      </div>

      {error && (
        <div role="alert" className="mt-6 rounded-2xl border border-clay/30 bg-clay-soft px-4 py-3 text-xs font-medium text-clay-dark">
          {error}
        </div>
      )}

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-8">
          {step === 1 && (
            <form
              onSubmit={validateStepOne}
              className="space-y-6 rounded-3xl border border-sand bg-white p-6 shadow-card sm:p-8"
            >
              <h2 className="font-serif text-xl font-semibold text-espresso">
                1. Customer &amp; Shipping Address
              </h2>
              <input required type="email" placeholder="Contact email" className="w-full rounded-xl border p-3" value={email} onChange={e=>setEmail(e.target.value)}/>
              {!!addresses.length&&<select aria-label="Saved address" onChange={e=>setShippingAddress(addresses.find(a=>a._id===e.target.value)||EMPTY_ADDRESS)} value={shippingAddress._id||""}>
                <option value="">New address</option>{addresses.map(a=><option value={a._id} key={a._id}>{a.label} · {a.streetLine1}</option>)}
              </select>}
              <label className="block"><input type="checkbox" checked={gift.isGift} onChange={e=>setGift({...gift,isGift:e.target.checked,giftWrap:false})}/> This is a gift</label>
              {gift.isGift&&<div><input placeholder="Gift message" maxLength={250} value={gift.message} onChange={e=>setGift({...gift,message:e.target.value})}/>
                <label><input type="checkbox" checked={gift.giftWrap} onChange={e=>setGift({...gift,giftWrap:e.target.checked})}/> Gift wrap</label></div>}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-espresso">Full Name</label>
                  <input
                    required
                    value={shippingAddress.fullName}
                    onChange={(e) =>
                      setShippingAddress({ ...shippingAddress, fullName: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-sand px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-espresso">Phone</label>
                  <input
                    required
                    value={shippingAddress.phone}
                    onChange={(e) =>
                      setShippingAddress({ ...shippingAddress, phone: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-sand px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-espresso">Street Address</label>
                <input
                  required
                  value={shippingAddress.streetLine1}
                  onChange={(e) =>
                    setShippingAddress({ ...shippingAddress, streetLine1: e.target.value })
                  }
                  className="mt-1 w-full rounded-xl border border-sand px-3.5 py-2.5 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-semibold text-espresso">City</label>
                  <input
                    required
                    value={shippingAddress.city}
                    onChange={(e) =>
                      setShippingAddress({ ...shippingAddress, city: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-sand px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-espresso">State</label>
                  <input
                    required
                    value={shippingAddress.state}
                    onChange={(e) =>
                      setShippingAddress({ ...shippingAddress, state: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-sand px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-espresso">Postal Code</label>
                  <input
                    required
                    value={shippingAddress.postalCode}
                    onChange={(e) =>
                      setShippingAddress({ ...shippingAddress, postalCode: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-sand px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 pt-2 text-xs font-semibold text-espresso">
                <input
                  type="checkbox"
                  checked={sameAsShipping}
                  onChange={(e) => setSameAsShipping(e.target.checked)}
                />
                Billing address is the same as shipping address
              </label>

              {!sameAsShipping && (
                <div className="space-y-4 border-t border-sand pt-4">
                  <h3 className="font-serif text-lg font-semibold text-espresso">Billing Address</h3>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <input
                      required
                      placeholder="Full Name"
                      value={billingAddress.fullName}
                      onChange={(e) =>
                        setBillingAddress({ ...billingAddress, fullName: e.target.value })
                      }
                      className="rounded-xl border border-sand px-3.5 py-2.5 text-sm"
                    />
                    <input
                      required
                      placeholder="Phone"
                      value={billingAddress.phone}
                      onChange={(e) =>
                        setBillingAddress({ ...billingAddress, phone: e.target.value })
                      }
                      className="rounded-xl border border-sand px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <input
                    required
                    placeholder="Street Address"
                    value={billingAddress.streetLine1}
                    onChange={(e) =>
                      setBillingAddress({ ...billingAddress, streetLine1: e.target.value })
                    }
                    className="w-full rounded-xl border border-sand px-3.5 py-2.5 text-sm"
                  />
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <input
                      required
                      placeholder="City"
                      value={billingAddress.city}
                      onChange={(e) =>
                        setBillingAddress({ ...billingAddress, city: e.target.value })
                      }
                      className="rounded-xl border border-sand px-3.5 py-2.5 text-sm"
                    />
                    <input
                      required
                      placeholder="State"
                      value={billingAddress.state}
                      onChange={(e) =>
                        setBillingAddress({ ...billingAddress, state: e.target.value })
                      }
                      className="rounded-xl border border-sand px-3.5 py-2.5 text-sm"
                    />
                    <input
                      required
                      placeholder="Postal Code"
                      value={billingAddress.postalCode}
                      onChange={(e) =>
                        setBillingAddress({ ...billingAddress, postalCode: e.target.value })
                      }
                      className="rounded-xl border border-sand px-3.5 py-2.5 text-sm"
                    />
                  </div>
                </div>
              )}

              <button
                type="submit" disabled={submitting}
                className="rounded-full bg-espresso px-7 py-3 text-sm font-semibold text-linen hover:bg-clay"
              >
                Continue to Shipping Method
              </button>
            </form>
          )}

          {step === 2 && (
            <div className="space-y-5 rounded-3xl border border-sand bg-white p-6 shadow-card sm:p-8">
              <h2 className="font-serif text-xl font-semibold text-espresso">
                2. Select Shipping Method
              </h2>

              <div className="space-y-3">
                {SHIPPING_OPTIONS.map((option) => {
                  const fee = shippingFee;
                  return (
                    <label
                      key={option.id}
                      className={`flex cursor-pointer items-center justify-between rounded-2xl border p-4 transition-colors ${
                        shippingMethod === option.id
                          ? "border-clay bg-clay-soft/40"
                          : "border-sand hover:bg-oat/40"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <input
                          type="radio"
                          name="shippingMethod"
                          checked={shippingMethod === option.id}
                          onChange={() => setShippingMethod(option.id)}
                        />
                        <div>
                          <p className="text-sm font-semibold text-espresso">{option.label}</p>
                          <p className="text-xs text-charcoal">Est. {option.estimatedDays}</p>
                        </div>
                      </div>
                      <span className="font-serif text-base font-semibold text-espresso">
                        {fee === 0 ? "Free" : money(fee)}
                      </span>
                    </label>
                  );
                })}
              </div>

              <div className="flex flex-col gap-3 sm:flex-row pt-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="rounded-full border border-sand px-6 py-3 text-sm font-semibold text-espresso hover:bg-oat"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="rounded-full bg-espresso px-7 py-3 text-sm font-semibold text-linen hover:bg-clay"
                >
                  Review Order
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6 rounded-3xl border border-sand bg-white p-6 shadow-card sm:p-8">
              <h2 className="font-serif text-xl font-semibold text-espresso">
                3. Review &amp; Confirm Order
              </h2>

              <div className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
                <div className="rounded-2xl border border-sand bg-linen/50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-charcoal">
                    Shipping To
                  </p>
                  <p className="mt-1 font-semibold text-espresso">{shippingAddress.fullName}</p>
                  <p className="text-xs text-charcoal">
                    {shippingAddress.streetLine1}, {shippingAddress.city},{" "}
                    {shippingAddress.state} {shippingAddress.postalCode}
                  </p>
                </div>
                <div className="rounded-2xl border border-sand bg-linen/50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-charcoal">
                    Delivery Method
                  </p>
                  <p className="mt-1 font-semibold text-espresso">{selectedMethodObj.label}</p>
                  <p className="text-xs text-charcoal">Est. {selectedMethodObj.estimatedDays}</p>
                </div>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row">
                <button
                  type="button"
                  disabled={submitting || !!pending} onClick={() => setStep(2)}
                  className="rounded-full border border-sand px-6 py-3 text-sm font-semibold text-espresso hover:bg-oat"
                >
                  Back
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handlePlaceOrder}
                  className="rounded-full bg-clay px-8 py-3 text-sm font-semibold text-white hover:bg-clay-dark disabled:opacity-50"
                >
                  {submitting ? "Waiting for payment..." : receipt?"Retry verification":pending?"Check status / retry payment":`Pay in test mode · ${money(grandTotal)}`}
                </button>
              </div>
            </div>
          )}
        </div>

        <aside className="lg:col-span-4">
          <div className="rounded-3xl border border-sand bg-white p-6 shadow-card">
            <h2 className="font-serif text-xl font-semibold text-espresso">Order Summary</h2>
            <ul className="mt-4 divide-y divide-sand/60 text-sm">
              {summaryItems.map((item) => (
                <li
                  key={`${item.product.id}-${item.variant?.value || "default"}`}
                  className="flex justify-between py-2.5"
                >
                  <span className="pr-2 text-charcoal">
                    {item.quantity} &times; {item.product.name}
                  </span>
                  <span className="font-medium text-espresso">
                    {money(item.product.price * item.quantity)}
                  </span>
                </li>
              ))}
            </ul>

            <dl className="mt-4 space-y-2 border-t border-sand pt-4 text-sm">
              <div className="flex justify-between text-charcoal">
                <dt>Subtotal</dt>
                <dd>{money(quote?.pricing.itemsSubtotal ?? subtotal)}</dd>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-sage-dark">
                  <dt>Discount ({pending?.order.couponCode || couponCode})</dt>
                  <dd>-{money(discount)}</dd>
                </div>
              )}
              <div className="flex justify-between text-charcoal">
                <dt>Shipping</dt>
                <dd>{!quote?"Pending":shippingFee === 0 ? "Free" : money(shippingFee)}</dd>
              </div>
              <div className="flex justify-between border-t border-sand pt-3 font-serif text-lg font-semibold text-espresso">
                <dt>Total {quote&&"(GST "+money(quote.pricing.taxTotal)+", wrap "+money(quote.pricing.giftWrapFee)+")"}</dt>
                <dd>{quote?money(grandTotal):"Calculated after address"}</dd>
              </div>
            </dl>
          </div>
        </aside>
      </div>
    </main>
  );
}

export default function CheckoutPage() {
  return (
    <>
      <CheckoutFlow />
    </>
  );
}
