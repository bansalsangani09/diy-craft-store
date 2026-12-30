export function formatINR(paise, { decimals = false } = {}) {
  const value = Number(paise || 0) / 100;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: decimals ? 2 : Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function getDiscountPercent(activePrice, compareAtPrice) {
  const active = Number(activePrice || 0);
  const mrp = Number(compareAtPrice || 0);
  if (!mrp || mrp <= active) return 0;
  return Math.round(((mrp - active) / mrp) * 100);
}

export function getAvailableStock(kit, variant = null) {
  const baseStock = Math.max(0, Number(kit?.stock ?? 0) - Number(kit?.reserved ?? 0));
  if (variant) {
    const varStock = Math.max(0, Number(variant.stock ?? 0) - Number(variant.reserved ?? 0));
    return Math.min(baseStock, varStock);
  }
  if (Array.isArray(kit?.variants) && kit.variants.length > 0) {
    const activeVars = kit.variants.filter((v) => v.isActive !== false);
    if (!activeVars.length) return 0;
    const totalVar = activeVars.reduce(
      (sum, v) => sum + Math.max(0, Number(v.stock ?? 0) - Number(v.reserved ?? 0)),
      0
    );
    return Math.min(baseStock, totalVar);
  }
  return baseStock;
}
