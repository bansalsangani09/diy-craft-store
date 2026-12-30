# Hunarloom | Basic MVP completion report - 30 December 2026


## Dynamic CMS release verification

Local release candidate: Chromium at 390 px rendered all 10 public sections, the product detail, and all five policy routes without horizontal overflow; mobile menu navigation passed. Backend: 19/19 integration and 7/7 isolated CMS groups passed. Next.js 16.5.3 production build passed. Production dependency audits reported zero vulnerabilities.

Before deployment, the live domain and installed PWA endpoints were reachable, but blog, careers, partners, testimonials, cancellation, and the extended CMS endpoints returned 404. These baseline results are not CMS acceptance.

Local browser verification covered Content Manager login/role restrictions, blog create/edit/delete and draft preview/publish, About/navigation/SEO saves, partner visibility, testimonial homepage featuring, media URL management, enquiry intake/resolution, career application/resume download, and FAQ/policy/banner management. Public content changed on reload without restarting or rebuilding. A controlling service worker served the offline shell and did not persist CMS API or blog navigation data.

Production: Render serves the extended CMS endpoints. The Vercel production alias serves all ten section types (including product detail and all five policy routes), storefront/account entry points, and the PWA worker and manifest. Anonymous admin and private download requests return 401. No production content writes, deletions or real payments were used for verification. A mobile browser also added a local fixture product to the cart and reached the checkout form without placing an order.

Acceptance remains open for authenticated production CMS sessions (Admin and Content Manager) and direct Cloudinary file upload. Render has no published cancellation policy. Blog, jobs, partners and testimonial feeds were empty at the production check; publish only supplied and approved content.

CMS setup, module map, role boundaries and external dependencies: [CMS checklist](./CMS_IMPLEMENTATION_CHECKLIST.md).

## Hunarloom storefront polish & launch readiness update (30 Dec 2026)
**Status:** Basic MVP feature-complete locally (~95% code-complete, **not 100% production-ready** until external credentials/verifications listed below are confirmed). Existing MongoDB Atlas data, PWA architecture, Zoho Mail DNS, and Vercel/Render project structure were preserved untouched.

### Completed in this pass
- **Backend CORS & Configurable Live Payments** (`backend/src/app.js`, `backend/src/services/payment.service.js`, `backend/.env.example`):
  - Added `https://hunarloom.cv` and `https://www.hunarloom.cv` to default allowed CORS origins (alongside `CORS_ALLOWED_ORIGINS` env var).
  - Kept Razorpay in Test Mode (`rzp_test_`) by default; added explicit `RAZORPAY_LIVE_MODE=true` opt-in gate for `rzp_live_` activation so live payments stay safely disabled until authorized live credentials are configured.
  - Updated `frontend/src/app/checkout/payment.js` to accept `rzp_live_` only when backend returns a non-stub live order, showing `"Hunarloom"` for live vs `"Hunarloom · Test"` for test mode.
- **INR Money Helper** (`frontend/src/lib/money.js`): Centralized `formatINR`, `getDiscountPercent`, and `getAvailableStock`.
- **Storefront UI Polish** (original Hunarloom craft design):
  - **Interactive Featured Hero** (`HeroSection.jsx`): Live carousel cycling through up to 4 real featured kits with prev/next controls, selector bars, INR pricing, discount badge, and direct kit links.
  - **Discovery Strip** (`ShopDiscoverySection.jsx`): Shop by Hobby, Difficulty Level (`beginner`/`intermediate`/`advanced`), Budget (`Under ₹999`, `₹1,000 – ₹1,999`, `₹2,000 – ₹3,499`), and Gift Bundles.
  - **Enhanced Product Cards** (`ProductCard.jsx`): Added `% OFF` discount badge + strikethrough MRP, live stock status (`In Stock`, `Only X left`, `Out of Stock`), honest rating display (hidden when `reviewCount === 0`), and **Quick Add** to cart for single-variant kits.
  - **Catalog Filters** (`ShopCatalog.jsx`): Added `minPrice`, `maxPrice`, `type` (`bundle`), and `advanced` skill level support plus Budget and Gift Bundles filter pills.
  - **Homepage FAQs & Genuine Benefits** (`HomeFaqSection.jsx` + `fetchFaqs()` in `catalogApi.js`): Connected to live `/cms/faqs` with honest store benefits; removed unverified `"loved by thousands"` claim in `BestSellersAndNewArrivalsSection.jsx`.
  - **Footer Support Links** (`Footer.jsx`): Added About Us, FAQs, and Contact Support links.
