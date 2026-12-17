import dns from "dns";
dns.setServers(["8.8.8.8", "8.8.4.4"]);

import assert from "node:assert/strict";
import crypto from "node:crypto";
import http from "node:http";
import bcrypt from "bcryptjs";
// Never load developer credentials or run destructive fixtures against a shared DB.
process.env.MONGODB_URI = "mongodb://127.0.0.1:27017/craft_test_" + crypto.randomBytes(10).toString("hex");
process.env.NODE_ENV = "test";
process.env.JWT_SECRET = crypto.randomBytes(32).toString("hex");
process.env.JWT_REFRESH_SECRET = crypto.randomBytes(32).toString("hex");
process.env.EMAIL_HOST = "";

// Configure deterministic Razorpay test secrets for HMAC verification tests in-process only
process.env.RAZORPAY_KEY_ID = "";
process.env.RAZORPAY_KEY_SECRET = process.env.RAZORPAY_KEY_SECRET || "rzp_test_integration_secret_123456";
process.env.RAZORPAY_WEBHOOK_SECRET = process.env.RAZORPAY_WEBHOOK_SECRET || "rzp_test_webhook_secret_123456";
process.env.LOGIN_RATE_LIMIT_MAX = "100";

const { default: connectDB } = await import("../src/config/db.js");
const { default: app } = await import("../src/app.js");
const { default: mongoose } = await import("mongoose");
const { default: User } = await import("../src/models/User.js");
const { default: Category } = await import("../src/models/Category.js");
const { default: Product } = await import("../src/models/Product.js");
const { default: Order } = await import("../src/models/Order.js");
const { default: Cart } = await import("../src/models/Cart.js");
const { default: Payment } = await import("../src/models/Payment.js");
const { default: Shipment } = await import("../src/models/Shipment.js");
const { default: Review } = await import("../src/models/Review.js");
const { default: StockMovement } = await import("../src/models/StockMovement.js");
const { default: WebhookEvent } = await import("../src/models/WebhookEvent.js");
const { default: CouponRedemption } = await import("../src/models/CouponRedemption.js");
const { default: Notification } = await import("../src/models/Notification.js");
const { default: AuditLog } = await import("../src/models/AuditLog.js");
const { default: Role } = await import("../src/models/Role.js");
const { releaseExpiredReservations } = await import("../src/services/order.service.js");

const RUN_TAG = `it_${Date.now()}_${crypto.randomBytes(3).toString("hex")}`;
const cleanup = {
  userIds: [],
  categoryIds: [],
  productIds: [],
  orderIds: [],
};

let server;
let baseUrl;
let passed = 0;

async function req(path, { method = "GET", body, token, cookie, headers = {} } = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(cookie ? { Cookie: cookie } : {}),
      ...headers,
    },
    body: body !== undefined ? (typeof body === "string" ? body : JSON.stringify(body)) : undefined,
  });
  const text = await res.text();
  let json = {};
  try {
    json = JSON.parse(text);
  } catch {
    json = { raw: text };
  }
  return { status: res.status, headers: res.headers, json };
}

function testStep(name) {
  console.log(`  [PASS] ${name}`);
  passed += 1;
}

