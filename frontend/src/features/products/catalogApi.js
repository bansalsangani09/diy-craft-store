import { brandedCopy } from "@/services/branding";
const API_BASE = typeof window === "undefined"
  ? (process.env.BACKEND_ORIGIN?.replace(/\/$/, "") || (process.env.VERCEL ? "https://diy-craft-store.onrender.com" : "http://localhost:5000")) + "/api"
  : "/api";

async function safeGet(path) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || payload.success === false) {
    throw new Error(payload.message || "API request failed");
  }
  return payload;
}

export async function fetchHome() {
  try {
    const home = (await safeGet("/cms/home")).data;
    return { ...home, store: brandedCopy(home.store), banners: brandedCopy(home.banners), announcement: brandedCopy(home.announcement) };
  } catch { return {}; }
}

export async function fetchFaqs() {
  try {
    const result = await safeGet("/cms/faqs");
    return Array.isArray(result.data) ? brandedCopy(result.data) : [];
  } catch {
    return [];
  }
}

export async function fetchCmsGroup(group) {
  try {
    const result = await safeGet(`/cms/settings/${encodeURIComponent(group)}`);
    return result.data ? brandedCopy(result.data) : null;
  } catch {
    return null;
  }
}

export async function fetchBlogs(params = {}) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "" && v !== "all") qs.set(k, String(v));
  });
  try {
    const result = await safeGet(`/cms/blogs${qs.toString() ? `?${qs.toString()}` : ""}`);
    return result.data || { items: [], categories: [], pagination: { page: 1, total: 0, totalPages: 1 } };
  } catch {
    return { items: [], categories: [], pagination: { page: 1, total: 0, totalPages: 1 } };
  }
}

export async function fetchBlogBySlug(slug) {
  try {
    const result = await safeGet(`/cms/blogs/${encodeURIComponent(slug)}`);
    return result.data || null;
  } catch {
    return null;
  }
}

export async function fetchJobs() {
  try {
    const result = await safeGet("/cms/jobs");
    return Array.isArray(result.data) ? result.data : [];
  } catch {
    return [];
  }
}

export async function fetchPartners() {
  try {
    const result = await safeGet("/cms/partners");
    return Array.isArray(result.data) ? result.data : [];
  } catch {
    return [];
  }
}

export async function fetchTestimonials(featured = false) {
  try {
    const result = await safeGet(`/cms/testimonials${featured ? "?featured=true" : ""}`);
    return Array.isArray(result.data) ? result.data : [];
  } catch {
    return [];
  }
}

export async function fetchCategories() {
  try {
    const result = await safeGet("/categories");
    if (Array.isArray(result.data) && result.data.length > 0) {
      return result.data;
    }
  } catch {
    return [];
  }
  return [];
}

export async function fetchProducts(params = {}) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "" && value !== "all") {
      qs.set(key, String(value));
    }
  });

  try {
    const result = await safeGet(`/products${qs.toString() ? `?${qs.toString()}` : ""}`);
    return {
      products: result.data || [],
      pagination: result.pagination || {
        page: 1,
        limit: 12,
        total: (result.data || []).length,
        totalPages: 1,
      },
      source: "api",
    };
  } catch {
    return { products: [], pagination: { page: 1, total: 0, totalPages: 1 }, source: "offline" };
  }
}

export async function fetchProductBySlug(slug) {
  try {
    const result = await safeGet(`/products/${encodeURIComponent(slug)}`);
    if (result.data) return result.data;
  } catch {
    return null;
  }
  return null;
}

export async function fetchRelatedProducts(slug, category, limit = 4) {
  try {
    const { products } = await fetchProducts({ category, limit: limit + 1 });
    const sameCategory = products.filter((item) => item.slug !== slug);
    if (sameCategory.length >= limit) {
      return sameCategory.slice(0, limit);
    }
    const { products: all } = await fetchProducts({ limit: limit + 2 });
    const extras = all.filter(
      (item) => item.slug !== slug && !sameCategory.some((c) => c.slug === item.slug)
    );
    return [...sameCategory, ...extras].slice(0, limit);
  } catch {
    return [];
  }
}

export async function fetchProductReviews(productId) {
  if (!productId || !/^[a-f0-9]{24}$/i.test(String(productId))) {
    return { reviews: [], pagination: { page: 1, limit: 10, total: 0, totalPages: 1 } };
  }
  try {
    const result = await safeGet(`/reviews/product/${productId}`);
    return {
      reviews: result.data || [],
      pagination: result.pagination || { page: 1, limit: 10, total: 0, totalPages: 1 },
    };
  } catch {
    return { reviews: [], pagination: { page: 1, limit: 10, total: 0, totalPages: 1 } };
  }
}
