import assert from "node:assert/strict";
import crypto from "node:crypto";
import http from "node:http";
import bcrypt from "bcryptjs";
// Always use an isolated local database. Never load deployment configuration.
process.env.MONGODB_URI = `mongodb://127.0.0.1:27017/craft_test_cms_${crypto.randomBytes(8).toString("hex")}`;
process.env.NODE_ENV = "test";
process.env.JWT_SECRET = crypto.randomBytes(32).toString("hex");
process.env.JWT_REFRESH_SECRET = crypto.randomBytes(32).toString("hex");
process.env.LOGIN_RATE_LIMIT_MAX = "100";

const { default: connectDB } = await import("../src/config/db.js");
const { default: app } = await import("../src/app.js");
const { default: mongoose } = await import("mongoose");
const { default: User } = await import("../src/models/User.js");
const { default: BlogPost } = await import("../src/models/BlogPost.js");
const { default: JobOpening } = await import("../src/models/JobOpening.js");
const { default: JobApplication } = await import("../src/models/JobApplication.js");
const { default: Partner } = await import("../src/models/Partner.js");
const { default: Testimonial } = await import("../src/models/Testimonial.js");
const { default: MediaAsset } = await import("../src/models/MediaAsset.js");
const { default: ContactMessage } = await import("../src/models/ContactMessage.js");
const { default: AuditLog } = await import("../src/models/AuditLog.js");
const { default: Setting } = await import("../src/models/Setting.js");

const TAG = `cms_it_${Date.now()}_${crypto.randomBytes(2).toString("hex")}`;
const cleanup = { users: [], blogs: [], jobs: [], apps: [], partners: [], testimonials: [], media: [], enquiries: [] };
let server, baseUrl, prevAbout;

async function req(path, { method = "GET", body, token } = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const ct = res.headers.get("content-type") || "";
  if (ct.includes("application/pdf")) {
    const buf = Buffer.from(await res.arrayBuffer());
    return { status: res.status, headers: res.headers, buf };
  }
  const json = await res.json().catch(() => ({}));
  return { status: res.status, headers: res.headers, json };
}

