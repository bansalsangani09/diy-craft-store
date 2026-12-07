import AppError from "../utils/AppError.js";

export const FREE_SHIPPING_THRESHOLD = 75;

export const SHIPPING_METHODS = {
  standard: {
    id: "standard",
    label: "Standard Ground",
    estimatedDays: "5–7 business days",
    baseFee: 9,
  },
  express: {
    id: "express",
    label: "Express Studio",
    estimatedDays: "2–3 business days",
    baseFee: 18,
  },
  priority: {
    id: "priority",
    label: "Next-Day Air",
    estimatedDays: "1 business day",
    baseFee: 29,
  },
};

export function calculateShipping(methodId = "standard", subtotalAfterDiscount = 0) {
  const method = SHIPPING_METHODS[methodId];
  if (!method) {
    throw new AppError("Invalid shipping method", 400);
  }

  const qualifiesForFree =
    method.id === "standard" && subtotalAfterDiscount >= FREE_SHIPPING_THRESHOLD;
  const shippingFee = qualifiesForFree ? 0 : method.baseFee;
  const remainingForFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotalAfterDiscount);

  return {
    method: {
      id: method.id,
      label: method.label,
      estimatedDays: method.estimatedDays,
    },
    shippingFee,
    freeShippingThreshold: FREE_SHIPPING_THRESHOLD,
    remainingForFreeShipping,
  };
}