try {
  await connectDB();
  const testDb = mongoose.connection;
  assert.equal(testDb.host, "127.0.0.1");
  assert.match(testDb.name, /^craft_test_[a-f0-9]{20}$/);
  cleanup.database = testDb.name;
  const { runSeed } = await import("../src/utils/seed.js");
  await runSeed();
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}`;
  console.log(`Running backend integration suite (${RUN_TAG}) on ${baseUrl}`);

  // 1. Health & CORS
  const h1 = await req("/api/health");
  assert.equal(h1.status, 200);
  const anonymous = await req("/api/v1/auth/session");
  assert.equal(anonymous.status, 200);
  assert.equal(anonymous.json.data.user, null);
  const candle = (await req("/api/v1/products/amber-apothecary-soy-candle-kit")).json.data;
  assert.equal(candle.activePrice, 109900);
  assert.equal(candle.activePrice + candle.variants[1].priceDelta, 119900);
  const h2 = await req("/api/v1/healthz", { headers: { Origin: "http://localhost:3000" } });
  assert.equal(h2.status, 200);
  assert.equal(h2.headers.get("access-control-allow-origin"), "http://localhost:3000");
  for(const prefix of ["/api","/api/v1"]){
    const probe=await req(prefix+"/payments/razorpay/webhook",{method:"POST",body:{}});
    assert.equal(probe.status,400);
  }
  testStep("Health endpoints (/api/health, /api/v1/healthz) and CORS localhost:3000");

  // 2. Customer registration, duplicate guard & account lockout
  const custEmail = `${RUN_TAG}_cust@example.com`;
  const custPass = "CraftTest@2026";
  const reg = await req("/api/v1/auth/register", {
    method: "POST",
    body: { name: "Test Crafter", email: custEmail, password: custPass },
  });
  assert.equal(reg.status, 201);
  assert.ok(reg.json.data.accessToken);
  cleanup.userIds.push(reg.json.data.user.id || reg.json.data.user._id);
  const custToken = reg.json.data.accessToken;

  assert.equal(reg.json.data.verificationPreviewToken, undefined);
  const immediate=await req("/api/v1/auth/login",{method:"POST",body:{email:custEmail,password:custPass}});
  assert.equal(immediate.status,200);
  assert.equal(immediate.json.data.user.role,"customer");
  assert.equal((await req("/api/v1/auth/verify-email")).status,404);
  const sessionCookie=immediate.headers.getSetCookie().find(c=>c.startsWith("refreshToken=")).split(";")[0];
  assert.equal((await req("/api/v1/auth/logout",{method:"POST",cookie:sessionCookie})).status,200);
  assert.equal((await req("/api/v1/auth/me",{token:immediate.json.data.accessToken})).status,401);
  assert.equal((await req("/api/v1/auth/me",{token:custToken})).status,200);
  testStep("Immediate login, logout revocation and independent sessions");
  const changedPass=custPass+"Updated";
  assert.equal((await req("/api/v1/auth/me/change-password",{token:immediate.json.data.accessToken,method:"POST",body:{currentPassword:custPass,newPassword:changedPass}})).status,401);
  assert.equal((await req("/api/v1/products?includeInactive=true",{token:custToken})).status,403);
  assert.equal((await req("/api/v1/categories?includeInactive=true",{token:custToken})).status,403);
  // Lockout test on separate customer
  const lockEmail = `${RUN_TAG}_lock@example.com`;
  const lockReg = await req("/api/v1/auth/register", {
    method: "POST",
    body: { name: "Lock Tester", email: lockEmail, password: custPass },
  });
  assert.equal(lockReg.status, 201);
  cleanup.userIds.push(lockReg.json.data.user.id || lockReg.json.data.user._id);
  for (let i = 0; i < 6; i += 1) {
    const bad = await req("/api/v1/auth/login", {
      method: "POST",
      body: { email: lockEmail, password: "WrongPassword1!" },
    });
    assert.equal(bad.status, i < 5 ? 401 : 423);
  }
  testStep("Customer registration & 5-attempt account lockout (423 ACCOUNT_LOCKED)");

  // 3. Create temp Super Admin & Support Agent, verify admin login + RBAC + token refresh
  const adminPass = "AdminPass@2026!";
  const hash = await bcrypt.hash(adminPass, 10);
  const supportRole = await Role.findOne({ key: "support_executive" });
  assert.ok(supportRole, "support_executive role must be seeded");
  const superAdmin = await User.create({
    name: "Temp Super Admin",
    email: `${RUN_TAG}_super@example.com`,
    password: hash,
    role: "super_admin",
    isVerified: true,
    isActive: true,
  });
  const supportAgent = await User.create({
    name: "Temp Support",
    email: `${RUN_TAG}_support@example.com`,
    password: hash,
    role: "admin",
    roleId: supportRole._id,
    isVerified: true,
    isActive: true,
  });
  cleanup.userIds.push(superAdmin._id, supportAgent._id);

  // Customer denied on admin login
  const custAdminAttempt = await req("/api/v1/auth/admin/login", {
    method: "POST",
    body: { email: custEmail, password: custPass },
  });
  assert.equal(custAdminAttempt.status, 403);

  const superLogin = await req("/api/v1/auth/admin/login", {
    method: "POST",
    body: { email: superAdmin.email, password: adminPass },
  });
  assert.equal(superLogin.status, 200);
  const superToken = superLogin.json.data.accessToken;
  const setCookies = superLogin.headers.getSetCookie?.() || [superLogin.headers.get("set-cookie") || ""];
  const refreshCookie = setCookies.find((cookie) => cookie.startsWith("refreshToken="))?.split(";")[0] || "";
  assert.ok(refreshCookie.includes("refreshToken="));

  const refreshed = await req("/api/v1/auth/refresh", { method: "POST", cookie: refreshCookie });
  assert.equal(refreshed.status, 200);
  assert.ok(refreshed.json.data.accessToken);

  const supLogin = await req("/api/v1/auth/admin/login", {
    method: "POST",
    body: { email: supportAgent.email, password: adminPass },
  });
  assert.equal(supLogin.status, 200);
  const supToken = supLogin.json.data.accessToken;

  // Support agent cannot update settings (403)
  const deniedSettings = await req("/api/v1/admin/settings/payment", {
    method: "PATCH",
    token: supToken,
    body: { gatewayEnabled: true },
  });
  assert.equal(deniedSettings.status, 403);
  testStep("Admin portal login, refresh rotation & server-side RBAC enforcement");

  // 4. Settings masking check
  const getPaySettings = await req("/api/v1/admin/settings/payment", { token: superToken });
  assert.equal(getPaySettings.status, 200);
  assert.equal(getPaySettings.json.data.values.keySecretMasked, "****");
  testStep("Admin payment settings masking (secrets never leaked)");

  const changeRates = body => req("/api/v1/admin/settings/shipping",{method:"PATCH",token:superToken,body});
  assert.equal((await changeRates({flatFee:-1})).status,400);
  assert.equal((await changeRates({flatFee:5100,freeShippingThreshold:80000})).status,200);
  const {calculateShipping}=await import("../src/services/shipping.service.js");
  for(const pincode of ["110001","700001"]){
    assert.equal((await calculateShipping({pincode,discountedSubtotal:79999})).shippingFee,5100);
    assert.equal((await calculateShipping({pincode,discountedSubtotal:80000})).shippingFee,0);
  }
  await changeRates({flatFee:9900,freeShippingThreshold:149900});
  testStep("Admin flat rate and free shipping boundary across zones");
  // 5. Category & Product CRUD, CATEGORY_IN_USE guard & publish checklist
  const catRes = await req("/api/v1/categories", {
    method: "POST",
    token: superToken,
    body: {
      name: `IT Category ${RUN_TAG}`,
      slug: `it-cat-${RUN_TAG}`,
      shortName: `IT-${RUN_TAG.slice(-8)}`,
      description: "Integration test category",
      status: "active",
    },
  });
  assert.equal(catRes.status, 201);
  const catId = catRes.json.data._id;
  cleanup.categoryIds.push(catId);

  const prodRes = await req("/api/v1/products", {
    method: "POST",
    token: superToken,
    body: {
      name: `IT Pottery Kit ${RUN_TAG}`,
      slug: `it-pottery-${RUN_TAG}`,
      sku: `SKU-${RUN_TAG}`,
      category: `it-cat-${RUN_TAG}`,
      price: 199900, // ₹1,999
      compareAtPrice: 249900,
      description: "Complete wheel-free adult clay kit with tools.",
      skillLevel: "beginner",
      estimatedTime: "2-3 hours",
      gstRate: 12,
      hsnCode: "950300",
      images: ["https://placehold.co/600x600"],
      stock: 5,
      lowStockThreshold: 2,
      whatsInside: [{ name: "Air-dry clay" }, { name: "Wooden tools" }],
      status: "draft",
    },
  });
  assert.equal(prodRes.status, 201);
  const prodId = prodRes.json.data._id;
  const {catalogVariant}=await import("../src/services/pricing.service.js");
  const option={name:"Size",value:"Large",priceDelta:4500,isActive:true};
  assert.equal(catalogVariant({variants:[option]},{...option,priceDelta:-999999}).priceDelta,4500);
  assert.throws(()=>catalogVariant({variants:[]},option));
  const prodSlug = prodRes.json.data.slug;
  cleanup.productIds.push(prodId);

  // Category in use guard
  const delCatBlocked = await req(`/api/v1/categories/${catId}`, {
    method: "DELETE",
    token: superToken,
  });
  assert.equal(delCatBlocked.status, 409);
  assert.equal(delCatBlocked.json.error.code, "CATEGORY_IN_USE");
  assert.equal(delCatBlocked.json.error.details.count, 1);
  const unused = await Category.create({name:"Unused", shortName:"Unused", slug:"unused-test"});
  assert.equal((await req(`/api/v1/categories/${unused.id}`, {method:"DELETE", token:superToken})).status, 200);
  assert.ok((await Category.findById(unused.id)).deletedAt);

  // Publish product
  const pubRes = await req(`/api/v1/admin/products/${prodId}/publish`, {
    method: "POST",
    token: superToken,
  });
  assert.equal(pubRes.status, 200);
  assert.equal(pubRes.json.data.status, "published");
  assert.equal((await req("/api/v1/products/"+prodRes.json.data.slug)).json.data._id,prodId);
  const adminApi=(path,method="GET",body)=>req("/api/v1/admin/"+path,{method,body,token:superToken});
  const promo=await adminApi("coupons","POST",{code:"FIXED"+Date.now(),discountType:"fixed",discountValue:500,usageLimit:2,expiresAt:new Date(Date.now()+3600000)});
  assert.ok([200,201].includes(promo.status),JSON.stringify(promo.json.error));
  const promoPath="coupons/"+promo.json.data._id;
  assert.equal((await adminApi(promoPath,"PATCH",{discountValue:800})).json.data.discountValue,800);
  assert.equal((await adminApi(promoPath+"/toggle","POST",{isActive:false})).json.data.isActive,false);
  const blockPath="customers/"+lockReg.json.data.user.id+"/block";
  assert.equal((await adminApi(blockPath,"PATCH",{isActive:false})).status,200);
  assert.equal((await req("/api/v1/auth/me",{token:lockReg.json.data.accessToken})).status,401);
  assert.equal((await adminApi(blockPath,"PATCH",{isActive:true})).status,200);
  assert.equal((await adminApi("customers/"+superAdmin.id+"/block","PATCH",{isActive:false})).status,404);
  const banner=await adminApi("content/banners","POST",{title:"MVP Test",heading:"Test",imageDesktop:{url:"/images/hero-studio.jpg"},isActive:true,sortOrder:0});
  assert.ok([200,201].includes(banner.status));
  assert.ok((await req("/api/v1/cms/home")).json.data.banners.some(b=>b._id===banner.json.data._id));
  testStep("Public product visibility, coupon edits, customer block/unblock and homepage banner");

  // Stock adjustment
  const adjRes = await req(`/api/v1/admin/inventory/${prodId}`, {
    method: "PATCH",
    token: superToken,
    body: { mode: "delta", quantity: -2, reason: "damage", note: "IT damaged unit" },
  });
  assert.equal(adjRes.status, 200);
  assert.equal(adjRes.json.data.product.stock, 3);
  testStep("Category in-use guard, Product creation/publish & Inventory adjustment");

  // 6. Cart, Coupon, Gift options, Checkout Quote & Atomic Order Creation
  const addCart = await req("/api/v1/cart/items", {
    method: "POST",
    token: custToken,
    body: { productId: prodId, quantity: 2 },
  });
  assert.equal(addCart.status, 201);
  assert.equal(addCart.json.data.subtotal, 399800);

  const giftRes = await req("/api/v1/cart/gift-options", {
    method: "PUT",
    token: custToken,
    body: { isGift: true, giftWrap: true, message: "Happy Birthday!", hidePrices: true },
  });
  assert.equal(giftRes.status, 200);
  assert.equal(giftRes.json.data.gift.giftWrap, true);

  const couponRes = await req("/api/v1/cart/coupon", {
    method: "POST",
    token: custToken,
    body: { code: "WELCOME10" },
  });
  assert.equal(couponRes.status, 200);
  assert.ok(couponRes.json.data.discountAmount > 0);

  const addr = {
    fullName: "Test Crafter",
    phone: "9876543210",
    streetLine1: "42 Craft Lane",
    city: "Bengaluru",
    state: "Karnataka",
    stateCode: "KA",
    postalCode: "560001",
    country: "India",
  };

  const quoteRes = await req("/api/v1/checkout/quote", {
    method: "POST",
    token: custToken,
    body: { shippingAddress: addr, shippingMethod: "standard" },
  });
  assert.equal(quoteRes.status, 200);
  assert.ok(quoteRes.json.data.pricing.grandTotal > 0);
  assert.ok(quoteRes.json.data.pricing.taxTotal > 0);

  const mine = (path,method="GET",body) => req("/api/v1/"+path,{method,body,token:custToken});
  assert.equal((await mine("auth/me","PATCH",{name:"Local Customer",phone:addr.phone})).status,200);
  assert.equal((await mine("auth/me")).json.data.user.name,"Local Customer");
  const home = await mine("addresses","POST",addr);
  assert.equal(home.status,201);
  assert.equal(home.json.data.isDefault,true);
  const work = await mine("addresses","POST",{...addr,label:"Work"});
  assert.equal(work.status,201);
  const workPath = "addresses/"+work.json.data._id;
  assert.equal((await mine(workPath,"PUT",{isDefault:true,user:superAdmin.id})).json.data.user,home.json.data.user);
  assert.equal((await mine("addresses")).json.data.filter(a=>a.isDefault).length,1);
  assert.equal((await mine(workPath,"DELETE")).status,200);
  assert.equal((await mine("addresses")).json.data[0].isDefault,true);
  assert.equal((await mine("wishlist/"+prodId,"POST")).status,201);
  assert.equal((await mine("wishlist/"+prodId,"POST")).json.data.length,1);
  assert.equal((await mine("wishlist")).json.data[0]._id,prodId);
  assert.equal((await mine("wishlist/"+prodId,"DELETE")).status,200);
  assert.equal((await mine("wishlist")).json.data.length,0);
  assert.equal((await mine("products/"+prodId+"/reviews","POST",{rating:5,comment:"Not delivered yet"})).status,403);
  assert.equal((await mine("auth/me/notifications")).status,200);
  testStep("Customer profile, address ownership/default reassignment, wishlist and review eligibility");

  const orderRes = await req("/api/v1/checkout/orders", {
    method: "POST",
    token: custToken,
    body: {
      contact: { email: custEmail, phone: "9876543210" },
      shippingAddress: addr,
      sameAsShipping: true,
      shippingMethod: "standard",
      idempotencyKey: `idem_${RUN_TAG}_1`,
    },
  });
  assert.equal(orderRes.status, 201);
  const { order, payment: gateway } = orderRes.json.data;
  cleanup.orderIds.push(order._id);
  assert.equal(order.status, "pending_payment");
  assert.ok(gateway.razorpayOrderId);

  // Confirm atomic stock reservation: 3 onHand, 2 reserved -> 1 available
  const prodAfterOrder = await Product.findById(prodId);
  assert.equal(prodAfterOrder.reserved, 2);
  assert.equal(prodAfterOrder.stock, 3);
  assert.equal((await req("/api/v1/admin/orders/"+order._id+"/status",{token:superToken,method:"PATCH",body:{status:"shipped"}})).status,409);
  assert.equal((await req("/api/v1/admin/inventory/"+prodId,{token:superToken,method:"PATCH",body:{newStock:0,reason:"damage"}})).status,409);
  assert.equal((await req("/api/v1/admin/reports/sales?format=csv",{token:supToken})).status,403);
  assert.equal(quoteRes.json.data.pricing.grandTotal,order.pricing.grandTotal);
  assert.equal(gateway.amount,order.pricing.grandTotal);
  const badSignature=await mine("payments/verify","POST",{razorpay_order_id:gateway.razorpayOrderId,razorpay_payment_id:"bad",razorpay_signature:"invalid"});
  assert.equal(badSignature.status,400);
  const failureBody=JSON.stringify({event:"payment.failed",payload:{payment:{entity:{
    id:"pay_failed_"+RUN_TAG,order_id:gateway.razorpayOrderId,amount:gateway.amount,currency:"INR",error_code:"BAD_REQUEST_ERROR"
  }}}});
  const failureWebhook=signature=>req("/api/v1/payments/razorpay/webhook",{
    method:"POST",body:failureBody,headers:{"x-razorpay-signature":signature,"x-razorpay-event-id":"failed_"+RUN_TAG}
  });
  assert.equal((await failureWebhook("invalid")).status,400);
  const signedFailure=crypto.createHmac("sha256",process.env.RAZORPAY_WEBHOOK_SECRET).update(failureBody).digest("hex");
  assert.equal((await failureWebhook(signedFailure)).status,200);
  assert.equal((await failureWebhook(signedFailure)).json.duplicate,true);
  assert.equal((await Order.findById(order._id)).paymentStatus,"failed");
  assert.equal((await Product.findById(prodId)).reserved,2);
  testStep("Invalid webhook rejected, failed payment replay retains reservation for retry");
  assert.equal((await Order.findById(order._id)).status,"pending_payment");

  // Concurrent checkout race on remaining 1 available unit
  const c2Email = `${RUN_TAG}_c2@example.com`;
  const c2 = await req("/api/v1/auth/register", {
    method: "POST",
    body: { name: "Racer Two", email: c2Email, password: custPass },
  });
  cleanup.userIds.push(c2.json.data.user.id || c2.json.data.user._id);
  const c2Token = c2.json.data.accessToken;
  assert.equal((await req("/api/v1/orders/"+order.orderNumber,{token:c2Token})).status,404);
  await req("/api/v1/cart/items", { method: "POST", token: custToken, body: { productId: prodId, quantity: 1 } });
  await req("/api/v1/cart/items", { method: "POST", token: c2Token, body: { productId: prodId, quantity: 1 } });

  const [r1, r2] = await Promise.all([
    req("/api/v1/checkout/orders", {
      method: "POST",
      token: custToken,
      body: { contact: { email: custEmail, phone: "9876543210" }, shippingAddress: addr, sameAsShipping: true },
    }),
    req("/api/v1/checkout/orders", {
      method: "POST",
      token: c2Token,
      body: { contact: { email: c2Email, phone: "9876543211" }, shippingAddress: addr, sameAsShipping: true },
    }),
  ]);
  const statuses = [r1.status, r2.status].sort((a, b) => a - b);
  assert.equal(statuses[0], 201);
  assert.ok(statuses[1] >= 400, "Concurrent oversell must be rejected");
  const wonOrder = r1.status === 201 ? r1.json.data.order : r2.json.data.order;
  cleanup.orderIds.push(wonOrder._id);
  testStep("Cart, gift options, coupon, quote, atomic reservation & concurrent oversell lock");

  // 7. Razorpay Payment Verification, Webhook Idempotency & Stock Deduction
  const payId = `pay_${RUN_TAG}_ok`;
  const hmacSig = crypto
    .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
    .update(`${gateway.razorpayOrderId}|${payId}`)
    .digest("hex");

  const verRes = await req("/api/v1/payments/verify", {
    method: "POST",
    token: custToken,
    body: {
      orderNumber: order.orderNumber,
      razorpay_order_id: gateway.razorpayOrderId,
      razorpay_payment_id: payId,
      razorpay_signature: hmacSig,
    },
  });
  assert.equal(verRes.status, 200);
  assert.equal(verRes.json.data.status, "confirmed");
  assert.equal(verRes.json.data.paymentStatus, "paid");
  assert.ok(await Payment.exists({razorpayPaymentId: payId, status: "captured"}));
  assert.ok(verRes.json.data.invoice?.number?.startsWith("INV/"));

  // Check webhook duplicate idempotency
  const webhookPayload = JSON.stringify({
    event: "payment.captured",
    payload: {
      payment: {
        entity: {
          id: payId,
          order_id: gateway.razorpayOrderId,
          amount: gateway.amount,
          status: "captured", currency:"INR",
          method: "upi",
        },
      },
    },
  });
  const whSig = crypto
    .createHmac("sha256", process.env.RAZORPAY_WEBHOOK_SECRET)
    .update(webhookPayload)
    .digest("hex");

  const wh1 = await req("/api/v1/payments/razorpay/webhook", {
    method: "POST",
    body: webhookPayload,
    headers: { "x-razorpay-signature": whSig, "x-razorpay-event-id": `evt_${RUN_TAG}_1` },
  });
  assert.equal(wh1.status, 200);
  const wh2 = await req("/api/v1/payments/razorpay/webhook", {
    method: "POST",
    body: webhookPayload,
    headers: { "x-razorpay-signature": whSig, "x-razorpay-event-id": `evt_${RUN_TAG}_1` },
  });
  assert.equal(wh2.status, 200);
  assert.equal(wh2.json.duplicate, true);
  const stockBeforeReplay=(await Product.findById(prodId)).stock;
  const replay=await mine("payments/verify","POST",{razorpay_order_id:gateway.razorpayOrderId,razorpay_payment_id:payId,razorpay_signature:hmacSig});
  assert.equal(replay.status,200);
  const {compareSettlementRows}=await import("../src/services/payment.service.js");
  const entry={type:"payment",entity_id:payId,amount:gateway.amount};
  assert.deepEqual(compareSettlementRows([entry,entry,{...entry,entity_id:"missing"}],
    [{razorpayPaymentId:payId,amount:gateway.amount+1,status:"captured"}],[]).map(x=>x.type),
    ["SETTLEMENT_AMOUNT_MISMATCH","DUPLICATE_SETTLEMENT","MISSING_LOCAL_RECORD"]);
  const forged=await mine("payments/verify","POST",{razorpay_order_id:gateway.razorpayOrderId,razorpay_payment_id:payId,razorpay_signature:"invalid"});
  assert.equal(forged.status,400);
  assert.equal((await req("/api/auth/logout",{method:"POST",headers:{Origin:"https://invalid.example"}})).status,403);
  assert.equal(replay.json.data.invoice.number,verRes.json.data.invoice.number);
  assert.equal((await Product.findById(prodId)).stock,stockBeforeReplay);
  assert.equal(await Payment.countDocuments({razorpayPaymentId:payId}),1);
  const invoicePath="/api/v1/orders/"+order.orderNumber+"/invoice";
  process.env.INVOICE_TAX_DATA_VERIFIED="false";
  assert.equal((await req(invoicePath,{token:custToken})).status,200);
  assert.equal((await req(invoicePath,{token:c2Token})).status,404);
  Object.assign(process.env,{INVOICE_SELLER_NAME:"TEST ONLY",INVOICE_SELLER_ADDRESS:"Test fixture",INVOICE_GSTIN:"TESTONLY0000000",INVOICE_TAX_DATA_VERIFIED:"true"});
  for(const token of [custToken,superToken]){
    const response=await fetch(baseUrl+invoicePath,{headers:{Authorization:"Bearer "+token}});
    assert.equal(response.status,200);
    assert.match(response.headers.get("content-type"),/application\/pdf/);
    assert.equal(Buffer.from(await response.arrayBuffer()).subarray(0,5).toString(),"%PDF-");
  }
  testStep("Capture replay, invoice privacy, demo receipt without tax credentials and PDF downloads");
  testStep("Razorpay HMAC signature verify, GST invoice allocation & webhook replay idempotency");

  // 8. Shipment, Tracking, Order Status Transitions, Verified Review & Reconciliation
  const shipRes = await req(`/api/v1/admin/orders/${order._id}/shipments`, {
    method: "POST",
    token: superToken,
    body: {
      courierName: "Blue Dart",
      trackingNumber: `BD${Date.now()}`,
      trackingUrl: "https://bluedart.example.com/track",
    },
  });
  assert.equal(shipRes.status, 201);
  assert.equal((await Order.findById(order._id)).status,"shipped");

  const trackRes = await req(`/api/v1/orders/${order.orderNumber}/tracking`, { token: custToken });
  assert.equal(trackRes.status, 200);
  assert.equal(trackRes.json.data.shipment.trackingNumber, shipRes.json.data.shipment.trackingNumber);
  assert.equal(await Shipment.countDocuments({orderId:order._id}), 1);
  assert.ok(trackRes.json.data.shipment.trackingNumber);

  const delivRes = await req(`/api/v1/admin/orders/${order._id}/status`, {
    method: "PATCH",
    token: superToken,
    body: { status: "delivered" },
  });
  assert.equal(delivRes.status, 200);
  assert.equal(delivRes.json.data.status, "delivered");

  // Verified customer review & admin moderation
  const revRes = await req(`/api/v1/products/${prodId}/reviews`, {
    method: "POST",
    token: custToken,
    body: { rating: 5, title: "Loved this pottery kit!", comment: "Clay texture and tools were super beginner friendly." },
  });
  assert.equal(revRes.status, 201);
  const review = revRes.json.data.review;
  assert.equal(review.isVerifiedPurchase, true);
  assert.equal(review.status, "pending");

  const modRes = await req(`/api/v1/admin/reviews/${review._id}/status`, {
    method: "PATCH",
    token: superToken,
    body: { status: "approved" },
  });
  assert.equal(modRes.status, 200);
  const rated = await Product.findById(prodId);
  assert.equal(rated.rating, 5);
  assert.equal(rated.reviewCount, 1);
  assert.equal((await req("/api/v1/admin/reviews/"+review._id+"/status",{token:superToken,method:"PATCH",body:{status:"rejected",rejectionReason:"Review test"}})).status,200);
  assert.equal((await Product.findById(prodId)).reviewCount,0);
  assert.equal((await mine("auth/me/notifications")).json.data.some(n=>n.template==="order_confirmation"),true);
  assert.equal((await req("/api/v1/admin/settings/shippingZones",{token:superToken,method:"PATCH",body:{zones:[{baseFee:100,pincodePrefixes:["56"]},{baseFee:200,pincodePrefixes:["56"]}]}})).status,409);

  // Payment Reconciliation & Dashboard Summary
  const reconRes = await req("/api/v1/admin/reconciliation/run", { method: "POST", token: superToken });
  assert.equal(reconRes.status, 200);
  const dshRes = await req("/api/v1/admin/dashboard/summary?range=30d", { token: superToken });
  assert.equal(dshRes.status, 200);
  assert.ok(dshRes.json.data.metrics.totalOrders >= 1);

  // Also verify reservation expiry job releases expired pending orders
  await Order.updateOne({ _id: wonOrder._id }, { $set: { reservationExpiresAt: new Date(Date.now() - 60000) } });
  const expiredCount = await releaseExpiredReservations();
  assert.ok(expiredCount >= 1);
  assert.equal((await Order.findById(wonOrder._id)).cancellation.reason,"payment_timeout");
  assert.equal((await Product.findById(prodId)).reserved,0);
  assert.equal(await releaseExpiredReservations(),0);
  const guestCart = await req("/api/v1/cart/guest",{method:"PUT",body:{items:[{productId:prodId,quantity:1}]}});
  assert.equal(guestCart.status,200);
  const cookie=guestCart.headers.get("set-cookie").split(";")[0];
  assert.match(cookie,/^cartToken=/);
  const guestBody={contact:{email:"guest@example.test",phone:addr.phone},shippingAddress:addr,idempotencyKey:"guest_"+RUN_TAG};
  const checkoutGuest=()=>req("/api/v1/checkout/orders",{method:"POST",cookie,body:guestBody});
  process.env.NODE_ENV="production";
  try {
    assert.equal((await checkoutGuest()).status,503);
  } finally {
    process.env.NODE_ENV="test";
  }
  const submissions=await Promise.all([checkoutGuest(),checkoutGuest()]);
  assert.deepEqual(submissions.map(r=>r.status).sort(),[201,409]);
  assert.equal(await Order.countDocuments({idempotencyKey:guestBody.idempotencyKey}),1);
  assert.equal((await Product.findById(prodId)).reserved,1);
  const guestResult=submissions.find(r=>r.status===201);
  assert.equal(guestResult.status,201,JSON.stringify(guestResult.json.error));
  assert.equal(guestResult.json.data.order.guest.tokenHash,undefined);
  const guestPath="/api/v1/orders/"+guestResult.json.data.order.orderNumber;
  assert.equal((await req(guestPath)).status,404);
  assert.equal((await req(guestPath,{headers:{"X-Guest-Token":guestResult.json.data.guestToken}})).status,200);
  testStep("Guest cart checkout, production stub rejection and private order access");
  const guestHeaders={"X-Guest-Token":guestResult.json.data.guestToken};
  const cancelGuest=()=>req(guestPath+"/cancel",{method:"POST",headers:guestHeaders,body:{reason:"Changed mind"}});
  assert.equal((await cancelGuest()).status,200);
  assert.equal((await cancelGuest()).status,409);
  assert.equal((await Product.findById(prodId)).reserved,0);
  const {default:Refund}=await import("../src/models/Refund.js");
  const {syncPendingPayment}=await import("../src/services/payment.service.js");
  const optionKit=await Product.findOne({"variants.0":{$exists:true},status:"published"});
  const choice=optionKit.variants[0];
  const optionCart=await req("/api/v1/cart/guest",{method:"PUT",body:{items:[{
    productId:optionKit.id,quantity:1,variant:{name:choice.name,value:choice.value,priceDelta:-999999}
  }]}});
  assert.equal(optionCart.status,200);
  const optionCookie=optionCart.headers.get("set-cookie").split(";")[0];
  const variantOrder=await req("/api/v1/checkout/orders",{method:"POST",cookie:optionCookie,body:{...guestBody,idempotencyKey:"variant_"+RUN_TAG}});
  assert.equal(variantOrder.status,201,JSON.stringify(variantOrder.json.error));
  const pending=await Order.findById(variantOrder.json.data.order._id);
  const readOption=async()=> (await Product.findById(optionKit.id)).variants[0];
  assert.equal((await readOption()).reserved,1);
  const remote={id:"pay_recovery_"+RUN_TAG,order_id:pending.razorpayOrderId,currency:"INR",status:"authorized",amount:pending.pricing.grandTotal};
  const checkPayment=()=>syncPendingPayment(pending,{orders:{fetchPayments:async()=>({items:[remote]})}});
  assert.equal((await checkPayment()).status,"pending_payment");
  await assert.rejects(syncPendingPayment(pending,{orders:{fetchPayments:async()=>({items:[remote]})}},{guardRetry:true}),{code:"CAPTURE_PENDING"});
  remote.status="captured";
  remote.amount++;
  await assert.rejects(checkPayment,/amount mismatch/i);
  remote.amount--;
  assert.equal((await checkPayment()).status,"confirmed");
  await checkPayment();
  assert.equal((await readOption()).stock,choice.stock-1);
  assert.equal((await readOption()).reserved,0);
  const paidCancel=await req("/api/v1/orders/"+pending.orderNumber+"/cancel",{method:"POST",headers:{"X-Guest-Token":variantOrder.json.data.guestToken},body:{reason:"Changed mind"}});
  assert.equal(paidCancel.status,200);
  assert.equal((await readOption()).stock,choice.stock);
  assert.ok(await Refund.exists({orderId:pending.id,source:"cancellation",status:"requested",amount:remote.amount}));
  testStep("Variant reservation, authenticated status recovery, paid cancellation and refund queue");
  const {syncRefund,refreshPendingRefunds}=await import("../src/services/payment.service.js");
  const captured=await Payment.findOne({razorpayPaymentId:payId});
  const refund=await Refund.create({orderId:order._id,paymentId:captured.id,source:"admin",reason:"other",amount:100,
    status:"processing",razorpayRefundId:"rfnd_local"});
  const event={id:refund.razorpayRefundId,payment_id:payId,amount:100,status:"processed"};
  assert.equal((await req("/api/v1/admin/refunds/"+refund.id+"/decide",{token:supToken,method:"POST",body:{decision:"approve"}})).status,403);
  const poll=currency=>refreshPendingRefunds({refunds:{fetch:async()=>({...event,currency})}});
  assert.equal(await poll("USD"),1);
  assert.equal((await Refund.findById(refund.id)).status,"processing");
  assert.equal(await poll("INR"),0);
  assert.equal((await Refund.findById(refund.id)).status,"processed");
  await syncRefund(event);
  await syncRefund(event);
  assert.equal((await Order.findById(order._id)).paymentStatus,"partially_refunded");
  assert.equal((await Payment.findById(captured.id)).refundedAmount,100);
  testStep("Cancellation replay, reservation release and partial refund synchronization");
  for(let i=0;i<9;i++)assert.equal((await mine("addresses","POST",{...addr,streetLine1:"Test "+i})).status,201);
  assert.equal((await mine("addresses","POST",addr)).status,409);
  assert.equal((await mine("addresses/"+home.json.data._id,"PUT",{streetLine1:"Changed address"})).status,200);
  assert.equal((await mine("orders/"+order.orderNumber)).json.data.order.shippingAddress.streetLine1,addr.streetLine1);
  const sales=await req("/api/v1/admin/reports/sales?range=30d",{token:superToken});
  assert.equal(sales.status,200);
  assert.equal(sales.json.data.rows.reduce((n,row)=>n+row.netRevenue,0),order.pricing.grandTotal);
  const csv=await req("/api/v1/admin/reports/sales?range=30d&format=csv",{token:superToken});
  assert.equal(csv.status,200);
  assert.equal(csv.json.raw.trim().split("\n").length,sales.json.data.rows.length+1);
  testStep("Address limit, order snapshots, sales totals and CSV parity");
  testStep("Shipments, order lifecycle, verified reviews, reconciliation, dashboard & reservation expiry");

  assert.equal((await mine("auth/me/change-password","POST",{currentPassword:custPass,newPassword:changedPass})).status,200);
  assert.equal((await mine("auth/me")).status,401);
  assert.equal((await req("/api/v1/auth/login",{method:"POST",body:{email:custEmail,password:changedPass}})).status,200);
  testStep("Password change, session revocation and protected draft catalogs");
  console.log(`\nALL ${passed} INTEGRATION TEST GROUPS PASSED SUCCESSFULLY.`);
} finally {
  if (server) server.close();
  try {
    if (cleanup.database && mongoose.connection.name === cleanup.database && mongoose.connection.host === "127.0.0.1") {
      await mongoose.connection.dropDatabase();
    }
  } finally {
    await mongoose.disconnect();
  }
}
