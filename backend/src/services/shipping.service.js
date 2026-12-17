import Setting from "../models/Setting.js";
import AppError from "../utils/AppError.js";

const DEFAULT_METHODS = [
  {
    id: "standard",
    name: "Standard Shipping",
    description: "Tracked pan-India surface & air parcel",
    minDays: 4,
    maxDays: 7,
    baseFee: 7900,
    isActive: true,
  },
  {
    id: "express",
    name: "Express Priority",
    description: "Faster air dispatch to major metros",
    minDays: 2,
    maxDays: 3,
    baseFee: 14900,
    isActive: true,
  },
];

const DEFAULT_ZONES = [
  {
    id: "west-zone",
    name: "West & Metro Express",
    states: ["Gujarat", "Maharashtra", "Delhi", "Karnataka", "Tamil Nadu", "Telangana"],
    pincodePrefixes: ["11", "38", "39", "40", "41", "50", "56", "60"],
    baseFee: 7000,
    freeShippingThreshold: 149900,
    minDays: 3,
    maxDays: 5,
    isServiceable: true,
  },
  {
    id: "rest-of-india",
    name: "Rest of India",
    states: [],
    pincodePrefixes: [],
    baseFee: 9900,
    freeShippingThreshold: 149900,
    minDays: 5,
    maxDays: 8,
    isServiceable: true,
  },
];

const PINCODE_PREFIX_HINTS = {
  "11": { city: "New Delhi", state: "Delhi", stateCode: "07" },
  "38": { city: "Ahmedabad", state: "Gujarat", stateCode: "24" },
  "39": { city: "Vadodara", state: "Gujarat", stateCode: "24" },
  "40": { city: "Mumbai", state: "Maharashtra", stateCode: "27" },
  "41": { city: "Pune", state: "Maharashtra", stateCode: "27" },
  "50": { city: "Hyderabad", state: "Telangana", stateCode: "36" },
  "56": { city: "Bengaluru", state: "Karnataka", stateCode: "29" },
  "60": { city: "Chennai", state: "Tamil Nadu", stateCode: "33" },
  "70": { city: "Kolkata", state: "West Bengal", stateCode: "19" },
};

export async function getShippingConfig() {
  const [methodsSetting, zonesSetting, shippingSetting] = await Promise.all([
    Setting.findOne({ group: "shippingMethods" }).lean(),
    Setting.findOne({ group: "shippingZones" }).lean(),
    Setting.findOne({ group: "shipping" }).lean(),
  ]);

  return {
    methods: methodsSetting?.values?.methods || DEFAULT_METHODS,
    zones: zonesSetting?.values?.zones || DEFAULT_ZONES,
    couriers: zonesSetting?.values?.couriers || [
      { name: "Delhivery", trackingUrlTemplate: "https://www.delhivery.com/track/package/{awb}" },
      { name: "Bluedart", trackingUrlTemplate: "https://www.bluedart.com/tracking/{awb}" },
    ],
    flatFee: shippingSetting?.values?.flatFee ?? 9900,
    globalThreshold: shippingSetting?.values?.freeShippingThreshold ?? 149900,
  };
}

function matchZone(zones, pincode, state) {
  const pinStr = String(pincode || "").trim();
  const prefix = pinStr.slice(0, 2);

  for (const z of zones) {
    if (z.pincodePrefixes?.includes(prefix)) return z;
    if (state && z.states?.some((s) => s.toLowerCase() === String(state).toLowerCase())) return z;
  }
  return zones[zones.length - 1] || DEFAULT_ZONES[1];
}

export async function checkPincodeServiceability(pincode) {
  const pin = String(pincode || "").trim();
  if (!/^[1-9]\d{5}$/.test(pin)) {
    throw new AppError("Enter a valid 6-digit Indian pincode.", 400, "VALIDATION_ERROR");
  }

  const config = await getShippingConfig();
  const zone = matchZone(config.zones, pin, "");
  if (!zone.isServiceable) {
    return {
      serviceable: false,
      pincode: pin,
      message: "We do not deliver to this pincode yet.",
    };
  }

  const hint = PINCODE_PREFIX_HINTS[pin.slice(0, 2)] || null;
  const activeMethods = config.methods.filter((m) => m.isActive !== false);

  return {
    serviceable: true,
    pincode: pin,
    zoneName: zone.name,
    city: hint?.city || "",
    state: hint?.state || "",
    stateCode: hint?.stateCode || "",
    baseFee: config.flatFee,
    freeShippingThreshold: config.globalThreshold,
    minDays: zone.minDays,
    maxDays: zone.maxDays,
    methods: activeMethods,
  };
}

export async function calculateShipping({
  methodId = "standard",
  discountedSubtotal = 0,
  pincode = "",
  state = "",
  isFreeShippingCoupon = false,
}) {
  const config = await getShippingConfig();
  const method =
    config.methods.find((m) => m.id === methodId && m.isActive !== false) ||
    config.methods[0] ||
    DEFAULT_METHODS[0];

  const zone = matchZone(config.zones, pincode, state);
  if (pincode && !zone.isServiceable) {
    throw new AppError("We do not deliver to this pincode yet.", 422, "PINCODE_NOT_SERVICEABLE");
  }

  const threshold = config.globalThreshold ?? 149900;
  const baseFee = method.id === "standard" ? config.flatFee : method.baseFee;
  const qualifiesForFree =
    isFreeShippingCoupon || (method.id === "standard" && discountedSubtotal >= threshold);

  const shippingFee = qualifiesForFree ? 0 : baseFee;

  return {
    method: {
      id: method.id,
      label: method.name,
      estimatedDays: `${method.minDays}–${method.maxDays} business days`,
      minDays: method.minDays,
      maxDays: method.maxDays,
    },
    shippingFee,
    freeShippingThreshold: threshold,
    remainingForFreeShipping: Math.max(0, threshold - discountedSubtotal),
  };
}