- **PWA Manifest Polish** (`frontend/public/manifest.webmanifest`): Added `description`, `orientation: "portrait-primary"`, and `categories: ["shopping", "lifestyle"]`. Existing security-safe `worker.js` preserved (excludes `/api`, `Authorization`, `RSC`, and `private`/`no-store`).

### Verification evidence (30 Dec 2026)
- **Backend integration tests (`npm test` in `backend/`)**: **19/19 integration groups passed** (exit code 0, 44s). Covered health/CORS, auth/lockout/RBAC, settings masking, shipping zones, categories/products/inventory, coupons, customer block/unblock, profile/addresses/wishlist, cart/gift/quote, atomic reservation & concurrent oversell lock, Razorpay HMAC signature verify & webhook replay idempotency, invoice privacy & PDF downloads, shipments/tracking/lifecycle, verified reviews moderation, dashboard & reconciliation, cancellation/refunds, sales CSV parity, and password change session revocation.
- **Frontend production build (`npm run build` in `frontend/`)**: **Passed** on Next.js 15.5.29 (exit code 0, 14/14 static pages compiled cleanly, zero errors).
- **Live browser inspection (`https://brisketbox.cv/` & `https://www.hunarloom.cv/`)**: **Not run** in this session because Chrome remote debugging (`DevToolsActivePort`) was unavailable on the host.

### Deployment & live verification evidence (30 Dec 2026)
- **Git commit pushed to `origin/main`:** `099afb9` (`eec26c7..099afb9`, 50 files changed, 798 insertions, 157 deletions; zero `.env` or secret files committed).
- **Live HTTP verification:**
  - `https://hunarloom.cv` -> `308 Permanent Redirect` (apex redirect to `www`).
  - `https://www.hunarloom.cv` -> `200 OK` (`167,311` bytes).
  - `https://www.hunarloom.cv/manifest.webmanifest` -> `200 OK` (`601` bytes).
  - `https://www.hunarloom.cv/sw.js` -> `200 OK` (`2,279` bytes).
  - `https://diy-craft-store.vercel.app` -> `200 OK` (`167,311` bytes).
  - `https://diy-craft-store.onrender.com/api/v1/healthz` -> `200 OK`.
- **Render backend note:** `render.yaml` has `autoDeployTrigger: off`; trigger a manual deploy on Render for `099afb9` if you want the updated CORS default (`hunarloom.cv`/`www.hunarloom.cv`) and `RAZORPAY_LIVE_MODE` gate live immediately. Existing MongoDB Atlas data and Zoho Mail DNS records were untouched.

### Remaining external dependencies / before live launch
- Enable/configure **Razorpay live keys** + webhook secret + `RAZORPAY_LIVE_MODE=true` only after business approval and live KYC.
- Confirm **Zoho Mail** business mailboxes (`support@hunarloom.cv`, etc.) in Admin → Settings → Store. (SMTP remains optional; email verification is not mandatory.)
- Verify live DNS/HTTPS custom domain (`https://www.hunarloom.cv/`), Vercel `BACKEND_ORIGIN`/`SITE_URL`, and Render `CORS_ALLOWED_ORIGINS` without modifying Zoho MX/TXT email records.
- Optional: Run a live Chrome/mobile device check for visual polish, PWA install prompt, and end-to-end checkout after deploying these changes.
- Verify COD availability decision before enabling Cash on Delivery (currently prepaid Razorpay only; not enabled without business rule approval).

---

## Previous report (18 December 2026)

## Hunarloom rebrand - local, not deployed
Target: https://hunarloom.cv. Follow [domain cutover](./README.md#domain-cutover). Prior production checks below refer to the previous release, not the new branding. No live DNS, database or environment settings changed.

Production build and 19 isolated integration groups passed. Desktop Chromium: customer and admin sign-in, admin dashboard, checkout, Hunarloom Razorpay Test Mode payment and Paid confirmation passed using a disposable local database. Do not replay the test order. A fresh browser profile verified the manifest, icons and Install App offer; offline reading and recovery passed. Physical devices and the intended domain are not verified.

**100% verified (20/20 acceptance groups)** per [Basic MVP checklist](./BASIC_MVP_CHECKLIST.md). Deployed in Razorpay Test Mode. Hosted checks created test records, not real-money charges.

