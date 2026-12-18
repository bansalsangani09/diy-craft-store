# Craft & Create | PWA implementation — 18 December 2026

**Implementation: 100% of planned code changes. Release verification: partial.** Local production builds only. No commit, push or deployment. The deployed MVP is unchanged.

## Install
First visit online over HTTPS (localhost for development). Registration runs in production builds only.

- Android Chrome: tap **Install App** in the footer when available, or use the browser menu → Install app / Add to Home screen. Confirm.
- Desktop Chrome or Edge: click **Install App** or the address-bar install icon. Choose to open in an app window.
- iPhone/iPad Safari: Share → Add to Home Screen → enable Open as Web App if offered → Add. The footer button explains these steps.

Launch from the new icon. The manifest requests standalone mode at / with scope /; browser or user settings can override it. No automatic prompt. The native offer is consumed once and cleared on installation. Standalone windows hide the control. Safari does not reliably reveal an existing Home Screen install to a separate browser tab, so instructions can still appear there.

## Offline and update behavior
After first activation, disconnecting shows a status strip. Failed document navigations show a linen/clay fallback with retry and online recovery. Previously read About, FAQ, Shipping, Returns, Privacy and Terms pages are available as labeled plain-text copies. Revisiting online replaces each copy. Site data clearing removes them. No offline shopping, mutation queue or payment replay.

Each build emits a new worker identifier. It precaches only fallback resources, icons and manifest. Runtime caching is limited to same-origin Next static scripts, styles, fonts and named public illustrations/photos. No API, RSC, cross-origin, authenticated-header, range, mutation or commerce HTML responses enter the worker cache. Public reading text is separate from Cache Storage; no raw CMS responses are stored. Existing guest cart storage is unchanged. Server quote, order creation, stock checks, Razorpay signature verification and refunds remain authoritative. Offline mutations and gateway launch are guarded.

An update waits for all old clients to close; there is no forced activation or reload. The notice is suppressed on cart, checkout, account and admin routes. Close store tabs and installed windows when finished, then reopen. Activation deletes only older craft-create- caches.

## Files
Created under frontend:
- public/manifest.webmanifest, public/icon-192.png, public/icon-512.png, public/maskable-192.png, public/maskable-512.png and public/apple-touch-icon.png (180px), rendered from the store SVG.
- public/offline.html, public/offline.js, src/worker.js, src/app/sw.js/route.js and src/components/Pwa.jsx.

Modified under frontend:
- next.config.mjs: worker and manifest headers; BACKEND_ORIGIN and /api rewrites unchanged.
- src/app/layout.js, src/app/globals.css and src/components/Footer.jsx: metadata, safe areas, status and installation placement.
- src/app/[info]/page.js: public reading copies. src/services/api.js and src/app/checkout/payment.js: offline guards.

Documentation: this report plus BASIC_MVP_CHECKLIST.md, PROJECT_COMPLETION_REPORT.md and SESSION_HANDOVER.md. No backend or dependency changes.

## Verification
- Next.js 15.5.29 production build passed twice. Local production server on port 3210 with isolated seeded MongoDB and the existing Express backend.
- Chromium DevTools Protocol (not a manual Application panel inspection): no manifest or installability errors on desktop and Pixel 5 emulation. Both sizes of regular and maskable PNGs decoded correctly. Root worker controlled pages; JavaScript and manifest MIME types and revalidation headers verified.
- Installed and launched in a disposable desktop Chromium profile via DevTools. Default automated launch reported browser mode; after explicitly selecting standalone in Chromium app settings, the launched window reported standalone and no install button. Uninstalled after testing.
- iPhone 13 Chromium emulation: Apple touch link, Safari guidance and viewport fit checked. Not WebKit or physical hardware.
- Browser offline event showed status. A local proxy cutting connections verified checkout fallback, saved About text and recovery after restoring connectivity and firing online. Two real build scripts served successively verified update notice, checkout suppression, waiting, old-cache deletion and preservation of an unrelated cache.
- Cache inspection after customer, login, protected admin/account, cart, checkout and shop navigation: 31 entries, all static or fallback resources; no API or transaction data. Anonymous protected routes redirected to login.
- All 19 isolated backend integration groups passed, including customer/admin operations. Razorpay sandbox read checks passed. Browser guest checkout returned quote 200, order 201, payment verification 200 and Paid confirmation for test order ORD-20261218-000006 via demo netbanking. Earlier incomplete sandbox attempts were not confirmed. No live charge or new gateway refund. Do not replay fixtures.

## Remaining release checks
After approval and HTTPS deployment, inspect Chrome DevTools → Application → Manifest, Service Workers and Cache Storage. Confirm the native install flow and default launch mode on desktop and physical Android, and Home Screen launch/safe areas in real iOS Safari. Repeat offline/reconnect and update checks across approved Vercel releases. No physical device, manual DevTools panel or deployed-PWA result is claimed.
