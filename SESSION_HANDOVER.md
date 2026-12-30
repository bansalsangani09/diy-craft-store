# Session handover - 30 December 2026


## Dynamic CMS release handover

Local release candidate: Chromium at 390 px rendered all 10 public sections, the product detail, and all five policy routes without horizontal overflow; mobile menu navigation passed. Backend: 19/19 integration and 7/7 isolated CMS groups passed. Next.js 16.5.3 production build passed. Production dependency audits reported zero vulnerabilities.

Before deployment, the live domain and installed PWA endpoints were reachable, but blog, careers, partners, testimonials, cancellation, and the extended CMS endpoints returned 404. These baseline results are not CMS acceptance.

Local browser verification covered Content Manager login/role restrictions, blog create/edit/delete and draft preview/publish, About/navigation/SEO saves, partner visibility, testimonial homepage featuring, media URL management, enquiry intake/resolution, career application/resume download, and FAQ/policy/banner management. Public content changed on reload without restarting or rebuilding. A controlling service worker served the offline shell and did not persist CMS API or blog navigation data.

Production: Render serves the extended CMS endpoints. The Vercel production alias serves all ten section types (including product detail and all five policy routes), storefront/account entry points, and the PWA worker and manifest. Anonymous admin and private download requests return 401. No production content writes, deletions or real payments were used for verification. A mobile browser also added a local fixture product to the cart and reached the checkout form without placing an order.

Acceptance remains open for authenticated production CMS sessions (Admin and Content Manager) and direct Cloudinary file upload. Render has no published cancellation policy. Blog, jobs, partners and testimonial feeds were empty at the production check; publish only supplied and approved content.

Use the Git-connected Vercel deployment path. The Vercel CLI ignore list excludes all backend files and environment files from ad-hoc frontend uploads.

CMS setup, module map, role boundaries and external dependencies: [CMS checklist](./CMS_IMPLEMENTATION_CHECKLIST.md).

## Hunarloom rebrand - local, not deployed
Target: https://hunarloom.cv. Follow [domain cutover](./README.md#domain-cutover). Prior production checks below refer to the previous release, not the new branding. No live DNS, database or environment settings changed.

Production build and 19 isolated integration groups passed. Desktop Chromium: customer and admin sign-in, admin dashboard, checkout, Hunarloom Razorpay Test Mode payment and Paid confirmation passed using a disposable local database. Do not replay the test order. A fresh browser profile verified the manifest, icons and Install App offer; offline reading and recovery passed. Physical devices and the intended domain are not verified.

Use [BASIC_MVP_CHECKLIST.md](./BASIC_MVP_CHECKLIST.md) as the current scope. **100% verified (20/20)**, deployed in Razorpay Test Mode. [Completion evidence](./PROJECT_COMPLETION_REPORT.md) and [local/deployment steps](./SANDBOX_RELEASE.md) supersede earlier release assumptions.

- Existing Next/Tailwind and Express/Mongoose project continued in place. Keep tracked and untracked work together. Do not commit environment secrets. Local gateway keys were used in test mode only.
- Use BACKEND_ORIGIN on the frontend, not the old public API base. Browser calls go through /api. Use npm run migrate for settings, indexes and legacy references, not seed on existing data. Legacy super_admin appears as Admin; existing restricted admin grants stay restricted. Old sessions may need a fresh login.
- Local integration and browser runs used separate databases. Two test payments were captured; the first was refunded, the second delivered in the test fixture. Do not retry or refund either as a new order.
- Recovery: Account > Orders > Details and tracking > Check status / retry payment. Check actual gateway status before retrying; never override a payment flag. The server checks pending orders every minute, including before expiry. Admin > Refunds submits eligible requests; polling or signed webhooks finalize them.
- Final verification: 19/19 backend groups and frontend production build passed. Pricing, mobile checkout, anonymous session and automatic confirmation fixed. Desktop Chrome and mobile-emulated Chrome verified actual Razorpay Test Mode returns (orders ending 000005 and 000004 in the final local database). Do not replay purchases. See report for evidence and earlier fixtures.
- Release aced44c approved and pushed to main. Render Live: https://diy-craft-store.onrender.com. Vercel Ready: https://diy-craft-store.vercel.app. HTTPS proxy, customer session rotation and logout passed. Atlas transaction rollback checked. Legacy cart index migrated to the schema's partial unique index.
- Razorpay test webhook active at https://diy-craft-store.onrender.com/api/v1/payments/razorpay/webhook. Unsigned 400, signed 200 and duplicate 200 verified. HDFC test failure delivered and processed once. Hosted release-test orders 000001 through 000003 cancelled, no outstanding candle reservations. Do not retry. No live payments. Historical notes and pre-release status in the release guide are superseded by this evidence.

