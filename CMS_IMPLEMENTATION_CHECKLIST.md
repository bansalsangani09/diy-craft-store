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
- Content Manager gets CMS access but not orders, reports, payment settings or catalog administration. Existing custom permissions are not overridden. For a pre-upgrade Store Manager role, a Super Admin can grant the new career, enquiry and media permissions if that role needs them.

## External configuration and content

- Configure CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET as Render-only environment variables for direct media upload. Without them, external URL management works. Uploaded public files are limited to under 3 MB. Removing a library record does not delete the upstream Cloudinary file. Resumes never use Cloudinary.
- Provide business-approved company story, team details, milestones, partner identities/logos, consented testimonials and real job descriptions. Keep unapproved or unavailable content unpublished. No fictitious production records were added.
- Confirm the official support contact details and Zoho mailbox, legal policy text/approvals, and the production role assignments. Do not place credentials in content or source files.
- Perform destructive workflow checks only in isolated data; do not delete production data or initiate real payments.

## Release evidence

Local release candidate: Chromium at 390 px rendered all 10 public sections, the product detail, and all five policy routes without horizontal overflow; mobile menu navigation passed. Backend: 19/19 integration and 7/7 isolated CMS groups passed. Next.js 16.5.3 production build passed. Production dependency audits reported zero vulnerabilities.

Before deployment, the live domain and installed PWA endpoints were reachable, but blog, careers, partners, testimonials, cancellation, and the extended CMS endpoints returned 404. These baseline results are not CMS acceptance.
