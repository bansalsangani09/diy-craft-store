import crypto from "node:crypto";
import Banner from "../models/Banner.js";
import Page from "../models/Page.js";
import Faq from "../models/Faq.js";
import Setting from "../models/Setting.js";
import Product from "../models/Product.js";
import Category from "../models/Category.js";
import Review from "../models/Review.js";
import BlogPost from "../models/BlogPost.js";
import Testimonial from "../models/Testimonial.js";
import ContactMessage from "../models/ContactMessage.js";
import NewsletterSubscriber from "../models/NewsletterSubscriber.js";
import AppError from "../utils/AppError.js";
import { sanitizePlainText, sanitizeRichHtml } from "../utils/sanitize.js";

export async function getHomeContent() {
  const now = new Date();
  const [banners, homepageSetting, store, categories, featured, bestsellers, newArrivals, reviews, latestBlogs, testimonials] =
    await Promise.all([
      Banner.find({
        isActive: true,
        $and: [
          { $or: [{ startsAt: null }, { startsAt: { $lte: now } }] },
          { $or: [{ endsAt: null }, { endsAt: { $gte: now } }] },
        ],
      })
        .sort({ sortOrder: 1 })
        .limit(5)
        .lean(),
      Setting.findOne({ group: "homepage" }).lean(),
      Setting.findOne({group:"store"}).lean(),
      Category.find({ isActive: true, deletedAt: null }).sort({ displayOrder: 1 }).lean(),
      Product.find({ isActive: true, status: "published", isFeatured: true }).limit(8).lean(),
      Product.find({ isActive: true, status: "published", isBestSeller: true }).limit(4).lean(),
      Product.find({ isActive: true, status: "published", isNewArrival: true }).limit(4).lean(),
      Review.find({ status: "approved", deletedAt: null })
        .sort({ createdAt: -1 })
        .limit(3)
        .populate("product", "name slug")
        .lean(),
      BlogPost.find({ status: "published" })
        .sort({ isFeatured: -1, sortOrder: 1, publishedAt: -1 })
        .limit(3)
        .select("-content")
        .lean(),
      Testimonial.find({ status: "approved", isFeatured: true })
        .sort({ sortOrder: 1, createdAt: -1 })
        .limit(3)
        .lean(),
    ]);

  return {
    store: {displayName:store?.values.displayName, supportEmail:store?.values.supportEmail, supportPhone:store?.values.supportPhone, workingHours:store?.values.workingHours},
    announcement: homepageSetting?.values?.announcement || null,
    companyIntro: homepageSetting?.values?.companyIntro || null,
    banners,
    sections: homepageSetting?.values?.sections || [],
    categories,
    featured,
    bestsellers,
    newArrivals,
    reviews,
    latestBlogs,
    testimonials: testimonials.map((row) => ({ ...row, avatarUrl: row.isAuthorized ? row.avatarUrl : "" })),
  };
}

export async function getPublishedPage(slug) {
  const page = await Page.findOne({ slug: String(slug).toLowerCase(), status: "published" }).lean();
  if (!page) throw new AppError("Page not found", 404, "NOT_FOUND");
  return { ...page, body: sanitizeRichHtml(page.body), revisions: undefined, authorId: undefined, approvedBy: undefined };
}

export async function listPublicFaqs(group = null) {
  const filter = { isActive: true };
  if (group) filter.group = group;
  return Faq.find(filter).sort({ group: 1, sortOrder: 1 }).lean();
}

export async function getSearchSuggestions(rawQ = "") {
  const q = String(rawQ || "").trim().slice(0, 100);
  if (q.length < 2) return { products: [], categories: [] };
  const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");

  const [products, categories] = await Promise.all([
    Product.find({
      isActive: true,
      status: "published",
      $or: [{ name: regex }, { tags: regex }, { categoryLabel: regex }],
    })
      .select("name slug price salePrice images categoryLabel")
      .limit(6)
      .lean(),
    Category.find({ isActive: true, deletedAt: null, name: regex })
      .select("name slug shortName image")
      .limit(3)
      .lean(),
  ]);

  return { products, categories };
}