## Delivered
- Customers: immediate account access, profile/password and saved addresses, API catalog and search, product options, cart, wishlist, coupons, shipping quote, Razorpay test checkout, history/tracking, cancellation, reviews, demo PDF, CMS pages and contact form.
- Admin: dashboard, products with image URLs, categories, inventory, orders, manual courier/tracking, refunds, customers, coupons, reviews, CMS, reports and settings. The two visible roles are Customer and Admin. Old administrator grants remain bounded; role management is no longer exposed.
- Payments: server prices and variant adjustments, quote drift rejection, cart revision/idempotency guards, stock reservation, verified capture, callback/webhook replay handling, gateway polling, recovery and test refund status sync. Local standalone MongoDB uses conditional updates; supported replica sets use a transaction for capture. Demo PDFs identify fictional seller details and are not tax invoices.

## Evidence
- Final run, 18 December: 19/19 backend groups, Next production build (13 static pages) and git diff --check passed. Regression assertions cover anonymous session, candle sale and option pricing, and no new payment attempt while authorized. Login now uses a private session probe; no 401s on the signed-out public route sweep. Protected /me remains authenticated.
- Desktop and 390 px admin navigation: all 13 tabs without observed API errors or horizontal overflow. Created a disposable category, read it back, edited its tagline and deleted it via the UI. Other essential writes covered primarily by integration tests. Customer account sections, public pages, cart and checkout smoke-tested; not exhaustive device or button coverage.
- Fixed list-price display by returning activePrice from the same pricing service as checkout. Cart and checkout use the selected delta, quote and immutable order snapshot. Mobile header no longer sticks over inputs; checkout actions stack and steps scroll to the top.
- Isolated local browser DB: two fixture purchases exercised duplicate SDK callbacks, failure, dismissal, reload, same-order retry and signed verification. A subsequent actual Razorpay test-bank success returned automatically via recovery when the immediate capture lookup returned 409. Separated status polling from public tracking limits, added bounded authorization rechecks, and blocked retry while authorized.
- Final Razorpay Test Mode HDFC demo bank: mobile Chrome Android emulation (390 x 844) ORD-20261217-000004, default scent INR 1,099 + 99 = 1,198; desktop Chrome ORD-20261217-000005, Wild Fig INR 1,199 + 99 = 1,298. Both POST /api/payments/verify 200; original tab navigated automatically to /checkout/confirmation with Paid, order number, address, delivery estimate and total. No manual confirmation or reconstructed return. Across all five purchases: five paid orders, five payment records, ten stock movements, stock 36 to 31, zero reserved.
- Atlas: configured connection authenticated, replica set detected, read inside a transaction succeeded and was aborted without writes. This does not establish Render network access or a hosted capture commit.
- Earlier validation, separate local databases:
- Backend npm test: **19/19 groups passed** on isolated local MongoDB, including lockout, session invalidation, permissions, CMS and coupons, address privacy, oversell prevention, failure/retry, HMAC, bad signatures, capture replay, refund state, tracking, moderation, protected PDF and report parity. The suite uses gateway fixtures, not real payments.
- Frontend npm run build: **passed** on Next.js 15.5.29, 12 static pages generated; home and product details dynamic. Git diff whitespace check clean. Editor diagnostics tool unavailable.
- Browser: registered and browsed, chose a candle variant, applied WELCOME10 and reviewed INR 1,099 - 109.90 + 99 = 1,088.10. Failed test attempt, retried, Razorpay captured. Direct gateway recovery confirmed the order. Verified paid history, HTTP 200 application/pdf download and processing timeline. Customer cancelled, admin approved full sandbox refund, sync returned processed/refunded. Stock movements: reserve one, sell one, restore one.
- Second test-mode checkout: INR 1,198 captured. Server polling confirmed it without the popup callback and only one sale was recorded. Reconstructed the checkout tab's order reference, then verified the production build showed Order Confirmed, delivery estimate, correct total and receipt. Admin API moved the order through processing, packed, shipment and delivery. Browser displayed Demo Courier / MVPTRACK002. Logout then returned 401 on order history.
- All 13 visible admin tabs opened. Admin write coverage is primarily through API tests, not every control on every device. Narrow-viewport smoke checks covered public routes. Content API returned five FAQs, all policy/about pages and 201 for contact.

