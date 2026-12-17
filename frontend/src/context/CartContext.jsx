"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { apiRequest } from "@/services/api";

const CartContext = createContext(null);
const GUEST_STORAGE_KEY = "craft_cart_v1";
function computeGuestSummary(items, { flatFee = 9900, freeShippingThreshold = 149900 } = {}) {
  const subtotal = items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const shippingFee = items.length === 0 ? 0 : subtotal >= freeShippingThreshold ? 0 : flatFee;
  return {
    items,
    itemCount,
    subtotal,
    discountAmount: 0,
    couponCode: null,
    shippingEstimate: {
      shippingFee,
      freeShippingThreshold: freeShippingThreshold,
      remainingForFreeShipping: Math.max(0, freeShippingThreshold - subtotal),
    },
    total: subtotal + shippingFee,
  };
}

function readGuestItems() {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(GUEST_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeGuestItems(items) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}

export function CartProvider({ children }) {
  const { user, loading: authLoading } = useAuth();
  const [cartError, setCartError] = useState("");
  const [rates, setRates] = useState({});
  useEffect(() => {
    if (!user) apiRequest("/shipping/rates").then(res => setRates(res.data)).catch(() => {});
  }, [user]);
  const [cart, setCart] = useState(() => computeGuestSummary([]));
  const [loading, setLoading] = useState(false);

  const loadAuthenticatedCart = useCallback(async () => {
    setLoading(true);
    setCartError("");
    try {
      const guestItems = readGuestItems();
      if (guestItems.length > 0) {
        const syncPayload = guestItems.map((item) => ({
          productId: item.product.id,
          quantity: item.quantity,
          variant: item.variant || null,
        }));
        const res = await apiRequest("/cart/sync", {
          method: "POST",
          body: JSON.stringify({ items: syncPayload }),
        });
        writeGuestItems([]);
        setCart(res.data);
      } else {
        const res = await apiRequest("/cart");
        setCart(res.data);
      }
    } catch (error) {
      setCartError(error.message || "Could not load your cart");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (user) {
      loadAuthenticatedCart();
    } else {
      setCartError('');
      setCart(computeGuestSummary(readGuestItems()));
    }
  }, [user, authLoading, loadAuthenticatedCart]);

  async function addItem(product, quantity = 1, variant = null) {
    const productId = product._id || product.id;
    const priceDelta = Number(variant?.priceDelta || 0);
    const unitPrice = Math.max(0, Number(product.activePrice ?? product.price) + priceDelta);

    if (user && productId && /^[a-f0-9]{24}$/i.test(String(productId))) {
      const res = await apiRequest("/cart/items", {
        method: "POST",
        body: JSON.stringify({ productId, quantity, variant }),
      });
      setCart(res.data);
      return res.data;
    }

    const current = readGuestItems();
    const variantKey = variant?.value ? `${variant.name}:${variant.value}` : "default";
    const idx = current.findIndex(
      (i) =>
        (i.product.id === productId || i.product.slug === product.slug) &&
        (i.variant?.value ? `${i.variant.name}:${i.variant.value}` : "default") === variantKey
    );

    if (idx !== -1) {
      const nextQty = Math.min(10,product.stock, current[idx].quantity + quantity);
      current[idx] = { ...current[idx], quantity: nextQty, product: {...current[idx].product, price:unitPrice} };
    } else {
      current.push({
        product: {
          id: productId || product.slug,
          name: product.name,
          slug: product.slug,
          price: unitPrice,
          images: product.images || [],
          categoryLabel: product.categoryLabel || product.category,
          stock: product.stock ?? 20,
        },
        variant,
        quantity,
      });
    }

    writeGuestItems(current);
    const summary = computeGuestSummary(current);
    setCart(summary);
    return summary;
  }

  async function updateQuantity(productId, quantity, variantValue = null) {
    if (user && /^[a-f0-9]{24}$/i.test(String(productId))) {
      const res = await apiRequest(`/cart/items/${productId}`, {
        method: "PATCH",
        body: JSON.stringify({ quantity, variantValue }),
      });
      setCart(res.data);
      return res.data;
    }

    const current = readGuestItems();
    const updated =
      quantity <= 0
        ? current.filter(
            (i) =>
              !(
                i.product.id === productId &&
                (!variantValue || i.variant?.value === variantValue)
              )
          )
        : current.map((i) =>
            i.product.id === productId && (!variantValue || i.variant?.value === variantValue)
              ? { ...i, quantity: Math.min(10,i.product.stock ?? 10, quantity) }
              : i
          );
    writeGuestItems(updated);
    const summary = computeGuestSummary(updated);
    setCart(summary);
    return summary;
  }

  async function removeItem(productId, variantValue = null) {
    if (user && /^[a-f0-9]{24}$/i.test(String(productId))) {
      const qs = variantValue ? `?variantValue=${encodeURIComponent(variantValue)}` : "";
      const res = await apiRequest(`/cart/items/${productId}${qs}`, { method: "DELETE" });
      setCart(res.data);
      return res.data;
    }

    const updated = readGuestItems().filter(
      (i) =>
        !(
          i.product.id === productId &&
          (!variantValue || i.variant?.value === variantValue)
        )
    );
    writeGuestItems(updated);
    const summary = computeGuestSummary(updated);
    setCart(summary);
    return summary;
  }

  async function applyCoupon(code) {
    if (!user) {
      throw new Error("Please sign in to apply coupon codes");
    }
    const res = await apiRequest("/cart/coupon", {
      method: "POST",
      body: JSON.stringify({ code }),
    });
    setCart(res.data);
    return res.data;
  }

  async function removeCoupon() {
    if (!user) return;
    const res = await apiRequest("/cart/coupon", { method: "DELETE" });
    setCart(res.data);
    return res.data;
  }

  async function clearCart() {
    if (user) {
      const res = await apiRequest("/cart", { method: "DELETE" });
      setCart(res.data);
      return;
    }
    writeGuestItems([]);
    setCart(computeGuestSummary([]));
  }

  return (
    <CartContext.Provider
      value={{
        ...(user ? cart : computeGuestSummary(cart.items, rates)),
        loading: loading || authLoading,
        cartError,
        addItem,
        updateQuantity,
        removeItem,
        applyCoupon,
        removeCoupon,
        clearCart,
        refreshCart: loadAuthenticatedCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return ctx;
}
