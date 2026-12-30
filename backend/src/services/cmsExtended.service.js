import crypto from "node:crypto";
import BlogPost from "../models/BlogPost.js";
import JobOpening from "../models/JobOpening.js";
import JobApplication from "../models/JobApplication.js";
import Partner from "../models/Partner.js";
import Testimonial from "../models/Testimonial.js";
import MediaAsset from "../models/MediaAsset.js";
import ContactMessage from "../models/ContactMessage.js";
import Setting from "../models/Setting.js";
import AppError from "../utils/AppError.js";
import { sanitizePlainText, sanitizeRichHtml } from "../utils/sanitize.js";
import { recordAuditLog } from "../utils/audit.js";

const RESUME_MIME_TYPES = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);
const PUBLIC_MEDIA_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "video/mp4",
  "video/webm",
  "application/pdf",
]);
const MAX_RESUME_BYTES = 2 * 1024 * 1024; // 2 MB
const MAX_MEDIA_BYTES = 3 * 1024 * 1024 - 1024; // Leave room for base64 and JSON within the 4 MB request limit.

function toSlug(input, fallback = "item") {
  const s = String(input || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
  return s || `${fallback}-${Date.now()}`;
}

function isSafeUrl(url) {
  if (!url) return true;
  const trimmed = String(url).trim();
  if (/^[\/](?![\/\\])/.test(trimmed)) return !/[\\\x00-\x1f]/.test(trimmed);
  if (!/^https?:\/\//i.test(trimmed)) return false;
  return URL.canParse(trimmed);
}

// ---------- BLOG POSTS ----------
export async function listPublicBlogs({ search = "", category = "", tag = "", page = 1, limit = 9 } = {}) {
  const p = Math.max(1, Number(page) || 1);
  const l = Math.min(30, Math.max(1, Number(limit) || 9));
  const filter = { status: "published" };
  if (category && category !== "all") filter.category = sanitizePlainText(category, 60);
  if (tag) filter.tags = sanitizePlainText(tag, 40).toLowerCase();
  if (search && String(search).trim()) {
    const rx = new RegExp(String(search).trim().slice(0, 80).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [{ title: rx }, { excerpt: rx }, { category: rx }, { tags: rx }];
  }
  const [items, total, categories] = await Promise.all([
    BlogPost.find(filter)
      .sort({ isFeatured: -1, sortOrder: 1, publishedAt: -1, createdAt: -1 })
      .skip((p - 1) * l)
      .limit(l)
      .select("-content")
      .lean(),
    BlogPost.countDocuments(filter),
    BlogPost.distinct("category", { status: "published" }),
  ]);
  return { items, categories, pagination: { page: p, limit: l, total, totalPages: Math.max(1, Math.ceil(total / l)) } };
}

export async function getPublicBlogBySlug(slug) {
  const post = await BlogPost.findOne({ slug: String(slug).toLowerCase(), status: "published" }).lean();
  if (!post) throw new AppError("Article not found", 404, "NOT_FOUND");
  return { ...post, content: sanitizeRichHtml(post.content) };
}

export async function listAdminBlogs({ search = "", status = "all" } = {}) {
  const filter = {};
  if (status && status !== "all") filter.status = status;
  if (search) {
    const rx = new RegExp(String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [{ title: rx }, { category: rx }, { authorName: rx }];
  }
  return BlogPost.find(filter).sort({ updatedAt: -1 }).lean();
}

export async function saveAdminBlog(id, payload, actor, req) {
  if (id) {
    const existing = await BlogPost.findById(id).lean();
    if (!existing) throw new AppError("Blog post not found", 404, "NOT_FOUND");
    payload = { ...existing, ...payload };
  }
  const title = sanitizePlainText(payload.title, 160);
  if (title.length < 3) throw new AppError("Blog title is required", 400, "VALIDATION_ERROR");
  const slug = toSlug(payload.slug || title, "post");
  const content = sanitizeRichHtml(payload.content || "");
  if (!content.trim()) throw new AppError("Blog content is required", 400, "VALIDATION_ERROR");
  if (!isSafeUrl(payload.featuredImage?.url)) {
    throw new AppError("Invalid featured image URL", 400, "VALIDATION_ERROR");
  }
  const status = payload.status === "published" ? "published" : "draft";
  const docData = {
    title,
    slug,
    excerpt: sanitizePlainText(payload.excerpt || "", 400),
    content,
    featuredImage: {
      url: String(payload.featuredImage?.url || "").trim(),
      alt: sanitizePlainText(payload.featuredImage?.alt || title, 140),
    },
    category: sanitizePlainText(payload.category || "Craft Guides", 60),
    tags: Array.isArray(payload.tags)
      ? payload.tags.map((t) => sanitizePlainText(t, 40).toLowerCase()).filter(Boolean)
      : String(payload.tags || "")
          .split(",")
          .map((t) => sanitizePlainText(t, 40).toLowerCase())
          .filter(Boolean),
    authorName: sanitizePlainText(payload.authorName || actor?.name || "Hunarloom Editorial", 80),
    status,
    isFeatured: Boolean(payload.isFeatured),
    sortOrder: Number(payload.sortOrder) || 0,
    seo: {
      title: sanitizePlainText(payload.seo?.title || "", 120),
      description: sanitizePlainText(payload.seo?.description || "", 260),
    },
    publishedAt: status === "published" ? payload.publishedAt || new Date() : null,
  };

  let post;
  if (id) {
    post = await BlogPost.findByIdAndUpdate(id, docData, { new: true, runValidators: true });
    if (!post) throw new AppError("Blog post not found", 404, "NOT_FOUND");
  } else {
    docData.authorId = actor?._id || null;
    post = await BlogPost.create(docData);
  }
  await recordAuditLog({ actor, action: id ? "blog:update" : "blog:create", entityType: "BlogPost", entityId: post._id, req, after: { title: post.title, slug: post.slug, status: post.status } });
  return post;
}

export async function deleteAdminBlog(id, actor, req) {
  const deleted = await BlogPost.findByIdAndDelete(id);
  if (!deleted) throw new AppError("Blog post not found", 404, "NOT_FOUND");
  await recordAuditLog({ actor, action: "blog:delete", entityType: "BlogPost", entityId: id, req, before: { title: deleted.title } });
  return { deleted: true };
}

// ---------- CAREERS & APPLICATIONS ----------
export async function listPublicJobs() {
  const now = new Date();
  return JobOpening.find({
    status: "open",
    isActive: true,
    $or: [{ applicationDeadline: null }, { applicationDeadline: { $gte: now } }],
  })
    .sort({ sortOrder: 1, createdAt: -1 })
    .lean();
}

export async function listAdminJobs() {
  return JobOpening.find({}).sort({ sortOrder: 1, updatedAt: -1 }).lean();
}

export async function saveAdminJob(id, payload, actor, req) {
  const title = sanitizePlainText(payload.title, 140);
  if (title.length < 3) throw new AppError("Job title is required", 400, "VALIDATION_ERROR");
  const description = sanitizeRichHtml(payload.description || "");
  if (!description.trim()) throw new AppError("Job description is required", 400, "VALIDATION_ERROR");
  const data = {
    title,
    slug: toSlug(payload.slug || title, "role"),
    department: sanitizePlainText(payload.department || "Operations", 60),
    location: sanitizePlainText(payload.location || "Remote / India", 100),
    employmentType: ["full_time", "part_time", "internship", "contract", "remote"].includes(payload.employmentType)
      ? payload.employmentType
      : "full_time",
    experience: sanitizePlainText(payload.experience || "", 80),
    description,
    requirements: Array.isArray(payload.requirements)
      ? payload.requirements.map((r) => sanitizePlainText(r, 200)).filter(Boolean)
      : String(payload.requirements || "")
          .split("\n")
          .map((r) => sanitizePlainText(r, 200))
          .filter(Boolean),
    applicationDeadline: payload.applicationDeadline ? new Date(payload.applicationDeadline) : null,
    status: ["draft", "open", "closed"].includes(payload.status) ? payload.status : "draft",
    isActive: payload.isActive !== false,
    sortOrder: Number(payload.sortOrder) || 0,
  };
  let job;
  if (id) {
    job = await JobOpening.findByIdAndUpdate(id, data, { new: true, runValidators: true });
    if (!job) throw new AppError("Job opening not found", 404, "NOT_FOUND");
  } else {
    job = await JobOpening.create(data);
  }
  await recordAuditLog({ actor, action: id ? "job:update" : "job:create", entityType: "JobOpening", entityId: job._id, req, after: { title: job.title, status: job.status } });
  return job;
}

export async function deleteAdminJob(id, actor, req) {
  const deleted = await JobOpening.findByIdAndDelete(id);
  if (!deleted) throw new AppError("Job opening not found", 404, "NOT_FOUND");
  await recordAuditLog({ actor, action: "job:delete", entityType: "JobOpening", entityId: id, req });
  return { deleted: true };
}

export async function submitJobApplication(payload, req) {
  const applicantName = sanitizePlainText(payload.applicantName, 100);
  const email = String(payload.email || "").toLowerCase().trim();
  const phone = sanitizePlainText(payload.phone || "", 20);
  const coverLetter = sanitizePlainText(payload.coverLetter || "", 3000);
  const portfolioUrl = String(payload.portfolioUrl || "").trim();

  if (applicantName.length < 2 || !/^\S+@\S+\.\S+$/.test(email)) {
    throw new AppError("Valid full name and email are required", 400, "VALIDATION_ERROR");
  }
  if (portfolioUrl && !isSafeUrl(portfolioUrl)) {
    throw new AppError("Portfolio URL must start with http:// or https://", 400, "VALIDATION_ERROR");
  }

  let job = null;
  let jobTitle = sanitizePlainText(payload.jobTitle || "General Application", 140);
  if (payload.jobId) {
    job = await JobOpening.findOne({
      _id: payload.jobId,
      status: "open",
      isActive: true,
      $or: [{ applicationDeadline: null }, { applicationDeadline: { $gte: new Date() } }],
    });
    if (!job) throw new AppError("Selected position is no longer accepting applications", 400, "VALIDATION_ERROR");
    jobTitle = job.title;
  }

  let resumeMediaId = null;
  let resumeFileName = "";
  if (payload.resume && payload.resume.dataBase64) {
    const mimeType = String(payload.resume.mimeType || "").toLowerCase();
    if (!RESUME_MIME_TYPES.has(mimeType)) {
      throw new AppError("Resume must be a PDF, DOC, or DOCX file", 400, "VALIDATION_ERROR");
    }
    const cleanBase64 = String(payload.resume.dataBase64).replace(/^data:[^;]+;base64,/, "");
    const bytes = Buffer.from(cleanBase64, "base64");
    const byteLength = bytes.length;
    if (byteLength === 0 || byteLength > MAX_RESUME_BYTES) {
      throw new AppError("Resume file must be under 2 MB", 400, "VALIDATION_ERROR");
    }
    const signature = {
      "application/pdf": Buffer.from("%PDF-"),
      "application/msword": Buffer.from("d0cf11e0a1b11ae1", "hex"),
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document": Buffer.from("504b0304", "hex"),
    }[mimeType];
    if (bytes.toString("base64") !== cleanBase64 || !bytes.subarray(0, signature.length).equals(signature)) {
      throw new AppError("Resume file does not match its declared type", 400, "VALIDATION_ERROR");
    }
    resumeFileName = sanitizePlainText(payload.resume.fileName || "resume.pdf", 120);
    const asset = await MediaAsset.create({
      title: `Resume - ${applicantName}`,
      originalName: resumeFileName,
      mimeType,
      kind: "resume",
      size: byteLength,
      storageProvider: "inline_private",
      isPrivate: true,
      dataBase64: cleanBase64,
    });
    resumeMediaId = asset._id;
  }

  const referenceNumber = `APP-${crypto.randomBytes(8).toString("hex").toUpperCase()}`;
  let appDoc;
  try {
    appDoc = await JobApplication.create({
    referenceNumber,
    job: job?._id || null,
    jobTitle,
    applicantName,
    email,
    phone,
    portfolioUrl,
    coverLetter,
    resumeMedia: resumeMediaId,
    resumeFileName,
    ip: req.ip || "",
    });
  } catch (error) {
    if (resumeMediaId) await MediaAsset.deleteOne({ _id: resumeMediaId, isPrivate: true });
    throw error;
  }
  return { referenceNumber: appDoc.referenceNumber, jobTitle: appDoc.jobTitle };
}

export async function listAdminApplications({ status = "all" } = {}) {
  const filter = {};
  if (status && status !== "all") filter.status = status;
  return JobApplication.find(filter).sort({ createdAt: -1 }).lean();
}

export async function updateAdminApplication(id, payload, actor, req) {
  const updates = {};
  if (["new", "reviewing", "shortlisted", "rejected", "hired"].includes(payload.status)) {
    updates.status = payload.status;
  }
  if (payload.notes !== undefined) {
    updates.notes = sanitizePlainText(payload.notes, 2000);
  }
  const doc = await JobApplication.findByIdAndUpdate(id, updates, { new: true });
  if (!doc) throw new AppError("Application not found", 404, "NOT_FOUND");
  await recordAuditLog({ actor, action: "application:update", entityType: "JobApplication", entityId: doc._id, req, after: { status: doc.status } });
  return doc;
}

// ---------- CONTACT ENQUIRIES ----------
export async function listAdminEnquiries({ status = "all", search = "" } = {}) {
  const filter = {};
  if (status && status !== "all") filter.status = status;
  if (search) {
    const rx = new RegExp(String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [{ name: rx }, { email: rx }, { subject: rx }, { referenceNumber: rx }];
  }
  return ContactMessage.find(filter).sort({ createdAt: -1 }).lean();
}

export async function updateAdminEnquiry(id, payload, actor, req) {
  const updates = {};
  if (["new", "read", "in_progress", "resolved", "closed"].includes(payload.status)) {
    updates.status = payload.status;
  }
  if (payload.adminResponse !== undefined) {
    updates.adminResponse = sanitizePlainText(payload.adminResponse, 2000);
    updates.respondedAt = new Date();
    updates.respondedBy = actor?._id || null;
  }
  const doc = await ContactMessage.findByIdAndUpdate(id, updates, { new: true });
  if (!doc) throw new AppError("Enquiry not found", 404, "NOT_FOUND");
  await recordAuditLog({ actor, action: "enquiry:update", entityType: "ContactMessage", entityId: doc._id, req, after: { status: doc.status } });
  return doc;
}

// ---------- PARTNERS / CLIENTS ----------
export async function listPublicPartners() {
  return Partner.find({ status: "published", isActive: true }).sort({ sortOrder: 1, name: 1 }).lean();
}

export async function listAdminPartners() {
  return Partner.find({}).sort({ sortOrder: 1, updatedAt: -1 }).lean();
}

export async function saveAdminPartner(id, payload, actor, req) {
  const name = sanitizePlainText(payload.name, 120);
  if (name.length < 2) throw new AppError("Partner/client name is required", 400, "VALIDATION_ERROR");
  if (!isSafeUrl(payload.logoUrl) || !isSafeUrl(payload.websiteUrl)) {
    throw new AppError("Invalid logo or website URL", 400, "VALIDATION_ERROR");
  }
  const data = {
    name,
    slug: toSlug(payload.slug || name, "partner"),
    category: ["client", "partner", "alliance", "collaboration"].includes(payload.category) ? payload.category : "partner",
    logoUrl: String(payload.logoUrl || "").trim(),
    description: sanitizePlainText(payload.description || "", 800),
    websiteUrl: String(payload.websiteUrl || "").trim(),
    status: payload.status === "published" ? "published" : "draft",
    isActive: payload.isActive !== false,
    sortOrder: Number(payload.sortOrder) || 0,
  };
  let doc;
  if (id) {
    doc = await Partner.findByIdAndUpdate(id, data, { new: true, runValidators: true });
    if (!doc) throw new AppError("Partner not found", 404, "NOT_FOUND");
  } else {
    doc = await Partner.create(data);
  }
  await recordAuditLog({ actor, action: id ? "partner:update" : "partner:create", entityType: "Partner", entityId: doc._id, req, after: { name: doc.name, status: doc.status } });
  return doc;
}

export async function deleteAdminPartner(id, actor, req) {
  const deleted = await Partner.findByIdAndDelete(id);
  if (!deleted) throw new AppError("Partner not found", 404, "NOT_FOUND");
  await recordAuditLog({ actor, action: "partner:delete", entityType: "Partner", entityId: id, req });
  return { deleted: true };
}

// ---------- TESTIMONIALS ----------
export async function listPublicTestimonials({ featuredOnly = false } = {}) {
  const filter = { status: "approved" };
  if (featuredOnly) filter.isFeatured = true;
  const rows = await Testimonial.find(filter).select("-__v").sort({ isFeatured: -1, sortOrder: 1, createdAt: -1 }).lean();
  return rows.map((row) => ({ ...row, avatarUrl: row.isAuthorized ? row.avatarUrl : "" }));
}

export async function listAdminTestimonials() {
  return Testimonial.find({}).sort({ sortOrder: 1, updatedAt: -1 }).lean();
}

export async function saveAdminTestimonial(id, payload, actor, req) {
  const customerName = sanitizePlainText(payload.customerName, 100);
  const quote = sanitizePlainText(payload.quote, 1200);
  if (customerName.length < 2 || quote.length < 10) {
    throw new AppError("Customer name and quote (min 10 chars) are required", 400, "VALIDATION_ERROR");
  }
  if (!isSafeUrl(payload.avatarUrl)) {
    throw new AppError("Invalid avatar URL", 400, "VALIDATION_ERROR");
  }
  const data = {
    customerName,
    roleOrCity: sanitizePlainText(payload.roleOrCity || "", 100),
    quote,
    story: sanitizePlainText(payload.story || "", 2500),
    rating: Math.min(5, Math.max(1, Number(payload.rating) || 5)),
    avatarUrl: String(payload.avatarUrl || "").trim(),
    isAuthorized: Boolean(payload.isAuthorized),
    isFeatured: Boolean(payload.isFeatured),
    status: ["draft", "pending", "approved", "rejected"].includes(payload.status) ? payload.status : "pending",
    sortOrder: Number(payload.sortOrder) || 0,
  };
  let doc;
  if (id) {
    doc = await Testimonial.findByIdAndUpdate(id, data, { new: true, runValidators: true });
    if (!doc) throw new AppError("Testimonial not found", 404, "NOT_FOUND");
  } else {
    doc = await Testimonial.create(data);
  }
  await recordAuditLog({ actor, action: id ? "testimonial:update" : "testimonial:create", entityType: "Testimonial", entityId: doc._id, req, after: { customerName: doc.customerName, status: doc.status } });
  return doc;
}

export async function deleteAdminTestimonial(id, actor, req) {
  const deleted = await Testimonial.findByIdAndDelete(id);
  if (!deleted) throw new AppError("Testimonial not found", 404, "NOT_FOUND");
  await recordAuditLog({ actor, action: "testimonial:delete", entityType: "Testimonial", entityId: id, req });
  return { deleted: true };
}

// ---------- MEDIA LIBRARY ----------
export function isCloudinaryConfigured() {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );
}

export async function listAdminMedia({ kind = "all" } = {}) {
  const filter = { isPrivate: false };
  if (kind && kind !== "all") filter.kind = kind;
  return MediaAsset.find(filter).sort({ createdAt: -1 }).lean();
}

export async function createAdminMedia(payload, actor, req) {
  const title = sanitizePlainText(payload.title, 140);
  if (!title) throw new AppError("Media title is required", 400, "VALIDATION_ERROR");
  const kind = ["image", "banner", "video", "document"].includes(payload.kind) ? payload.kind : "image";
  const alt = sanitizePlainText(payload.alt || title, 160);
  const url = String(payload.url || "").trim();

  if (payload.fileDataBase64 && payload.mimeType) {
    if (!PUBLIC_MEDIA_MIME_TYPES.has(payload.mimeType)) {
      throw new AppError("Unsupported media file type", 400, "VALIDATION_ERROR");
    }
    const clean = String(payload.fileDataBase64).replace(/^data:[^;]+;base64,/, "");
    const size = Buffer.byteLength(clean, "base64");
    if (size === 0 || size > MAX_MEDIA_BYTES) {
      throw new AppError("File must be under 3 MB", 400, "VALIDATION_ERROR");
    }

    if (isCloudinaryConfigured()) {
      const timestamp = Math.floor(Date.now() / 1000);
      const folder = "hunarloom/media";
      const signature = crypto
        .createHash("sha1")
        .update(`folder=${folder}&timestamp=${timestamp}${process.env.CLOUDINARY_API_SECRET}`)
        .digest("hex");
      const form = new URLSearchParams();
      form.append("file", `data:${payload.mimeType};base64,${clean}`);
      form.append("api_key", process.env.CLOUDINARY_API_KEY);
      form.append("timestamp", String(timestamp));
      form.append("folder", folder);
      form.append("signature", signature);
      const resp = await fetch(
        `https://api.cloudinary.com/v1_1/${process.env.CLOUDINARY_CLOUD_NAME}/auto/upload`,
        { method: "POST", body: form, signal: AbortSignal.timeout(20000) }
      );
      const uploaded = await resp.json();
      if (!resp.ok || !uploaded.secure_url) {
        throw new AppError("Cloudinary upload failed", 502, "UPLOAD_FAILED");
      }
      const asset = await MediaAsset.create({
        title,
        originalName: sanitizePlainText(payload.originalName || title, 140),
        mimeType: payload.mimeType,
        kind,
        size: uploaded.bytes || size,
        url: uploaded.secure_url,
        alt,
        storageProvider: "cloudinary",
        publicId: uploaded.public_id || "",
        isPrivate: false,
        uploadedBy: actor?._id || null,
      });
      await recordAuditLog({ actor, action: "media:upload", entityType: "MediaAsset", entityId: asset._id, req, after: { title, storageProvider: "cloudinary" } });
      return asset;
    }

    throw new AppError(
      "Cloudinary is not configured. Provide an HTTPS media URL or configure CLOUDINARY_* env vars.",
      400,
      "CLOUDINARY_UNCONFIGURED"
    );
  }

  if (!url || !isSafeUrl(url)) {
    throw new AppError("A valid http(s) or relative media URL is required", 400, "VALIDATION_ERROR");
  }

  const asset = await MediaAsset.create({
    title,
    originalName: sanitizePlainText(payload.originalName || title, 140),
    mimeType: sanitizePlainText(payload.mimeType || (kind === "video" ? "video/mp4" : "image/jpeg"), 80),
    kind,
    size: Math.max(0, Number(payload.size) || 0),
    url,
    alt,
    storageProvider: "external",
    isPrivate: false,
    uploadedBy: actor?._id || null,
  });
  await recordAuditLog({ actor, action: "media:create", entityType: "MediaAsset", entityId: asset._id, req, after: { title, url } });
  return asset;
}

export async function deleteAdminMedia(id, actor, req) {
  const asset = await MediaAsset.findOneAndDelete({ _id: id, isPrivate: false });
  if (!asset) throw new AppError("Media asset not found", 404, "NOT_FOUND");
  await recordAuditLog({ actor, action: "media:delete", entityType: "MediaAsset", entityId: id, req, before: { title: asset.title } });
  return { deleted: true };
}

export async function updateAdminMedia(id, payload, actor, req) {
  const title = sanitizePlainText(payload.title, 140);
  if (!title) throw new AppError("Media title is required", 400, "VALIDATION_ERROR");
  const asset = await MediaAsset.findOneAndUpdate(
    { _id: id, isPrivate: false },
    { $set: { title, alt: sanitizePlainText(payload.alt, 160) } },
    { returnDocument: "after", runValidators: true },
  );
  if (!asset) throw new AppError("Media asset not found", 404, "NOT_FOUND");
  await recordAuditLog({ actor, action: "media:update", entityType: "MediaAsset", entityId: id, req });
  return asset;
}

export async function getPrivateResumeForAdmin(id, actor, req) {
  const asset = await MediaAsset.findOne({ _id: id, isPrivate: true, kind: "resume" }).select("+dataBase64").lean();
  if (!asset || !asset.dataBase64) throw new AppError("Resume file not found", 404, "NOT_FOUND");
  await recordAuditLog({ actor, action: "resume:download", entityType: "MediaAsset", entityId: id, req });
  return asset;
}

// ---------- STRUCTURED CMS SETTINGS (about, navigation, seo, homepage) ----------
const DEFAULT_GROUP_VALUES = {
  about: {
    story: "",
    mission: "",
    vision: "",
    values: [],
    team: [],
    milestones: [],
    achievements: [],
    futureObjectives: [],
    status: "published",
  },
  navigation: {
    tagline: "Adult Craft Studio",
    headerLinks: [
      { label: "Shop", href: "/shop" },
      { label: "About", href: "/about" },
      { label: "Blog", href: "/blog" },
      { label: "Careers", href: "/careers" },
      { label: "Contact", href: "/contact" },
    ],
    footerLinks: [
      { label: "About Us", href: "/about" },
      { label: "Blog & Insights", href: "/blog" },
      { label: "Careers", href: "/careers" },
      { label: "Partners", href: "/partners" },
      { label: "Testimonials", href: "/testimonials" },
      { label: "FAQs", href: "/faq" },
      { label: "Contact Support", href: "/contact" },
      { label: "Shipping Policy", href: "/shipping" },
      { label: "Returns & Refunds", href: "/returns" },
      { label: "Cancellation Policy", href: "/cancellation" },
      { label: "Privacy Policy", href: "/privacy" },
      { label: "Terms of Service", href: "/terms" },
    ],
    socialLinks: [],
  },
  seo: {
    siteTitle: "Hunarloom | Adult DIY Craft Kits",
    metaDescription:
      "Modern DIY craft kits for adults—pottery, rug tufting, macramé, candle-making, and paint-by-numbers delivered across India.",
    ogImage: "/images/hero-studio.jpg",
    robotsIndex: true,
    canonicalBase: "https://www.hunarloom.cv",
  },
};

function cmsValues(group, values) {
  const text = (value) => typeof value === "string" ? sanitizePlainText(value, 4000) : "";
  const url = (value) => typeof value === "string" && isSafeUrl(value) ? value.trim() : "";
  const fields = (row, keys) => Object.fromEntries(keys.map((key) => [
    key, /Url$|^href$/.test(key) ? url(row?.[key]) : text(row?.[key]),
  ]));
  const list = (key, keys, allowText = false) => (Array.isArray(values[key]) ? values[key] : [])
    .slice(0, 100)
    .map((row) => typeof row === "string" && allowText ? text(row) : fields(row, keys));
  if (group === "about") {
    return {
      ...fields(values, ["story", "mission", "vision"]),
      values: list("values", ["title", "description"], true),
      team: list("team", ["name", "role", "bio", "photoUrl"]),
      milestones: list("milestones", ["year", "title", "description"]),
      achievements: list("achievements", ["title"], true),
      futureObjectives: list("futureObjectives", ["title"], true),
      status: values.status === "draft" ? "draft" : "published",
    };
  }
  if (group === "navigation") {
    return {
      tagline: text(values.tagline),
      ...Object.fromEntries(["headerLinks", "footerLinks", "socialLinks"].map((key) => [
        key, list(key, ["label", "href"]).filter((link) => link.label && link.href),
      ])),
    };
  }
  return {
    ...fields(values, ["siteTitle", "metaDescription"]),
    ogImage: url(values.ogImage),
    canonicalBase: /^https?:\/\//i.test(values.canonicalBase) ? url(values.canonicalBase) : "",
    robotsIndex: values.robotsIndex !== false,
  };
}

export async function getCmsGroup(group, { includeDraft = false } = {}) {
  if (!Object.hasOwn(DEFAULT_GROUP_VALUES, group)) {
    throw new AppError("Unknown CMS group", 404, "NOT_FOUND");
  }
  const doc = await Setting.findOne({ group }).lean();
  const values = cmsValues(group, { ...DEFAULT_GROUP_VALUES[group], ...doc?.values });
  if (!includeDraft && values.status === "draft") return DEFAULT_GROUP_VALUES[group];
  return values;
}

export async function saveCmsSettingGroup(group, payload, actor, req) {
  if (!Object.hasOwn(DEFAULT_GROUP_VALUES, group)) {
    throw new AppError("Unsupported CMS settings group", 400, "VALIDATION_ERROR");
  }
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new AppError("Expected a settings object", 400, "VALIDATION_ERROR");
  }
  const clean = cmsValues(group, payload);
  const updates = Object.fromEntries(Object.keys(clean).filter((key) => Object.hasOwn(payload, key))
    .map((key) => [`values.${key}`, clean[key]]));
  if (!Object.keys(updates).length) throw new AppError("No supported settings supplied", 400, "VALIDATION_ERROR");
  const doc = await Setting.findOneAndUpdate(
    { group },
    { $set: updates, $inc: { version: 1 } },
    { upsert: true, new: true }
  );
  await recordAuditLog({ actor, action: `cms_settings:${group}`, entityType: "Setting", entityId: doc._id, req });
  return doc;
}