## Hosted release evidence
- Owner-approved deployment: main aced44c on GitHub, Render service Live at https://diy-craft-store.onrender.com and Vercel production Ready at https://diy-craft-store.vercel.app. Production BACKEND_ORIGIN and CLIENT_URL set to those respective origins. Render configured for test keys only. No production seeding or credential files committed.
- Both health routes returned 200 directly and through Vercel. Anonymous session, synthetic customer registration (201), authenticated profile (200), refresh (200), logout (200), protected profile after logout (401), login (200) and logout (200) passed in-browser. Hosted candle detail INR 1,099. Existing accounts retained.
- Atlas replica set: a transaction-only marker was visible inside (1), absent outside (0) and absent after abort (0). Replaced obsolete unique carts.user_1 with the schema's partial unique ObjectId index, keeping a uniqueness guard throughout. Repeated guest checkouts reached order creation. No existing cart records deleted.
- Render webhook POST now rejects missing signatures with 400 instead of 404. A synthetic signed payment.failed probe returned 200; identical redelivery returned 200 duplicate=true with one processed event in Atlas. Test-mode subscription active for payment.captured, payment.failed, refund.processed and refund.failed, directed to /api/v1/payments/razorpay/webhook.
- Hosted HDFC demo-bank failure on ORD-20261217-000003 showed the retry message. Atlas contained one signature-verified, processed provider event matching the failed payment. All three hosted checkout test orders were cancelled; candle stock 36, reserved 0. The signed replay probe was separate from the provider delivery. Successful captures were tested against Razorpay Test Mode on local storefronts; no hosted successful purchase or physical phone claimed.
- Scope is the simplified test-mode MVP, not live-payment readiness. Keep the deployment guide for rollback and key handling.


---

<details><summary>Historical notes - superseded, not current requirements</summary>

# Project completion report | 2026-12-16

### Current sandbox evidence — supersedes prior credential and score notes
- Overall implementation **at least 15.3%** by strict demonstrated AC count (20/131); verified acceptance **20/131**. No extrapolation for partial features or untested code. Checkout 3/4 (001 guest, 002 totals, 003 simultaneous submissions); payments 2/4 (002–003). Email within 60s and automatic late refunds not credited. Other counts unchanged.
- Test SDK reads passed for orders, payments, refunds and settlement reports. Browser harness used the actual checkout payment helper, guest API and isolated loopback Mongo, not the whole storefront. Razorpay test bank failure → same-order retry → capture ₹1,369; signed verify twice HTTP 200, one captured record, confirmed/paid. Admin service test refund pending → processed via new polling fallback; repeated sync left refunded total 136900 paise, zero outstanding reservations. First separate test capture not refunded. No live transactions.
- Reconciliation found no issue for the tested IDs; not proof of payout. Initial empty fixture vs account history: 35 payments, 25 settlement rows, 51 flags on second run. Do not resolve unrelated sandbox history from isolated data. Signed provider webhooks unverified. Local invalid signature 400, Render POST 404; no deploy or dashboard changes.
- Backend 14/14 including duplicate guest submissions, refund currency/replay; Next production build exit 0. Store now controls retries, timed-out SDK loads can retry, duplicate order insert releases its own reservation, pending refund IDs checked at startup/every five minutes, production CORS uses configured origins. Fictional invoice and skipped email development only.
- Next: recover interrupted capture claims and handle expired captures safely, test pending refunds without gateway IDs. With approval follow [hosted sandbox instructions](./SANDBOX_RELEASE.md), confirm active revision, signed webhook delivery/replay and end-to-end storefront on staging. Not production-ready. SMTP, verified GST, security, remaining customer/admin gaps and release gates remain open.

### Historical checkpoint (superseded)
- Local regression: 14/14 isolated groups; frontend build 27/27. Signed synthetic failure/replay, retry using same reservation, success, duplicate protection, expiry/release, refund sync and discrepancy fixtures passed. Not provider verification.
- Sandbox blocked: local Key ID present, API secret empty at last check. Rotate the pasted secret, save replacement privately in backend/.env and run npm run sandbox:check from backend. This command reads orders, payments, refunds and settlement availability only. Test Checkout still needs an isolated customer order and provider callback. Do not point destructive checks at the configured shared database.
- Target https://diy-craft-store.onrender.com/api/v1/payments/razorpay/webhook returned 404, as did /api/payments/razorpay/webhook. No deployment or Dashboard change. Use a reachable test backend with the same isolated DB as checkout. In Razorpay Test Mode configure payment.captured, payment.failed, refund.processed and refund.failed with the separate RAZORPAY_WEBHOOK_SECRET generated locally (never use the API secret). Require HTTP 400 for invalid signatures and 200 for signed deliveries; check event replay and refund reconciliation before release.
- Development only: DEV_EMAIL_SIMULATION=true records skipped previews, DEV_INVOICE_PREVIEW=true renders explicitly fictional documents. Both ignored outside development. Keep disabled on hosted services. Gateway fallback is for the isolated test suite only. Production readiness: blocked.

