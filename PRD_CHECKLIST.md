# Craft & Create | MVP checklist | 2026-12-16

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

## Acceptance evidence by module

Count each numbered AC in the PRD sections 5/6 matrix once. Credit only listed criteria with direct local assertions or recorded browser evidence; no partial credit. Zero means not credited, not necessarily missing. No full FR-by-FR sign-off. This excludes cross-cutting release gates.

| Module | Verified | AC suffixes |
|---|---:|---|
| 5.10 Checkout | 3/4 (75%) | 001,002,003 |
| 5.11 Payments | 2/4 (50%) | 002,003 |
| 5.16 Addresses | 3/3 (100%) | 001–003 |
| 5.17 Wishlist | 1/2 (50%) | 001 |
| 5.18 Order history | 1/3 (33%) | 001 |
| 5.20 Reviews | 1/4 (25%) | 001 |
| 5.22 Gifts | 1/3 (33%) | 001 |
| 6.E Inventory | 1/5 (20%) | 004 |
| 6.F Orders | 2/6 (33%) | 001,006 |
| 6.I Moderation | 2/4 (50%) | 001,003 |
| 6.K Shipping | 1/4 (25%) | 004 |
| 6.L Reports | 2/4 (50%) | 001,002 |
| Each of 5.1–5.9, 5.12–5.15, 5.19, 5.21, 5.23, 6.A–D, 6.G–H, 6.J, 6.M | 0% credited | Remaining evidence unmapped |

Customer work still open: advanced search and sorting, variant and bundle purchasing, guest tracking UI, password/session revocation, deletion lifecycle, refund photos, notification preferences, browser verification of retry and downloads.

Source: PRD_Final.md in Downloads, sections 5.11 and 6. All modules remain partial until full acceptance. Evidence: [report](./PROJECT_COMPLETION_REPORT.md).

| §6 | Implemented or tested | Outstanding acceptance |
|---|---|---|
| A Auth | Admin and support login, permission sidebar, refresh retry, team role list/create staff | Role CRUD, deactivation, audit UI, browser expiry/replay |
| B Dashboard | Mongo metrics, INR conversion, navigation | Validate totals, date ranges, low-stock counts |
| C Products | Create/publish API passed; dynamic categories, variant SKU, kit quantities for bundles | Verify round trips, variant stock, bundle pricing, >100 kits |
| D Categories | Linked draft 409 with count; unused soft delete passed | ID-only/archived regression cases, hierarchy, reorder, SEO, hidden descendants |
| E Inventory | Adjustment passed; item and movement pagination | Browser search, pages, concurrent adjustment |
| F Orders | Paid dispatch, tracking, delivery passed; manual payment overrides blocked, refund decisions UI | Paid cancellation, concurrent partial refunds and sandbox processing |
| G Customers | Profile, order history, block controls | Notes/tags, exports, persistence and restricted actions |
| H Coupons | Create/edit/toggle UI; welcome discount applied | Scope, exclusions, validity windows, redemption history and concurrency |
| I Reviews | Filters, approval/rejection, report dismissal, multi-approve; persisted rating passed | History, flagged bulk race, audit tests |
| J CMS | Banner/page/FAQ editors; hidden FAQs accessible; FAQ browser CRUD passed | Banner limits, publishing, revisions and storefront rendering |
| K Shipping | Zones/method settings, pincode check, dispatch and events | Pincode data/import, tracking links, transition validation |
| L Reports | Sales periods/CSV and internal payment discrepancies | Sandbox verification, grouped analytics, resolution workflow |
| M Settings | Group editor; zone persistence, payment mask tested | Validation, all settings consumers and role matrix |

Storefront/account, policies, SMTP delivery, live payments, security and deployment remain open. See acceptance floor above.

