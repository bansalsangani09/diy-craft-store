import AppError from "../utils/AppError.js";
import Setting from "../models/Setting.js";
import { validateCouponForCart } from "./coupon.service.js";
import { calculateShipping } from "./shipping.service.js";
import { allocateProRata, computeGstForLine, splitGstByPlaceOfSupply } from "../utils/money.js";

// Price modifiers and SKUs are catalog data, never customer input.
export function catalogVariant(product, selection) {
  const options = product.variants || [];
  if (!selection?.value && !options.length) return null;
  const option = options.find(v => v.isActive !== false && v.value === selection?.value && v.name === selection?.name);
  if (!option) throw new AppError("Choose an available option for " + product.name, 409, "INVALID_VARIANT");
  return option;
}

export function resolveActiveUnitPrice(product, variant = null) {
  const now = new Date();
  let base = product.price;
  if (
    product.salePrice !== null &&
    product.salePrice !== undefined &&
    product.salePrice < product.price &&
    (!product.saleStartsAt || product.saleStartsAt <= now) &&
    (!product.saleEndsAt || product.saleEndsAt >= now)
  ) {
    base = product.salePrice;
  }

  const delta = Number(variant?.priceDelta || 0);
  const unitPrice = Math.max(0, base + delta);
  const mrp = Math.max(unitPrice, product.price + delta);
  return { unitPrice, mrp };
}

export async function computeCartAndOrderPricing({
  cartItems = [],
  couponCode = null,
  shippingMethodId = "standard",
  pincode = "",
  state = "",
  stateCode = "",
  gift = { isGift: false, giftWrap: false },
  userId = null,
  guestEmail = "",
  strictCoupon = false,
}) {
  const [taxSetting, checkoutSetting] = await Promise.all([
    Setting.findOne({ group: "tax" }).lean(),
    Setting.findOne({ group: "checkout" }).lean(),
  ]);

  const taxInclusive = taxSetting?.values?.pricesIncludeTax !== false;
  const homeStateCode = taxSetting?.values?.homeStateCode || "24";
  const configuredGiftWrapFee = Number(checkoutSetting?.values?.giftWrapFee ?? 4900);

  const lines = [];
  for (const item of cartItems) {
    const product = item.product;
    if (!product || !product.isActive || product.status !== "published" || product.deletedAt)
      throw new AppError("A kit is no longer available. Remove it from your cart.",409);
    const variant = catalogVariant(product, item.variant);
    const { unitPrice, mrp } = resolveActiveUnitPrice(product, variant);
    if (!Number.isSafeInteger(unitPrice) || unitPrice <= 0 || !Number.isSafeInteger(item.quantity) || item.quantity < 1 || item.quantity > 10)
      throw new AppError("Invalid price or quantity",400);
    const lineSubtotal = unitPrice * item.quantity;
    lines.push({
      lineKey: `${product._id}:${item.variant?.value || "default"}`,
      product,
      variant,
      quantity: item.quantity,
      unitPrice,
      mrp,
      lineSubtotal,
      gstRate: Number(product.gstRate ?? taxSetting?.values?.defaultGstRate ?? 12),
    });
  }

  const itemsSubtotal = lines.reduce((sum, l) => sum + l.lineSubtotal, 0);

  let appliedCoupon = null;
  let discountTotal = 0;
  let eligibleLineIds = new Set();

  if (couponCode && lines.length > 0) {
    try {
      const res = await validateCouponForCart({
        rawCode: couponCode,
        items: lines,
        userId,
        guestEmail,
      });
      appliedCoupon = res.coupon;
      discountTotal = res.discountAmount;
      eligibleLineIds = res.eligibleLineIds;
    } catch (err) {
      if (strictCoupon) throw err;
    }
  }

  const eligibleAmounts = lines.map((l) => (eligibleLineIds.has(l.lineKey) ? l.lineSubtotal : 0));
  const lineDiscounts = allocateProRata(eligibleAmounts, discountTotal);

  let taxTotal = 0;
  const pricedItems = lines.map((l, idx) => {
    const discount = lineDiscounts[idx] || 0;
    const lineNet = Math.max(0, l.lineSubtotal - discount);
    const taxAmount = computeGstForLine({
      lineNetPaise: lineNet,
      gstRate: l.gstRate,
      taxInclusive,
    });
    taxTotal += taxAmount;
    return {
      ...l,
      discount,
      lineNet,
      taxAmount,
    };
  });

  const discountedSubtotal = Math.max(0, itemsSubtotal - discountTotal);
  const isFreeShippingCoupon = appliedCoupon?.discountType === "free_shipping";

  const shipping =
    lines.length > 0
      ? await calculateShipping({
          methodId: shippingMethodId,
          discountedSubtotal,
          pincode,
          state,
          isFreeShippingCoupon,
        })
      : {
          method: { id: "standard", label: "Standard Shipping", estimatedDays: "4–7 business days" },
          shippingFee: 0,
          freeShippingThreshold: 149900,
          remainingForFreeShipping: 149900,
        };

  const giftWrapFee = lines.length > 0 && gift?.isGift && gift?.giftWrap ? configuredGiftWrapFee : 0;
  const taxBreakup = splitGstByPlaceOfSupply({
    totalTaxPaise: taxTotal,
    shippingStateCode: stateCode,
    homeStateCode,
  });

  const grandTotal = taxInclusive
    ? discountedSubtotal + shipping.shippingFee + giftWrapFee
    : discountedSubtotal + shipping.shippingFee + giftWrapFee + taxTotal;

  return {
    pricedItems,
    appliedCoupon,
    shipping,
    pricing: {
      itemsSubtotal,
      discountTotal,
      shippingFee: shipping.shippingFee,
      giftWrapFee,
      taxTotal,
      taxBreakup,
      grandTotal,
      taxInclusive,
    },
  };
}