export async function submitContactMessage(payload, req) {
  const name = sanitizePlainText(payload.name, 80);
  const email = String(payload.email || "").toLowerCase().trim();
  const subject = sanitizePlainText(payload.subject, 120);
  const message = sanitizePlainText(payload.message, 2000);

  if (name.length < 2 || !/^\S+@\S+\.\S+$/.test(email) || subject.length < 3 || message.length < 10) {
    throw new AppError("Please fill all required contact fields properly", 400, "VALIDATION_ERROR");
  }

  const referenceNumber = `MSG-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
  return ContactMessage.create({
    referenceNumber,
    name,
    email,
    phone: sanitizePlainText(payload.phone || "", 20),
    subject,
    message,
    orderNumber: sanitizePlainText(payload.orderNumber || "", 30),
    userId: req.user?._id || null,
    ip: req.ip || "",
  });
}

export async function subscribeNewsletter(email) {
  const clean = String(email || "").toLowerCase().trim();
  if (!/^\S+@\S+\.\S+$/.test(clean) || clean.length > 254) {
    throw new AppError("Enter a valid email address", 400, "VALIDATION_ERROR");
  }
  await NewsletterSubscriber.findOneAndUpdate(
    { email: clean },
    { email: clean, isActive: true },
    { upsert: true }
  );
  return { subscribed: true };
}

// Admin CMS helpers
export async function listAllBanners() {
  return Banner.find().sort({ sortOrder: 1, createdAt: -1 });
}

export async function saveBanner(id, data) {
  if (id) {
    const banner = await Banner.findByIdAndUpdate(id, data, { new: true, runValidators: true });
    if (!banner) throw new AppError("Banner not found", 404, "NOT_FOUND");
    return banner;
  }
  return Banner.create(data);
}

export async function deleteBanner(id) {
  const banner = await Banner.findByIdAndDelete(id);
  if (!banner) throw new AppError("Banner not found", 404, "NOT_FOUND");
}

export async function listAllPages() {
  return Page.find().sort({ updatedAt: -1 });
}

export async function savePage(id, data, adminId, canApprove = false) {
  const cleanBody = sanitizeRichHtml(data.body || "");
  const { approvalStatus, approvedBy, approvedAt, lastReviewedAt, revisions, ...content } = data;
  if (id) {
    const page = await Page.findById(id);
    if (!page) throw new AppError("Page not found", 404, "NOT_FOUND");
    page.revisions.push({ body: page.body, at: new Date(), adminId });
    page.revisions = page.revisions.slice(-10);
    const nextApproval = canApprove && approvalStatus
      ? approvalStatus
      : page.body !== cleanBody || page.title !== content.title ? "pending_approval" : page.approvalStatus;
    if (nextApproval !== page.approvalStatus || (canApprove && nextApproval === "approved" && page.body !== cleanBody)) {
      page.approvalStatus = nextApproval;
      page.approvedBy = nextApproval === "approved" ? adminId : null;
      page.approvedAt = nextApproval === "approved" ? new Date() : null;
      page.lastReviewedAt = canApprove ? new Date() : null;
    }
    Object.assign(page, { ...content, body: cleanBody, authorId: adminId });
    await page.save();
    return page;
  }
  const approved = canApprove && approvalStatus === "approved";
  return Page.create({
    ...content, body: cleanBody, authorId: adminId,
    approvalStatus: canApprove ? approvalStatus : "draft",
    approvedBy: approved ? adminId : null,
    approvedAt: approved ? new Date() : null,
    lastReviewedAt: approved ? new Date() : null,
  });
}

export async function deletePage(id) {
  const page = await Page.findByIdAndDelete(id);
  if (!page) throw new AppError("Page not found", 404, "NOT_FOUND");
}

export function listAllFaqs() {
  return Faq.find().sort({ group: 1, sortOrder: 1 });
}

export async function saveFaq(id, data) {
  if (id) {
    const faq = await Faq.findByIdAndUpdate(id, data, { new: true, runValidators: true });
    if (!faq) throw new AppError("FAQ not found", 404, "NOT_FOUND");
    return faq;
  }
  return Faq.create(data);
}

export async function deleteFaq(id) {
  const faq = await Faq.findByIdAndDelete(id);
  if (!faq) throw new AppError("FAQ not found", 404, "NOT_FOUND");
}
