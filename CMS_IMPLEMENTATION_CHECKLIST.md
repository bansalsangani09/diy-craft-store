# Hunarloom Dynamic CMS Implementation Checklist

## Verification scope

| Website section | CMS entry point | Public routes |
|---|---|---|
| Home | Pages & Banners ? Banners; Settings ? Homepage | `/` |
| About | CMS Hub ? About Us | `/about` |
| Products | Products and Categories | `/shop`, `/products/[slug]` |
| Blog | CMS Hub ? Blogs | `/blog`, `/blog/[slug]` |
| Careers | CMS Hub ? Careers & Apps | `/careers` |
| Contact | Settings ? Store; CMS Hub ? Enquiries | `/contact` |
| Clients and partners | CMS Hub ? Clients & Partners | `/partners` |
| Testimonials | CMS Hub ? Testimonials | `/testimonials` |
| FAQs | Pages & Banners ? FAQs | `/faq` |
| Legal policies | Pages & Banners ? Pages | `/privacy`, `/terms`, `/shipping`, `/returns`, `/cancellation` |

CMS Hub also manages Media Library, Nav & Footer, and SEO Settings.

- Public CMS responses and dynamic page data bypass caches. The PWA caches only the offline shell and eligible static assets. Saved public reading copies are refreshed on revisit and cleared after an online 404; they cannot be revoked from offline devices before reconnection.
- Draft posts and About content are not public. Publication/approval and visibility are separate controls where applicable. Enquiry responses are internal notes, not outgoing email.
- Private resumes stay in MongoDB, outside the media library and worker cache. Downloads require career access, are audited, and use private no-store attachment responses.
- Content Manager gets CMS access but not orders, reports, payment settings or catalog administration. Startup adds the new career, enquiry and media permissions to the unmodified built-in Store Manager role; customized roles are not changed.
- Provision a separate Content Manager account from an authorized backend operator environment with `npm run provision-admin -- --role content_manager`. Supply `PROVISION_ADMIN_EMAIL`, `PROVISION_ADMIN_PASSWORD`, and optionally `PROVISION_ADMIN_NAME` through that environment, not on the command line or in Git. The command refuses to convert an existing account to Content Manager.

## External configuration and content

- Configure CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET as Render-only environment variables for direct media upload. Without them, external URL management works. Uploaded public files are limited to under 3 MB. Removing a library record does not delete the upstream Cloudinary file. Resumes never use Cloudinary.
- Provide business-approved company story, team details, milestones, partner identities/logos, consented testimonials and real job descriptions. Keep unapproved or unavailable content unpublished. No fictitious production records were added.
- Confirm the official support contact details and Zoho mailbox, legal policy text/approvals, and the production role assignments. Do not place credentials in content or source files.
- Perform destructive workflow checks only in isolated data; do not delete production data or initiate real payments.

## Release evidence

Local release candidate: Chromium at 390 px rendered all 10 public sections, the product detail, and all five policy routes without horizontal overflow; mobile menu navigation passed. Backend: 19/19 integration and 7/7 isolated CMS groups passed. Next.js 16.5.3 production build passed. Production dependency audits reported zero vulnerabilities.

Before deployment, the live domain and installed PWA endpoints were reachable, but blog, careers, partners, testimonials, cancellation, and the extended CMS endpoints returned 404. These baseline results are not CMS acceptance.

Local browser verification covered Content Manager login/role restrictions, blog create/edit/delete and draft preview/publish, About/navigation/SEO saves, partner visibility, testimonial homepage featuring, media URL management, enquiry intake/resolution, career application/resume download, and FAQ/policy/banner management. Public content changed on reload without restarting or rebuilding. A controlling service worker served the offline shell and did not persist CMS API or blog navigation data.

Production: Render serves the extended CMS endpoints. The Vercel production alias serves all ten section types (including product detail and all five policy routes), storefront/account entry points, and the PWA worker and manifest. Anonymous admin and private download requests return 401. No production content writes, deletions or real payments were used for verification. A mobile browser also added a local fixture product to the cart and reached the checkout form without placing an order.

Acceptance remains open for authenticated production CMS sessions (Admin and Content Manager) and direct Cloudinary file upload. Render has no published cancellation policy. Blog, jobs, partners and testimonial feeds were empty at the production check; publish only supplied and approved content.
