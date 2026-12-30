# Hunarloom | Basic MVP checklist - 18 December 2026

## Hunarloom rebrand - local, not deployed
Target: https://hunarloom.cv. Follow [domain cutover](./README.md#domain-cutover). Prior production checks below refer to the previous release, not the new branding. No live DNS, database or environment settings changed.

Production build and 19 isolated integration groups passed. Desktop Chromium: customer and admin sign-in, admin dashboard, checkout, Hunarloom Razorpay Test Mode payment and Paid confirmation passed using a disposable local database. Do not replay the test order. A fresh browser profile verified the manifest, icons and Install App offer; offline reading and recovery passed. Physical devices and the intended domain are not verified.

This is the source of truth for the simplified MVP. The older PRD and its checklist are reference material, not release gates. **100% verified: 20 of 20 equally weighted acceptance groups.** Checked groups have local browser or API evidence, not exhaustive device coverage. [Evidence](./PROJECT_COMPLETION_REPORT.md) | [Run and release](./SANDBOX_RELEASE.md)

## Acceptance
- [x] 01 Immediate registration, login, hashed passwords, JWT rotation, logout and session revocation; no verification, OTP or SMTP requirement.
- [x] 02 Profile and password editing, saved address ownership and defaults.
- [x] 03 Customer/Admin separation, protected draft catalogs and admin operations. Legacy permissions cannot grant customers admin access.
- [x] 04 Responsive home, navigation, categories, shop, search/filter/sort controls and product details backed by API data.
- [x] 05 Wishlist, stock availability and catalog-priced variants.
- [x] 06 Cart quantities, checkout address, server quote, coupon calculation and configurable flat/free shipping.
- [x] 07 Razorpay test order, failed attempt, retry, capture checks and order confirmation via recovery.
- [x] 08 Replay protection, inventory reservation, capture, cancellation, expiry and refund handling.
- [x] 09 Order history, details, manual tracking and private demo receipt PDF.
- [x] 10 Verified-purchase ratings, review approval and rejection.
- [x] 11 About, FAQ, policies, contact submission and persisted newsletter signup.
- [x] 12 Dashboard, paid sales reporting and CSV.
- [x] 13 Admin catalog, publishing, image configuration, category guards and inventory.
- [x] 14 Customer search, purchase history, block and unblock.
- [x] 15 Order processing, packing, courier/tracking, delivery and refund decisions.
- [x] 16 Fixed/percentage coupon administration, store and shipping settings, banners and CMS.
- [x] 17 Backend integration suite and frontend production build.
- [x] 18 Local raw-body webhook rejection, signed event processing/replay and deployment configuration.
- [x] 19 Razorpay Test Mode HDFC demo-bank success returned automatically to the paid confirmation URL in desktop Chrome and Chrome Android emulation (390 x 844). No physical phone tested. Server sale and variant prices matched both totals.

## Hosted acceptance
- [x] 20 Approved revision aced44c live on Render and Vercel. Atlas transaction isolation and rollback, HTTPS cookie refresh/logout, API proxy, real Razorpay Test Mode failure delivery and signed duplicate rejection verified.

## Deferred
Email verification, OTP/2FA, SMTP/password recovery, staff-role UI, courier APIs, statutory tax invoicing, settlement and advanced reconciliation, advanced bundles, marketing automation, loyalty, AI and advanced analytics. Demo receipts are not tax invoices. No live payments.

## PWA release - 18 December 2026
- [x] Approved and pushed b1d5ca2 to main. Existing [Vercel production site](https://diy-craft-store.vercel.app/) Ready. HTTPS, manifest, icons, worker, install offer, offline recovery, cache contents, storefront, guest checkout form and access guards checked. Render, database configuration and environment unchanged.
- [x] Isolated paid Razorpay Test Mode checkout and 19 integration groups passed before release; gateway read checks passed at release. Do not replay test fixtures.
- [ ] Physical Android and iOS installation and launch checks. See [PWA report](./PWA_IMPLEMENTATION_REPORT.md) for evidence and limitations.
