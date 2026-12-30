# Hunarloom | DIY craft kits

Target domain: **https://hunarloom.cv** (not yet connected). The current Vercel and Render project names, API routes and database identifiers are intentional.

### Domain cutover
1. Add hunarloom.cv to the existing Vercel frontend project. Apply the DNS records Vercel specifies and confirm HTTPS. Do not redirect the current host yet.
2. On Render, retain all existing allowed origins and append https://hunarloom.cv to CORS_ALLOWED_ORIGINS. Set CLIENT_URL to the new origin at cutover. Keep database, secrets, Razorpay webhook and BACKEND_ORIGIN unchanged. Verify the new domain in Razorpay before accepting payments.
3. Deploy the updated API and frontend with SITE_URL set to the active canonical origin. Verify sign-in, admin, checkout, invoice, manifest and worker before redirecting. Do not reseed or overwrite store records.
4. Cookies, guest carts, service workers and installed apps are origin-specific. Users must sign in and install again on the new domain. Keep the old origin accessible while existing checkouts finish.


Stack: Next.js frontend, Node.js + Express.js backend, MongoDB + Mongoose.

## Run locally
Backend:
1. `cd backend`
2. Copy `.env.example` to `.env` and set `MONGODB_URI`.
3. `npm install`
4. `npm run dev`

Frontend:
1. `cd frontend`
2. Copy `.env.example` to `.env.local`.
3. `npm install`
4. `npm run dev`

Frontend: http://localhost:3000  
Backend: http://localhost:5000

This ZIP contains an organized starter scaffold and a small working health/products API example. It is not a complete e-commerce MVP. Add and test authentication, authorization, validation, cart, checkout, payment, orders and admin workflows before production.
