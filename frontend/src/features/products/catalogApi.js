import {
  ALL_KITS,
  CRAFT_CATEGORIES,
  getProductBySlug,
  getRelatedKits,
} from "@/features/products/sampleKits";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:5000/api";

async function safeGet(path) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    cache: "no-store",
    signal: AbortSignal.timeout(2500),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || payload.success === false) {
    throw new Error(payload.message || "API request failed");
  }
  return payload;
}

function filterAndSortFallback(params = {}) {
  const {
    category = "all",
    search = "",
    skillLevel = "all",
    sort = "featured",
    featured,
    bestSeller,
    newArrival,
    page = 1,
    limit = 12,
  } = params;

  const term = String(search || "").trim().toLowerCase();
  const filtered = ALL_KITS.filter((kit) => {
    if (!kit.isActive) return false;
    if (category && category !== "all" && kit.category !== category) return false;
    if (skillLevel && skillLevel !== "all" && kit.skillLevel !== skillLevel) return false;
    if (featured === "true" && !kit.isFeatured) return false;
    if (bestSeller === "true" && !kit.isBestSeller) return false;
    if (newArrival === "true" && !kit.isNewArrival) return false;

    if (term) {
      const haystack = [
        kit.name,
        kit.description,
        kit.categoryLabel,
        kit.skillLevel,
        ...(kit.kitContents || []),
      ]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(term)) return false;
    }
    return true;
  });

  const sorted = [...filtered];
  switch (sort) {
    case "best-sellers":
      sorted.sort(
        (a, b) => Number(b.isBestSeller) - Number(a.isBestSeller) || b.reviewCount - a.reviewCount
      );
      break;
    case "newest":
      sorted.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      break;
    case "price-asc":
      sorted.sort((a, b) => a.price - b.price);
      break;
    case "price-desc":
      sorted.sort((a, b) => b.price - a.price);
      break;
    case "rating":
      sorted.sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount);
      break;
    case "featured":
    default:
      sorted.sort(
        (a, b) => Number(b.isFeatured) - Number(a.isFeatured) || b.reviewCount - a.reviewCount
      );
      break;
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.max(1, Number(limit) || 12);
  const total = sorted.length;
  const start = (pageNum - 1) * limitNum;

  return {
    products: sorted.slice(start, start + limitNum),
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.max(1, Math.ceil(total / limitNum)),
    },
    source: "fallback",
  };
}

export async function fetchCategories() {
  try {
    const result = await safeGet("/categories");
    if (Array.isArray(result.data) && result.data.length > 0) {
      return result.data;
    }
  } catch {
    // Fallback to local starter catalog when backend is offline
  }
  return CRAFT_CATEGORIES;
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
    return filterAndSortFallback(params);
  }
}

export async function fetchProductBySlug(slug) {
  try {
    const result = await safeGet(`/products/${encodeURIComponent(slug)}`);
    if (result.data) return result.data;
  } catch {
    // Fallback to local starter catalog when backend is offline
  }
  return getProductBySlug(slug);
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
    return getRelatedKits(slug, category, limit);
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
