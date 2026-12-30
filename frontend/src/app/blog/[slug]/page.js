import Link from "next/link";
import { notFound } from "next/navigation";
import { fetchBlogBySlug } from "@/features/products/catalogApi";

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const post = await fetchBlogBySlug(slug);
  if (!post) return { title: "Article Not Found | Hunarloom" };
  return {
    title: post.seo?.title || `${post.title} | Hunarloom`,
    description: post.seo?.description || post.excerpt || "",
  };
}

export default async function BlogDetailPage({ params }) {
  const { slug } = await params;
  const post = await fetchBlogBySlug(slug);
  if (!post) notFound();

  return (
    <main className="mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:px-8">
      <Link href="/blog" className="text-xs font-semibold uppercase tracking-wider text-clay hover:text-espresso">
        ← Back to Blog
      </Link>
      <header className="mt-4">
        <div className="flex flex-wrap items-center gap-2 text-xs text-charcoal">
          <span className="rounded-full bg-clay-soft px-3 py-1 font-semibold uppercase tracking-wider text-clay-dark">
            {post.category}
          </span>
          {post.publishedAt && (
            <span>{new Date(post.publishedAt).toLocaleDateString("en-IN")}</span>
          )}
          <span>•</span>
          <span>By {post.authorName || "Hunarloom Editorial"}</span>
        </div>
        <h1 className="mt-3 font-serif text-3xl font-semibold text-espresso sm:text-4xl">
          {post.title}
        </h1>
        {post.excerpt && <p className="mt-3 text-base text-charcoal">{post.excerpt}</p>}
      </header>

      {post.featuredImage?.url && (
        <div className="mt-8 overflow-hidden rounded-3xl border border-sand bg-oat">
          <img
            src={post.featuredImage.url}
            alt={post.featuredImage.alt || post.title}
            className="max-h-[460px] w-full object-cover"
          />
        </div>
      )}

      <article
        className="mt-8 space-y-4 whitespace-pre-line text-base leading-relaxed text-espresso"
        dangerouslySetInnerHTML={{ __html: post.content }}
      />

      {post.tags?.length > 0 && (
        <div className="mt-10 flex flex-wrap gap-2 border-t border-sand pt-6">
          {post.tags.map((tag) => (
            <span key={tag} className="rounded-full bg-oat px-3 py-1 text-xs font-medium text-espresso">
              #{tag}
            </span>
          ))}
        </div>
      )}
    </main>
  );
}
