export function roundHalfUp(value) {
  return Math.floor(value + 0.5);
}

export function toPaise(rupees) {
  const num = Number(rupees);
  if (!Number.isFinite(num) || num < 0) return 0;
  return roundHalfUp(num * 100);
}

export function toRupees(paise) {
  return (Number(paise) || 0) / 100;
}

export function formatINR(paise) {
  const rupees = toRupees(paise);
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: rupees % 1 === 0 ? 0 : 2,
  }).format(rupees);
}

export function computeGstForLine({ lineNetPaise, gstRate = 12, taxInclusive = true }) {
  const rate = Number(gstRate) || 0;
  if (rate <= 0 || lineNetPaise <= 0) return 0;
  if (taxInclusive) {
    return roundHalfUp((lineNetPaise * rate) / (100 + rate));
  }
  return roundHalfUp((lineNetPaise * rate) / 100);
}

export function splitGstByPlaceOfSupply({ totalTaxPaise, shippingStateCode, homeStateCode = "24" }) {
  const tax = Math.max(0, Math.round(totalTaxPaise || 0));
  if (shippingStateCode && homeStateCode && String(shippingStateCode) === String(homeStateCode)) {
    const cgst = Math.floor(tax / 2);
    const sgst = tax - cgst;
    return { cgst, sgst, igst: 0 };
  }
  return { cgst: 0, sgst: 0, igst: tax };
}

export function allocateProRata(amounts, totalDiscount) {
  const subtotal = amounts.reduce((s, a) => s + a, 0);
  if (subtotal <= 0 || totalDiscount <= 0) {
    return amounts.map(() => 0);
  }
  let allocated = 0;
  return amounts.map((amt, idx) => {
    if (idx === amounts.length - 1) {
      return Math.max(0, Math.min(amt, totalDiscount - allocated));
    }
    const share = roundHalfUp((amt * totalDiscount) / subtotal);
    const clamped = Math.min(amt, share);
    allocated += clamped;
    return clamped;
  });
}
