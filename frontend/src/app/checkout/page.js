"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { apiRequest } from "@/services/api";

const SHIPPING_OPTIONS = [
  { id: "standard", label: "Standard Ground", estimatedDays: "5–7 business days", baseFee: 9 },
  { id: "express", label: "Express Studio", estimatedDays: "2–3 business days", baseFee: 18 },
  { id: "priority", label: "Next-Day Air", estimatedDays: "1 business day", baseFee: 29 },
];

const EMPTY_ADDRESS = {
  fullName: "",
  phone: "",
  streetLine1: "",
  streetLine2: "",
  city: "",
  state: "",
  postalCode: "",
  country: "US",
};

function CheckoutFlow() {
  const { user } = useAuth();
  const { items, subtotal, discountAmount, couponCode, refreshCart } = useCart();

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
  const [confirmedOrder, setConfirmedOrder] = useState(null);

  const idempotencyKey = useMemo(
    () => `ord_${user?.id || "guest"}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    [user?.id]
  );

  const discountedSubtotal = Math.max(0, subtotal - discountAmount);
  const selectedMethodObj = SHIPPING_OPTIONS.find((m) => m.id === shippingMethod) || SHIPPING_OPTIONS[0];
  const shippingFee =
    selectedMethodObj.id === "standard" && discountedSubtotal >= 75 ? 0 : selectedMethodObj.baseFee;
  const grandTotal = discountedSubtotal + shippingFee;

  function validateStepOne(event) {
    event.preventDefault();
    setError("");
    setStep(2);
  }

  async function handlePlaceOrder() {
    setSubmitting(true);
    setError("");
    try {
      const res = await apiRequest("/orders", {
        method: "POST",
        body: JSON.stringify({
          shippingAddress,
          billingAddress: sameAsShipping ? shippingAddress : billingAddress,
          sameAsShipping,
          shippingMethod,
          couponCode,
          idempotencyKey,
        }),
      });
      setConfirmedOrder(res.data);
      await refreshCart();
    } catch (err) {
      setError(err.message || "Unable to place order.");
    } finally {
      setSubmitting(false);
    }
  }

  if (confirmedOrder) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-sand bg-white p-8 shadow-card sm:p-10">
          <span className="inline-block rounded-full bg-sage-soft px-3.5 py-1 text-xs font-semibold text-sage-dark">
            Order Confirmed
          </span>
          <h1 className="mt-3 font-serif text-3xl font-semibold text-espresso">
            Thank you for your order, {confirmedOrder.shippingAddress?.fullName}!
          </h1>
          <p className="mt-2 text-sm text-charcoal">
            Order <span className="font-semibold text-espresso">{confirmedOrder.orderNumber}</span>{" "}
            has been placed. Estimated delivery:{" "}
            <span className="font-medium text-espresso">
              {confirmedOrder.shippingMethod?.estimatedDays}
            </span>
            .
          </p>

          <ul className="mt-6 divide-y divide-sand/60 border-y border-sand py-3 text-sm">
            {(confirmedOrder.items || []).map((item, idx) => (
              <li key={idx} className="flex justify-between py-2">
                <span>
                  {item.quantity} &times; {item.name}
                  {item.variantLabel ? ` (${item.variantLabel})` : ""}
                </span>
                <span className="font-semibold">${item.price * item.quantity}</span>
              </li>
            ))}
          </ul>

          <dl className="mt-4 space-y-1.5 text-sm">
            <div className="flex justify-between text-charcoal">
              <dt>Subtotal</dt>
              <dd>${confirmedOrder.subtotal}</dd>
            </div>
            {confirmedOrder.discountAmount > 0 && (
              <div className="flex justify-between text-sage-dark">
                <dt>Discount ({confirmedOrder.couponCode})</dt>
                <dd>-${confirmedOrder.discountAmount}</dd>
              </div>
            )}
            <div className="flex justify-between text-charcoal">
              <dt>Shipping ({confirmedOrder.shippingMethod?.label})</dt>
              <dd>{confirmedOrder.shippingFee === 0 ? "Free" : `$${confirmedOrder.shippingFee}`}</dd>
            </div>
            <div className="flex justify-between pt-2 font-serif text-lg font-semibold text-espresso">
              <dt>Total</dt>
              <dd>${confirmedOrder.totalAmount}</dd>
            </div>
          </dl>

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

  if (items.length === 0) {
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
    <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="border-b border-sand pb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-clay">
          Step {step} of 3
        </p>
        <h1 className="mt-2 font-serif text-3xl font-semibold text-espresso sm:text-4xl">
          Checkout
        </h1>
      </div>

      {error && (
        <div className="mt-6 rounded-2xl border border-clay/30 bg-clay-soft px-4 py-3 text-xs font-medium text-clay-dark">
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
                type="submit"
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
                  const fee =
                    option.id === "standard" && discountedSubtotal >= 75 ? 0 : option.baseFee;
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
                        {fee === 0 ? "Free" : `$${fee}`}
                      </span>
                    </label>
                  );
                })}
              </div>

              <div className="flex gap-3 pt-2">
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

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setStep(2)}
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
                  {submitting ? "Placing Order..." : `Place Order · $${grandTotal}`}
                </button>
              </div>
            </div>
          )}
        </div>

        <aside className="lg:col-span-4">
          <div className="rounded-3xl border border-sand bg-white p-6 shadow-card">
            <h2 className="font-serif text-xl font-semibold text-espresso">Order Summary</h2>
            <ul className="mt-4 divide-y divide-sand/60 text-sm">
              {items.map((item) => (
                <li
                  key={`${item.product.id}-${item.variant?.value || "default"}`}
                  className="flex justify-between py-2.5"
                >
                  <span className="pr-2 text-charcoal">
                    {item.quantity} &times; {item.product.name}
                  </span>
                  <span className="font-medium text-espresso">
                    ${item.product.price * item.quantity}
                  </span>
                </li>
              ))}
            </ul>

            <dl className="mt-4 space-y-2 border-t border-sand pt-4 text-sm">
              <div className="flex justify-between text-charcoal">
                <dt>Subtotal</dt>
                <dd>${subtotal}</dd>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-sage-dark">
                  <dt>Discount ({couponCode})</dt>
                  <dd>-${discountAmount}</dd>
                </div>
              )}
              <div className="flex justify-between text-charcoal">
                <dt>Shipping</dt>
                <dd>{shippingFee === 0 ? "Free" : `$${shippingFee}`}</dd>
              </div>
              <div className="flex justify-between border-t border-sand pt-3 font-serif text-lg font-semibold text-espresso">
                <dt>Total</dt>
                <dd>${grandTotal}</dd>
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
    <ProtectedRoute>
      <CheckoutFlow />
    </ProtectedRoute>
  );
}