try {
  await connectDB();
  prevAbout = await Setting.findOne({ group: "about" }).lean();
  server = http.createServer(app);
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
  console.log(`CMS verification suite (${TAG}) on ${baseUrl}`);

  // 1. Create temp content_manager & verify RBAC boundaries
  const pass = "CmsTest@2026!";
  const hash = await bcrypt.hash(pass, 10);
  const cmUser = await User.create({
    name: "Temp Content Manager",
    email: `${TAG}_cm@example.com`,
    password: hash,
    role: "content_manager",
    isVerified: true,
    isActive: true,
  });
  cleanup.users.push(cmUser._id);

  const cmLogin = await req("/api/auth/admin/login", {
    method: "POST",
    body: { email: cmUser.email, password: pass },
  });
  assert.equal(cmLogin.status, 200, "content_manager should log into admin portal");
  const cmToken = cmLogin.json.data.accessToken;

  // Denied on non-CMS endpoints
  assert.equal((await req("/api/admin/orders", { token: cmToken })).status, 403);
  assert.equal((await req("/api/admin/settings/payment", { token: cmToken })).status, 403);
  assert.equal((await req("/api/admin/reports/sales", { token: cmToken })).status, 403);
  console.log("  [PASS] content_manager login & RBAC denial on orders/payment/reports");

  // 2. Blog draft -> hidden publicly -> publish -> visible publicly -> edit -> delete
  const blogDraft = await req("/api/admin/blogs", {
    method: "POST",
    token: cmToken,
    body: {
      title: `CMS Test Guide ${TAG}`,
      slug: `cms-test-${TAG}`,
      category: "Guides",
      excerpt: "Short excerpt",
      content: "<p>Safe text</p><script>alert(1)</script>",
      status: "draft",
      isFeatured: true,
    },
  });
  assert.equal(blogDraft.status, 201);
  const blogId = blogDraft.json.data._id;
  cleanup.blogs.push(blogId);
  assert.ok(!blogDraft.json.data.content.includes("<script>"), "XSS script tag must be stripped");

  const pubBefore = await req(`/api/cms/blogs/${blogDraft.json.data.slug}`);
  assert.equal(pubBefore.status, 404, "Draft blog must not be publicly accessible");

  const blogPub = await req(`/api/admin/blogs/${blogId}`, {
    method: "PATCH",
    token: cmToken,
    body: { title: `CMS Test Guide ${TAG}`, content: "<p>Published guide</p>", status: "published", isFeatured: true },
  });
  assert.equal(blogPub.status, 200);
  const pubAfter = await req(`/api/cms/blogs/${blogDraft.json.data.slug}`);
  assert.equal(pubAfter.status, 200);
  assert.equal(pubAfter.headers.get("cache-control"), "no-store");
  assert.equal(pubAfter.json.data.content, "<p>Published guide</p>");
  console.log("  [PASS] Blog draft privacy, XSS sanitization & live publish");

  // 3. Job opening + public application with private PDF resume
  const jobRes = await req("/api/admin/jobs", {
    method: "POST",
    token: cmToken,
    body: {
      title: `Craft Designer ${TAG}`,
      department: "Design",
      location: "Remote",
      employmentType: "full_time",
      description: "Design adult DIY kits.",
      requirements: "Portfolio required",
      status: "open",
    },
  });
  assert.equal(jobRes.status, 201);
  cleanup.jobs.push(jobRes.json.data._id);

  const pubJobs = await req("/api/cms/jobs");
  assert.equal(pubJobs.status, 200);
  assert.ok(pubJobs.json.data.some((j) => j._id === jobRes.json.data._id));

  const fakePdfBase64 = Buffer.from("%PDF-1.4\n%Hunarloom Test Resume\n%%EOF").toString("base64");
  const applyRes = await req("/api/careers/apply", {
    method: "POST",
    body: {
      jobId: jobRes.json.data._id,
      applicantName: "Test Applicant",
      email: `${TAG}_app@example.com`,
      coverLetter: "I love DIY crafts.",
      resume: { fileName: "resume.pdf", mimeType: "application/pdf", dataBase64: fakePdfBase64 },
    },
  });
  assert.equal(applyRes.status, 201);

  const appsList = await req("/api/admin/applications", { token: cmToken });
  assert.equal(appsList.status, 200);
  const appDoc = appsList.json.data.find((a) => a.email === `${TAG}_app@example.com`);
  assert.ok(appDoc?.resumeMedia);
  cleanup.apps.push(appDoc._id);
  cleanup.media.push(appDoc.resumeMedia);

  // Resume must NOT appear in public media library list
  const mediaList = await req("/api/admin/media", { token: cmToken });
  assert.equal(mediaList.status, 200);
  assert.ok(!mediaList.json.data.some((m) => m._id === appDoc.resumeMedia));

  // Unauthenticated download must fail with 401
  assert.equal((await req(`/api/admin/media/${appDoc.resumeMedia}/download`)).status, 401);
  // Authorized content_manager download succeeds with PDF bytes
  const dl = await req(`/api/admin/media/${appDoc.resumeMedia}/download`, { token: cmToken });
  assert.equal(dl.status, 200);
  assert.equal(dl.headers.get("cache-control"), "private, no-store");
  assert.ok(dl.buf.toString().includes("Hunarloom Test Resume"));
  console.log("  [PASS] Careers, private resume upload, isolation & authorized download");

  // 4. Contact enquiry & admin resolution
  const contactRes = await req("/api/contact", {
    method: "POST",
    body: { name: "Enquiry Tester", email: `${TAG}_enq@example.com`, subject: "Bulk Order", message: "Checking wholesale pottery kits availability." },
  });
  assert.equal(contactRes.status, 201);
  const enqList = await req("/api/admin/enquiries", { token: cmToken });
  const enq = enqList.json.data.find((e) => e.email === `${TAG}_enq@example.com`);
  assert.ok(enq);
  cleanup.enquiries.push(enq._id);
  const enqUpd = await req(`/api/admin/enquiries/${enq._id}`, {
    method: "PATCH",
    token: cmToken,
    body: { status: "resolved", adminResponse: "Sent brochure." },
  });
  assert.equal(enqUpd.status, 200);
  assert.equal(enqUpd.json.data.status, "resolved");
  console.log("  [PASS] Contact enquiry submission & admin response workflow");

  // 5. Partner draft/publish & Testimonial approval/featured on /cms/home
  const partner = await req("/api/admin/partners", {
    method: "POST",
    token: cmToken,
    body: { name: `Partner ${TAG}`, category: "partner", status: "published", sortOrder: 1 },
  });
  assert.equal(partner.status, 201);
  cleanup.partners.push(partner.json.data._id);
  const pubPartners = await req("/api/cms/partners");
  assert.ok(pubPartners.json.data.some((p) => p._id === partner.json.data._id));
  const firstPartner = await req("/api/admin/partners", {
    method: "POST", token: cmToken,
    body: { name: `First fixture ${TAG}`, status: "published", sortOrder: -1 },
  });
  assert.equal(firstPartner.status, 201);
  cleanup.partners.push(firstPartner.json.data._id);
  assert.deepEqual((await req("/api/cms/partners")).json.data.map(({ _id }) => _id),
    [firstPartner.json.data._id, partner.json.data._id]);

  const testm = await req("/api/admin/testimonials", {
    method: "POST",
    token: cmToken,
    body: { customerName: `Maker ${TAG}`, quote: "Really thoughtful packaging and clear instructions.", rating: 5, status: "approved", isFeatured: true },
  });
  assert.equal(testm.status, 201);
  cleanup.testimonials.push(testm.json.data._id);
  const home = await req("/api/cms/home");
  assert.equal(home.status, 200);
  assert.ok(home.json.data.latestBlogs.some((b) => b._id === blogId));
  assert.ok(home.json.data.testimonials.some((t) => t._id === testm.json.data._id));
  assert.equal((await req(`/api/admin/blogs/${blogId}`, { method: "DELETE", token: cmToken })).status, 200);
  assert.equal((await req(`/api/cms/blogs/${blogDraft.json.data.slug}`)).status, 404);
  console.log("  [PASS] Partners, Testimonials & live /cms/home synchronization");

  // 6. Media Library CRUD (external HTTPS URL)
  const med = await req("/api/admin/media", {
    method: "POST",
    token: cmToken,
    body: { title: `Banner ${TAG}`, kind: "image", url: "https://www.hunarloom.cv/images/hero-studio.jpg", alt: "Studio" },
  });
  assert.equal(med.status, 201);
  cleanup.media.push(med.json.data._id);
  const edited = await req(`/api/admin/media/${med.json.data._id}`, {
    method: "PATCH", token: cmToken, body: { title: `Banner ${TAG}`, alt: "Updated alt text" },
  });
  assert.equal(edited.json.data.alt, "Updated alt text");
  const delMed = await req(`/api/admin/media/${med.json.data._id}`, { method: "DELETE", token: cmToken });
  assert.equal(delMed.status, 200);
  console.log("  [PASS] Media library create/delete validation");

  // 7. CMS settings live read/write
  const aboutUpd = await req("/api/admin/cms-settings/about", {
    method: "PATCH",
    token: cmToken,
    body: { mission: `Mission ${TAG}` },
  });
  assert.equal(aboutUpd.status, 200);
  const aboutPub = await req("/api/cms/settings/about");
  assert.equal(aboutPub.json.data.mission, `Mission ${TAG}`);
  console.log("  [PASS] CMS structured settings live sync (/cms/settings/about)");

  console.log("\nALL 7 CMS VERIFICATION GROUPS PASSED SUCCESSFULLY.");
} finally {
  if (prevAbout) {
    await Setting.findOneAndUpdate({ group: "about" }, { $set: { values: prevAbout.values } }, { upsert: true });
  } else {
    await Setting.deleteOne({ group: "about" });
  }
  await Promise.all([
    BlogPost.deleteMany({ _id: { $in: cleanup.blogs } }),
    JobOpening.deleteMany({ _id: { $in: cleanup.jobs } }),
    JobApplication.deleteMany({ _id: { $in: cleanup.apps } }),
    Partner.deleteMany({ _id: { $in: cleanup.partners } }),
    Testimonial.deleteMany({ _id: { $in: cleanup.testimonials } }),
    MediaAsset.deleteMany({ _id: { $in: cleanup.media } }),
    ContactMessage.deleteMany({ _id: { $in: cleanup.enquiries } }),
    AuditLog.deleteMany({ actor: { $in: cleanup.users } }),
    User.deleteMany({ _id: { $in: cleanup.users } }),
  ]);
  if (server) server.close();
  await mongoose.disconnect();
  console.log("Cleaned up temporary local CMS test records.");
}