---

<details><summary>Historical notes - superseded, not current requirements</summary>

# Session handover | 2026-12-16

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

Latest checks: payment replay, tampered signature, PDF response and ownership, guest cancellation replay, refund synchronization, settlement row fixtures, address limits, tax/quote consistency, sales and CSV parity. Browser evidence below predates these changes. No new hosted configuration checks.

### Deployment and rollback (not executed)
1. Keep public traffic off this build. Verify Atlas backup/restore and IP access, Render runtime secrets from backend/.env.example and Vercel NEXT_PUBLIC_API_BASE_URL. Use HTTPS origins; confirm credentials, cookies and custom-header preflight. No production config access verified.
2. Rehearse backend npm run migrate against a restored staging copy. Roles/permissions now insert only when absent; compare existing grants manually. Review legacy product backfill and index conflicts. Never run seed against production.
3. Stage backend first (npm ci, npm start), then frontend (npm ci, npm run build). Smoke-test health, authentication, orders, signed test webhooks and email. No live keys: current code intentionally rejects live checkout. Obtain release approval separately.
4. Roll back by pausing checkout, restoring the preceding Render and Vercel releases and environment versions, then reconciling pending orders, reservations and webhooks. Preserve post-release records; restore backup to a separate database for selective repair, never overwrite active orders.

Preserve tracked and untracked work. No deployment. Read [checklist](./PRD_CHECKLIST.md) and [evidence](./PROJECT_COMPLETION_REPORT.md). PRD text: C:/Users/Bansal/Downloads/PRD_Final.md.

Category 409 and unused soft-delete passed. Do not restart at the old assertion. Backend npm test creates a unique local craft_test_* database on 127.0.0.1:27017, seeds it and drops only its guarded test DB. Frontend npm run build passed. Browser fixtures used separate ephemeral craft_browser_* databases; do not run CRUD against the default Render frontend target.

Additional backlog after payment recovery:
1. Add isolated regression tests for ID-only references, archived products and reassignment. Verify category link/filter, two-level cycle prevention and reorder.
2. Test bundle/variant saves and stock consistency, then finish admin action permissions and role management. Verify every write with reload, including restricted roles, empty/error states and pagination.
3. Exercise cancellation, refunds and shipment transitions with fixtures. Prevent cumulative over-refunds; distinguish local decisions from gateway settlement. Verify signed sandbox events before live configuration.
4. Complete remaining §6 gaps in checklist. Re-run both commands and browser matrix, including expired sessions, console checks and narrow widths. No module signed off solely on navigation.


</details>

## PWA release - 18 December 2026
- [x] Approved and pushed b1d5ca2 to main. Existing [Vercel production site](https://diy-craft-store.vercel.app/) Ready. HTTPS, manifest, icons, worker, install offer, offline recovery, cache contents, storefront, guest checkout form and access guards checked. Render, database configuration and environment unchanged.
- [x] Isolated paid Razorpay Test Mode checkout and 19 integration groups passed before release; gateway read checks passed at release. Do not replay test fixtures.
- [ ] Physical Android and iOS installation and launch checks. See [PWA report](./PWA_IMPLEMENTATION_REPORT.md) for evidence and limitations.
