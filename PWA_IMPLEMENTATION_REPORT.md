# Hunarloom | PWA implementation — 18 December 2026

## Hunarloom rebrand - local, not deployed
Target: https://hunarloom.cv. Follow [domain cutover](./README.md#domain-cutover). Prior production checks below refer to the previous release, not the new branding. No live DNS, database or environment settings changed.

Production build and 19 isolated integration groups passed. Desktop Chromium: customer and admin sign-in, admin dashboard, checkout, Hunarloom Razorpay Test Mode payment and Paid confirmation passed using a disposable local database. Do not replay the test order. A fresh browser profile verified the manifest, icons and Install App offer; offline reading and recovery passed. Physical devices and the intended domain are not verified.

**Implementation: 100% of planned code changes. Deployed to [production](https://diy-craft-store.vercel.app/) on 18 December 2026.** Physical-device verification is outstanding.

## Hunarloom transition
The release evidence below predates the local rebrand. The manifest keeps the same ID and scope on the existing origin. Install separately at https://hunarloom.cv after domain cutover.

## Install
First visit online over HTTPS (localhost for development). Registration runs in production builds only.

- Android Chrome: tap **Install App** in the footer when available, or use the browser menu → Install app / Add to Home screen. Confirm.
- Desktop Chrome or Edge: click **Install App** or the address-bar install icon. Choose to open in an app window.
- iPhone/iPad Safari: Share → Add to Home Screen → enable Open as Web App if offered → Add. The footer button explains these steps.

Launch from the new icon. The manifest requests standalone mode at / with scope /; browser or user settings can override it. No automatic prompt. The native offer is consumed once and cleared on installation. Standalone windows hide the control. Safari does not reliably reveal an existing Home Screen install to a separate browser tab, so instructions can still appear there.

## Offline and update behavior
After first activation, disconnecting shows a status strip. Failed document navigations show a linen/clay fallback with retry and online recovery. Previously read About, FAQ, Shipping, Returns, Privacy and Terms pages are available as labeled plain-text copies. Revisiting online replaces each copy. Site data clearing removes them. No offline shopping, mutation queue or payment replay.

Each build emits a new worker identifier. It precaches only fallback resources, icons and manifest. Runtime caching is limited to same-origin Next static scripts, styles, fonts and named public illustrations/photos. No API, RSC, cross-origin, authenticated-header, range, mutation or commerce HTML responses enter the worker cache. Public reading text is separate from Cache Storage; no raw CMS responses are stored. Existing guest cart storage is unchanged. Server quote, order creation, stock checks, Razorpay signature verification and refunds remain authoritative. Offline mutations and gateway launch are guarded.

An update waits for all old clients to close; there is no forced activation or reload. The notice is suppressed on cart, checkout, account and admin routes. Close store tabs and installed windows when finished, then reopen. Activation deletes only older Hunarloom and legacy store caches.

## Files
Created under frontend:
- public/manifest.webmanifest, public/icon-192.png, public/icon-512.png, public/maskable-192.png, public/maskable-512.png and public/apple-touch-icon.png (180px), rendered from the store SVG.
- public/offline.html, public/offline.js, src/worker.js, src/app/sw.js/route.js and src/components/Pwa.jsx.

Modified under frontend:
- next.config.mjs: worker and manifest headers; BACKEND_ORIGIN and /api rewrites unchanged.
- src/app/layout.js, src/app/globals.css and src/components/Footer.jsx: metadata, safe areas, status and installation placement.
- src/app/[info]/page.js: public reading copies. src/services/api.js and src/app/checkout/payment.js: offline guards.

Documentation: this report plus BASIC_MVP_CHECKLIST.md, PROJECT_COMPLETION_REPORT.md and SESSION_HANDOVER.md. No backend or dependency changes.

## Local verification before release
- Next.js 15.5.29 production build passed twice. Local production server on port 3210 with isolated seeded MongoDB and the existing Express backend.
- Chromium DevTools Protocol (not a manual Application panel inspection): no manifest or installability errors on desktop and Pixel 5 emulation. Both sizes of regular and maskable PNGs decoded correctly. Root worker controlled pages; JavaScript and manifest MIME types and revalidation headers verified.
- Installed and launched in a disposable desktop Chromium profile via DevTools. Default automated launch reported browser mode; after explicitly selecting standalone in Chromium app settings, the launched window reported standalone and no install button. Uninstalled after testing.
- iPhone 13 Chromium emulation: Apple touch link, Safari guidance and viewport fit checked. Not WebKit or physical hardware.
- Browser offline event showed status. A local proxy cutting connections verified checkout fallback, saved About text and recovery after restoring connectivity and firing online. Two real build scripts served successively verified update notice, checkout suppression, waiting, old-cache deletion and preservation of an unrelated cache.
- Cache inspection after customer, login, protected admin/account, cart, checkout and shop navigation: 31 entries, all static or fallback resources; no API or transaction data. Anonymous protected routes redirected to login.
- All 19 isolated backend integration groups passed, including customer/admin operations. Razorpay sandbox read checks passed. Browser guest checkout returned quote 200, order 201, payment verification 200 and Paid confirmation for test order ORD-20261218-000006 via demo netbanking. Earlier incomplete sandbox attempts were not confirmed. No live charge or new gateway refund. Do not replay fixtures.

## Production verification ? 18 December 2026

GitHub main b1d5ca2 triggered the existing Vercel production project (dpl_DHQ9VLRXHj3Mmwn3PNDyaTKhUcH3, Ready). No backend, database configuration or environment changes. Staged changes checked against local credential values and common secret patterns; no matches.

- HTTP redirected to HTTPS (308), HSTS present. HTTPS Chromium reported secure context, no manifest/installability errors, standalone manifest, correct PNG dimensions including Apple 180, root worker activated, JavaScript MIME, no-cache revalidation and scope /. Native beforeinstallprompt fired and the footer showed Install App. No physical installation claimed.
- Offline status, fallback on /admin, saved About reading and automatic online return verified in Chromium. All 33 Cache Storage entries were static assets or fallback resources, not commerce data. Same-build worker update check succeeded. Cross-version update also passed on production from b1d5ca2 to b98f40a (Vercel dpl_CWoNHHzrPybjPYjHX3ishvFBdxnm, Ready). The notice appeared on About, disappeared during checkout, and the new worker waited until the tab closed. After reopening, only the new cache remained. Offline checkout fallback and online recovery passed again.
- Home, shop, login, cart and checkout loaded. Guest product selection reached the shipping form. Protected account/admin redirected to login; anonymous admin API returned 401. Proxied backend health passed. Existing Razorpay test credentials passed read-only orders, payments, refunds and settlement checks. No production order, refund, authenticated admin write or database migration was run. Paid checkout and authenticated workflows are backed by the isolated tests above, not a new production transaction.

## Physical verification still required
On Android Chrome and iOS Safari use the install steps above. Launch from the Home Screen and check app-window mode, icon, safe areas and hidden install control. Visit About online, enable airplane mode and reload; verify saved reading and an offline notice. Open checkout offline and confirm no payment can start. Reconnect and verify recovery. On the next release check the update notice outside checkout, close all windows and reopen. Desktop DevTools Application panel can be used to confirm root scope, active worker and static-only Cache Storage. No manual panel or physical device result claimed.