**2026-12-16 | Not production-ready.** 13/13 isolated backend groups passed; frontend build exit 0 (27/27 static pages). No deployment or live transaction. Verified acceptance floor: 18/131 (13.7%); see [criterion counts](./PRD_CHECKLIST.md). Not an estimate of code written. The earlier 59% had a different, undocumented denominator.

- Added test-mode capture lookup, payment retry, attempt-specific failure handling, capture/expiry claims, sandbox refund submission and webhook sync, monthly payment/settlement comparison, cancellation guards, in-app order/refund notices, origin checks, export authorization and overlapping zone checks.
- PDF invoice download for customer and authorized admin uses order HSN and tax snapshots. Tests used synthetic seller data. Blocked for missing HSN or unverified seller configuration. No compliance sign-off. Seller fields are read at download; historical seller snapshots and credit notes remain open.
- Blocked locally: Razorpay test keys, webhook secret and settlement access, SMTP host/user/password, verified seller details. Use INVOICE_SELLER_NAME, INVOICE_SELLER_ADDRESS, INVOICE_GSTIN and only after tax review INVOICE_TAX_DATA_VERIFIED=true. Never substitute seeded seller values. Provider behavior not tested.
- Next: inject failures after capture claim and before stock/payment writes. Add transactional recovery on an isolated replica set; current interrupted claims may leave partial stock or block retries. Then test concurrent refund callbacks, ambiguous timeout recovery, automatic late-capture refunds, discrepancy resolution/auditing and signed Razorpay sandbox callbacks.

Run npm test in backend and npm run build in frontend. No real gateway calls in regression fixtures. Verify missing configuration fails closed. Do not use the default deployed API for destructive browser tests.

**Not production-ready.** 59% was a historical estimate, not a verified PRD score. [Module status](./PRD_CHECKLIST.md) · [Resume](./SESSION_HANDOVER.md).

- Fixed category slug normalization and reference checks across category, categoryRef and categoryIds. Draft uses count; archived/deleted products excluded. Unused categories soft-delete.
- Fixed Razorpay snake_case callback support, hidden FAQ listing and manual payment-status overrides. Added admin interfaces, permission filtering, session retry, INR displays and catalog/inventory controls. Sandbox refund submission now requires test credentials.
- Backend: npm test passed all 13 groups on disposable loopback MongoDB, including lockout, support denial, refresh, masking, catalog, inventory, gift/coupon checkout, concurrent oversell, HMAC, webhook replay, tracking, verified rating, reconciliation endpoint, dashboard and expiry. Gateway stub, no real money. Updated stale API fixtures and checked captured payment, shipment count and saved rating.
- Frontend: two production builds exited 0, 27/27 static pages. No initial Node conflict found; moved prior generated output aside. Earlier trace EPERM did not recur; original cause unproven.
- Browser: local production bundle pointed at isolated loopback fixtures. Super-admin sidebar opened all 13 entries without page errors or failed requests during navigation. FAQ create/reload/edit/delete, logout, support login, hidden product creation, pincode 560001, zone edit/reload and empty reconciliation verified across builds. Products fit 390/1280 px; 208 px overflow. Anonymous session probes returned 401. Not exhaustive CRUD, console or failure-state coverage.
- Render OPTIONS /api/admin/overview returned 204 allowing Vercel origin, credentials, Authorization and Content-Type. No live writes or authenticated production smoke test.

Configuration: NEXT_PUBLIC_API_BASE_URL; NODE_ENV, PORT, MONGODB_URI, CLIENT_URL, CORS_ALLOWED_ORIGINS, JWT_SECRET, JWT_REFRESH_SECRET, JWT_ACCESS_EXPIRES_IN, JWT_REFRESH_EXPIRES_IN, LOGIN_RATE_LIMIT_MAX; RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, RAZORPAY_WEBHOOK_SECRET; EMAIL_HOST, EMAIL_PORT, EMAIL_SECURE, EMAIL_USER, EMAIL_PASS, EMAIL_FROM, ADMIN_ALERT_EMAIL. Verify deployment secrets, SMTP and provider webhooks separately.


</details>

## PWA release - 18 December 2026
- [x] Approved and pushed b1d5ca2 to main. Existing [Vercel production site](https://diy-craft-store.vercel.app/) Ready. HTTPS, manifest, icons, worker, install offer, offline recovery, cache contents, storefront, guest checkout form and access guards checked. Render, database configuration and environment unchanged.
- [x] Isolated paid Razorpay Test Mode checkout and 19 integration groups passed before release; gateway read checks passed at release. Do not replay test fixtures.
- [ ] Physical Android and iOS installation and launch checks. See [PWA report](./PWA_IMPLEMENTATION_REPORT.md) for evidence and limitations.
