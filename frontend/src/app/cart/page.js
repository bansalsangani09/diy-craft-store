"use client";

import { useState } from "react";
import Link from "next/link";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";

export default function CartPage() {
  const { user } = useAuth();
  const {
    items,
    subtotal,
    discountAmount,
    couponCode,
    shippingEstimate,
    cartError,
    total,
    loading,
    updateQuantity,
    removeItem,
    applyCoupon,
    removeCoupon,
  } = useCart();

  const [couponInput, setCouponInput] = useState("");
  const [couponMessage, setCouponMessage] = useState({ type: "", text: "" });
  const [busy, setBusy] = useState(false);

  async function handleApplyCoupon(event) {
    event.preventDefault();
    if (!couponInput.trim()) return;
    setBusy(true);
    setCouponMessage({ type: "", text: "" });
    try {
      await applyCoupon(couponInput.trim());
      setCouponInput("");
      setCouponMessage({ type: "success", text: "Coupon applied." });
    } catch (err) {
      setCouponMessage({ type: "error", text: err.message || "Invalid coupon." });
    } finally {
      setBusy(false);
    }
  }

  const [actionError,setActionError] = useState("");
  async function change(action) {
    if(busy) return;
    setBusy(true);
    setActionError("");
    try { await action(); }
    catch (err) { setActionError(err.message); }
    finally { setBusy(false); }
  }
  if (cartError) return <main className="p-10 text-center" role="alert">{cartError} <button className="underline" onClick={()=>location.reload()}>Reload cart</button></main>;
  if (loading) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="h-64 animate-pulse rounded-3xl bg-oat" />
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="border-b border-sand pb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-clay">
          Your Craft Box
        </p>
        <h1 className="mt-2 font-serif text-3xl font-semibold text-espresso sm:text-4xl">
          Shopping Cart
        </h1>
      </div>

      {actionError && <p className="my-3 text-clay-dark" role="alert">{actionError}</p>}
      {items.length === 0 ? (
        <div className="mt-10 rounded-3xl border border-sand bg-white px-6 py-16 text-center shadow-card">
          <h2 className="font-serif text-2xl font-semibold text-espresso">Your cart is empty</h2>
          <p className="mt-2 text-sm text-charcoal">
            Explore our small-batch pottery, tufting, macramé, soy candle, and paint-by-numbers
            kits.
          </p>
          <Link
            href="/shop"
            className="mt-6 inline-block rounded-full bg-espresso px-7 py-3 text-sm font-semibold text-linen hover:bg-clay"
          >
            Browse DIY Kits
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            {items.map((item) => {
              const variantVal = item.variant?.value || null;
              return (
                <article
                  key={`${item.product.id}-${variantVal || "default"}`}
                  className="flex flex-col gap-4 rounded-3xl border border-sand bg-white p-5 shadow-card sm:flex-row sm:items-center"
                >
                  <Link
                    href={`/products/${item.product.slug}`}
                    className="h-24 w-28 shrink-0 overflow-hidden rounded-2xl bg-oat"
                  >
                    <img
                      src={item.product.images?.[0] || "/images/hero-studio.jpg"}
                      alt={item.product.name}
                      className="h-full w-full object-cover"
                    />
                  </Link>

                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-clay">
                      {item.product.categoryLabel}
                    </p>
                    <Link
                      href={`/products/${item.product.slug}`}
                      className="mt-0.5 block font-serif text-lg font-semibold text-espresso hover:text-clay"
                    >
                      {item.product.name}
                    </Link>
                    {item.variant?.value && (
                      <p className="mt-0.5 text-xs text-charcoal">
                        {item.variant.name}: {item.variant.value}
                      </p>
                    )}
                    <p className="mt-1 text-sm font-medium text-espresso">₹{(item.product.price/100).toFixed(2)}</p>
                  </div>

                  <div className="flex items-center justify-between gap-4 sm:justify-end">
                    <div className="inline-flex items-center rounded-full border border-sand bg-linen px-2 py-1">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        onClick={() =>
                          change(()=>updateQuantity(item.product.id, item.quantity - 1, variantVal))
                        }
                        className="h-7 w-7 rounded-full text-sm font-semibold hover:bg-oat"
                      >
                        &minus;
                      </button>
                      <span className="w-8 text-center text-xs font-semibold">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        disabled={busy || item.quantity >= Math.min(10, item.product.stock ?? 10)}
                        onClick={() =>
                          change(()=>updateQuantity(item.product.id, item.quantity + 1, variantVal))
                        }
                        className="h-7 w-7 rounded-full text-sm font-semibold hover:bg-oat disabled:opacity-40"
                      >
                        +
                      </button>
                    </div>

                    <span className="w-16 text-right font-serif text-base font-semibold text-espresso">
                      ₹{(item.product.price * item.quantity/100).toFixed(2)}
                    </span>

                    <button
                      type="button"
                      onClick={() => change(()=>removeItem(item.product.id, variantVal))}
                      className="text-xs font-semibold text-clay hover:text-clay-dark"
                    >
                      Remove
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          <aside className="lg:col-span-4">
            <div className="rounded-3xl border border-sand bg-white p-6 shadow-card">
              <h2 className="font-serif text-xl font-semibold text-espresso">Order Summary</h2>

              {shippingEstimate?.remainingForFreeShipping > 0 ? (
                <p className="mt-3 rounded-2xl bg-oat/70 px-3.5 py-2.5 text-xs text-espresso">
                  Add <span className="font-semibold">₹{(shippingEstimate.remainingForFreeShipping/100).toFixed(2)}</span>{" "}
                  more for free standard shipping.
                </p>
              ) : (
                <p className="mt-3 rounded-2xl bg-sage-soft px-3.5 py-2.5 text-xs font-medium text-sage-dark">
                  You unlocked free standard shipping!
                </p>
              )}

              <form onSubmit={handleApplyCoupon} className="mt-5 flex gap-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder="Coupon code (e.g. CRAFT15)"
                  className="w-full rounded-full border border-sand bg-linen/60 px-4 py-2 text-xs text-espresso uppercase placeholder:normal-case focus:border-clay focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="shrink-0 rounded-full border border-sand px-4 py-2 text-xs font-semibold text-espresso hover:bg-oat disabled:opacity-50"
                >
                  Apply
                </button>
              </form>

              {!user && (
                <p className="mt-2 text-[11px] text-charcoal">
                  Sign in at checkout to apply coupon codes.
                </p>
              )}

              {couponMessage.text && (
                <p
                  className={`mt-2 text-xs ${
                    couponMessage.type === "error" ? "text-clay-dark" : "text-sage-dark"
                  }`}
                >
                  {couponMessage.text}
                </p>
              )}

              {couponCode && (
                <div className="mt-3 flex items-center justify-between rounded-xl bg-sage-soft px-3 py-1.5 text-xs text-sage-dark">
                  <span className="font-semibold">Code: {couponCode}</span>
                  <button
                    type="button"
                    onClick={()=>change(removeCoupon)}
                    className="font-semibold underline"
                  >
                    Remove
                  </button>
                </div>
              )}

              <dl className="mt-5 space-y-2.5 border-t border-sand pt-4 text-sm">
                <div className="flex justify-between text-charcoal">
                  <dt>Subtotal</dt>
                  <dd className="font-medium text-espresso">₹{(subtotal/100).toFixed(2)}</dd>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-sage-dark">
                    <dt>Discount</dt>
                    <dd className="font-medium">-₹{(discountAmount/100).toFixed(2)}</dd>
                  </div>
                )}
                <div className="flex justify-between text-charcoal">
                  <dt>Estimated Shipping</dt>
                  <dd className="font-medium text-espresso">
                    {shippingEstimate?.shippingFee === 0 ? "Free" : `₹${((shippingEstimate?.shippingFee??0)/100).toFixed(2)}`}
                  </dd>
                </div>
                <div className="flex justify-between border-t border-sand pt-3 font-serif text-lg font-semibold text-espresso">
                  <dt>Total</dt>
                  <dd>₹{(total/100).toFixed(2)}</dd>
                </div>
              </dl>

              <Link
                href="/checkout"
                className="mt-6 block w-full rounded-full bg-espresso py-3.5 text-center text-sm font-semibold text-linen transition-colors hover:bg-clay"
              >
                Proceed to Checkout
              </Link>
            </div>
          </aside>
        </div>
      )}
    </main>
  );
}
