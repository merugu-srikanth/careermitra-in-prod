"use client";

import { useState, useEffect, useCallback, useRef, useMemo, Fragment } from "react";
import Link from "next/link";
import { useRouter, useParams, useSearchParams, usePathname } from "next/navigation";
import DOMPurify from "isomorphic-dompurify";
import SEO from "../../components/SEO";
import { generateCollectionPageSchema, generateItemListSchema } from "../../utils/schemaHelpers";
import blogFallback from "../../assets/blog-sample.png";
import { useBlogs } from "../../context/BlogContext";
import NotFoundPage from "../../components/NotFoundPage";
import ListAd from "../Ads/ListAd";
import ContentAd from "../Ads/ContentAd";
import { splitForAds } from "../Ads/adContent";

const API_BASE = "https://careermitra.in/api";
const PAGE_SIZE = 9;

const stripHtmlTags = (html) =>
  html ? html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 300) : "";

const sanitizeHtml = (html) => {
  if (!html) return "";
  return DOMPurify.sanitize(html, { ADD_ATTR: ["target", "rel"] })
    .replace(/<a /g, '<a target="_blank" rel="noopener noreferrer" ')
    .replace(/<table([^>]*)>/gi, '<div class="table-responsive"><table$1>')
    .replace(/<\/table>/gi, "</table></div>");
};

/* ── Helpers ── */
const toSlug = (name = "", apiSlug = "") =>
  apiSlug || String(name).toLowerCase().trim().replace(/[^a-z0-9\s-]/g, "").replace(/\s+/g, "-").replace(/-+/g, "-");

function buildArticleUrl(article) {
  const tree = article.categoryTree?.[0];
  if (!tree) return `/${article.slug}`;
  const parentSlug = toSlug(tree.parent?.name, tree.parent?.slug);
  const child = tree.children?.find(c => c.id === article.primary_category?._id);
  if (child) {
    const childSlug = toSlug(child.name, child.slug);
    return `/${parentSlug}/${childSlug}/${article.slug}`;
  }
  return `/${parentSlug}/${article.slug}`;
}

function getCategoryBreadcrumb(article) {
  const tree = article.categoryTree?.[0];
  if (!tree) return article.primary_category?.name || "";
  const child = tree.children?.find(c => c.id === article.primary_category?._id);
  return child ? `${tree.parent.name} › ${child.name}` : tree.parent.name;
}

const fmtDateTime = (d) =>
  d ? new Date(d).toLocaleString("en-IN", {
    day: "numeric", month: "short", year: "numeric",
    hour: "numeric", minute: "2-digit", hour12: true,
  }) : "";

const isSameDay = (a, b) =>
  !a || !b || new Date(a).toDateString() === new Date(b).toDateString();

const fmtViews = (n) =>
  !n ? null : n >= 1000 ? `${(n / 1000).toFixed(1)}K` : String(n);

/* ── Card Skeleton ── */
export const CardSkeleton = () => (
  <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden animate-pulse">
    <div className="h-48 bg-gray-200" />
    <div className="p-5 space-y-3">
      <div className="h-3 w-24 bg-gray-200 rounded-full" />
      <div className="h-5 bg-gray-200 rounded-full" />
      <div className="h-5 w-3/4 bg-gray-200 rounded-full" />
      <div className="h-3 w-1/2 bg-gray-200 rounded-full" />
    </div>
  </div>
);

/* ── Article Card ── */
const ArticleCard = ({ article }) => {
  const breadcrumb = getCategoryBreadcrumb(article);
  const createdAt = article.published_at || article.createdAt;
  // last_updated_at only — never article.updatedAt, which is Mongoose's
  // always-present auto-timestamp and would ignore the admin's
  // "Show on public article" (show_updated_date) toggle entirely.
  const updatedAt = article.last_updated_at || null;
  // Only show "Updated" when it's genuinely later than the publish date —
  // stale/imported last_updated_at values can predate published_at, which
  // would otherwise render as a nonsensical "Updated" time before "Published".
  const showUpdated = Boolean(updatedAt) && new Date(updatedAt).getTime() > new Date(createdAt).getTime() && !isSameDay(createdAt, updatedAt);
  const views = fmtViews(article.views);

  return (
    <Link href={buildArticleUrl(article)} className="group block h-full">
      <article className="bg-white rounded-2xl border border-gray-100 overflow-hidden hover:border-orange-200 hover:shadow-lg hover:shadow-orange-50 hover:-translate-y-1 transition-all duration-300 flex flex-col h-full">
        <div className="relative overflow-hidden h-48 shrink-0">
          <img
            src={article.featured_image || blogFallback}
            alt={article.image_alt_text || article.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            loading="lazy"
            onError={(e) => { e.target.onerror = null; e.target.src = blogFallback; }}
          />
        </div>

        <div className="p-5 flex-1 flex flex-col gap-2">
          <h2 className="text-base font-bold text-gray-900 leading-snug line-clamp-2 group-hover:text-orange-500 transition-colors">
            {article.title}
          </h2>

          {article.short_description && (
            <p className="text-sm text-gray-500 line-clamp-2 flex-1">{article.short_description}</p>
          )}

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-3 border-t border-gray-50 text-[11px] text-gray-400 mt-auto">
            <span className="flex items-center gap-1.5 shrink-0">
              {article.author?.avatar_url ? (
                <img
                  src={article.author.avatar_url}
                  alt={article.author.author_name}
                  className="w-5 h-5 rounded-full object-cover"
                  onError={(e) => { e.target.style.display = "none"; }}
                />
              ) : (
                <span className="w-5 h-5 rounded-full bg-orange-100 flex items-center justify-center text-[9px] font-bold text-orange-500">
                  {(article.author?.author_name || "C")[0].toUpperCase()}
                </span>
              )}
              {article.author?.author_name || "Career Mitra"}
            </span>

            <span className="shrink-0">{fmtDateTime(createdAt)}</span>

            {showUpdated && (
              <>
                <span className="text-gray-300 select-none shrink-0">·</span>
                <span className="shrink-0 text-orange-500 font-medium">Updated {fmtDateTime(updatedAt)}</span>
              </>
            )}

            {breadcrumb && (
              <>
                <span className="text-gray-300 select-none shrink-0">·</span>
                <span className="text-[10px] font-bold text-orange-500 uppercase tracking-wider truncate max-w-[120px] sm:max-w-none" title={breadcrumb}>{breadcrumb}</span>
              </>
            )}
          </div>
        </div>
      </article>
    </Link>
  );
};

/* ── Main Page ── */
// initialFilterData — when the server (page.js) already fetched
// /api/blogs/filters, it's passed in here so the category name + long-form
// description render on the very first pass (SSR included) instead of
// waiting on a client-side fetch after mount.
// initialArticles — same idea, for this category's article list. The visible
// grid still uses the live useBlogs() context (so client-side filter/search/
// load-more keep working exactly as before), but the CollectionPage/ItemList
// structured data uses initialArticles until useBlogs() catches up, so a
// crawler that never waits for that client fetch still sees a populated,
// valid schema instead of racing it.
export default function ArticleList({ initialFilterData = null, initialArticles = null }) {
  // pathChild comes from /:parentSlug/:childSlug route
  // pathSlug comes from /:parentSlug/:slug route (via TwoSegmentResolver when type=category)
  const params = useParams();
  const { parentSlug: pathParent, childSlug: pathChild, slug: pathSlug } = params;
  const searchParams = useSearchParams();
  const router = useRouter();
  const navigate = (to, options) => { if (options?.replace) { router.replace(to); } else { router.push(to); } };

  // Path-based routing takes priority over query params
  const isPathBased = !!pathParent;
  const parentSlugParam = pathParent || searchParams.get("parent") || "";
  const childSlugParam = pathChild || pathSlug || searchParams.get("child") || "";

  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [filterData, setFilterData] = useState(initialFilterData); // null = not yet loaded
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const debounceRef = useRef(null);

  const { blogs: allArticles, loading: contextLoading, error: contextError } = useBlogs();

  const hasLoadedContext = !contextLoading && allArticles && allArticles.length > 0;
  const isDefaultCategoryView = !search && !searchParams.get("search");

  const error = contextError;

  /* ── Load filter options once — skipped when the server already provided them ── */
  useEffect(() => {
    if (initialFilterData) return;
    fetch("https://careermitra.in/api/blogs/filters")
      .then(r => r.json())
      .then(data => {
        const d = data.data || data;
        setFilterData({ parents: d.parents || [], children: d.children || [] });
      })
      .catch(() => setFilterData({ parents: [], children: [] }));
  }, [initialFilterData]);

  /* ── Resolve URL slugs → category IDs (safe when filterData is null) ── */
  const parentId = filterData ? (filterData.parents.find(p => toSlug(p.name, p.slug) === parentSlugParam)?.id || "") : "";
  const childId = filterData ? (filterData.children.find(c => toSlug(c.name, c.slug) === childSlugParam)?.id || "") : "";

  const articles = useMemo(() => {
    // If context hasn't loaded yet (SSR or initial client paint) and we have initialArticles from server:
    if (!hasLoadedContext && initialArticles && initialArticles.length > 0 && isDefaultCategoryView) {
      return initialArticles;
    }

    if (contextLoading || filterData === null) {
      return initialArticles && initialArticles.length > 0 ? initialArticles : [];
    }

    let list = [...allArticles];

    if (childSlugParam) {
      const childCat = filterData.children.find(c => toSlug(c.name, c.slug) === childSlugParam);
      if (childCat) {
        // Check every category assigned to the article, not just primary_category —
        // an article tagged with 2+ categories must show up under all of them.
        list = list.filter(a => (a.categories || []).some(c => (c?._id || c?.id) === childCat.id));
      }
    } else if (parentSlugParam && parentSlugParam !== "articles") {
      const parentCat = filterData.parents.find(p => toSlug(p.name, p.slug) === parentSlugParam);
      if (parentCat) {
        const childIdsUnderParent = new Set(
          filterData.children.filter(c => c.parent_id === parentCat.id).map(c => c.id)
        );
        list = list.filter(a =>
          (a.categories || []).some(c => {
            const cid = c?._id || c?.id;
            return cid === parentCat.id || childIdsUnderParent.has(cid);
          })
        );
      }
    } else {
      const s = searchParams.get("search");
      if (s) {
        const q = s.toLowerCase().trim();
        list = list.filter(
          (a) =>
            String(a.title || "").toLowerCase().includes(q) ||
            String(a.short_description || "").toLowerCase().includes(q)
        );
      }
    }
    return list;
  }, [allArticles, parentSlugParam, childSlugParam, searchParams, filterData, contextLoading, initialArticles, hasLoadedContext, isDefaultCategoryView, search]);

  const loading = (articles.length > 0 || (initialArticles && initialArticles.length > 0))
    ? false
    : (contextLoading || filterData === null);

  const total = articles.length;

  /* ── Reset "Load More" pagination whenever the filtered list changes ── */
  const filterKey = `${parentSlugParam}|${childSlugParam}|${searchParams.toString()}`;
  const [prevFilterKey, setPrevFilterKey] = useState(filterKey);
  if (filterKey !== prevFilterKey) {
    setPrevFilterKey(filterKey);
    setVisibleCount(PAGE_SIZE);
  }

  const visibleArticles = articles.slice(0, visibleCount);
  const hasMore = visibleCount < total;
  const handleLoadMore = () => setVisibleCount((c) => c + PAGE_SIZE);

  /* ── Filter handlers ── */
  const apply = useCallback((key, value) => {
    const next = new URLSearchParams(window.location.search);
    if (value) next.set(key, value);
    else next.delete(key);
    router.replace(`${window.location.pathname}?${next.toString()}`, { scroll: false });
  }, [router]);

  const handleSearch = (val) => {
    setSearch(val);
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      if (isPathBased) navigate(`/articles?search=${encodeURIComponent(val.trim())}`);
      else apply("search", val.trim());
    }, 400);
  };

  const handleParent = (id) => {
    if (!id) { navigate("/government-jobs"); return; }
    const parent = filterData?.parents.find(p => p.id === id);
    const slug = parent ? toSlug(parent.name, parent.slug) : id;
    navigate(`/${slug}`);
  };

  const handleChild = (id) => {
    if (!id) { navigate(parentSlugParam ? `/${parentSlugParam}` : "/articles"); return; }
    const child = filterData?.children.find(c => c.id === id);
    const slug = child ? toSlug(child.name, child.slug) : id;
    navigate(`/${parentSlugParam}/${slug}`);
  };

  const clearAll = () => {
    clearTimeout(debounceRef.current);
    setSearch("");
    navigate("/articles");
  };

  const hasFilter = !!(searchParams.get("search") || parentSlugParam || childSlugParam);
  const visibleChildren = parentId && filterData
    ? filterData.children.filter(c => c.parent_id === parentId)
    : (filterData?.children || []);

  const activeParent = filterData ? filterData.parents.find(p => p.id === parentId) : null;
  const activeChild = filterData ? filterData.children.find(c => c.id === childId) : null;
  const seoTitle = activeChild?.name
    ? `${activeChild.name} Government Jobs | Careermitra`
    : activeParent?.name
      ? `${activeParent.name} Government Jobs | Careermitra`
      : "Government Jobs | Careermitra";

  const articleListSchemas = useMemo(() => {
    // Prefer the live, client-filtered list once useBlogs() has loaded; until
    // then, fall back to the server-fetched initial batch so structured data
    // is present on the very first render instead of racing a client fetch.
    const schemaArticles = (articles && articles.length > 0) ? articles : (initialArticles || []);
    if (!schemaArticles || schemaArticles.length === 0) return [];

    const collectionSchema = generateCollectionPageSchema({
      name: seoTitle,
      description: activeChild?.description
        ? stripHtmlTags(activeChild.description)
        : activeParent?.description
          ? stripHtmlTags(activeParent.description)
          : "Latest job notifications, government jobs, UPSC, SSC articles and career guides on Careermitra.",
      url: "/government-jobs"
    });

    const itemListItems = schemaArticles.slice(0, 20).map((art) => ({
      item: {
        title: art.title,
        description: art.meta_description || art.short_description || art.content?.substring(0, 150),
        image: art.featured_image,
        publishedAt: art.published_at || art.created_at,
        url: `https://careermitra.in${buildArticleUrl(art)}`,
        authorName: art.author?.author_name || art.author_name || "Career Mitra"
      }
    }));

    const itemListSchema = generateItemListSchema(itemListItems);

    return [collectionSchema, itemListSchema].filter(Boolean);
  }, [articles, initialArticles, seoTitle, activeChild, activeParent]);

  if (filterData) {
    if (parentSlugParam && parentSlugParam !== "articles" && !parentId) {
      return <NotFoundPage />;
    }
    if (childSlugParam && !childId) {
      return <NotFoundPage />;
    }
  }

  return (
    <>
      <SEO
        url={`https://careermitra.in${childSlugParam ? `/${parentSlugParam}/${childSlugParam}` : (parentSlugParam ? `/${parentSlugParam}` : "/government-jobs")}`}
        schema={articleListSchemas}
      />

      <style>{`
        .cat-prose h1,.cat-prose h2,.cat-prose h3,.cat-prose h4{font-weight:700;color:#111827;line-height:1.3;margin:0.8em 0 0.4em}
        .cat-prose h1{font-size:clamp(1.1rem,2.5vw,1.35rem)}
        .cat-prose h2{font-size:clamp(1.05rem,2.2vw,1.2rem)}
        .cat-prose h3{font-size:clamp(1rem,2vw,1.1rem)}
        .cat-prose p{margin:0 0 0.8em;color:#4b5563;line-height:1.75;text-align:justify}
        .cat-prose ul,.cat-prose ol{padding-left:1.4em;margin:0 0 0.8em;color:#4b5563}
        .cat-prose li{margin-bottom:0.3em;line-height:1.65}
        .cat-prose a{color:#f97316;text-decoration:underline;font-weight:600;word-break:break-word}
        .cat-prose a:hover{color:#ea580c}
        .cat-prose strong{font-weight:700;color:#111827}
        .cat-prose .table-responsive{width:100%;overflow-x:auto;margin:0.8em 0;border:1px solid #f3f4f6;border-radius:0.75rem;display:block;max-width:100%}
        .cat-prose table{width:100%;border-collapse:collapse;margin:0;font-size:0.9em;display:table}
        .cat-prose th,.cat-prose th *,.cat-prose tr:first-child td,.cat-prose tr:first-child td *{background:#f97316!important;color:#fff!important;font-weight:800!important;padding:0.5em 0.75em;text-align:left;white-space:nowrap;border-right:1px solid rgba(255,255,255,0.25)}
        .cat-prose td{padding:0.5em 0.75em;border-bottom:1px solid #f3f4f6;border-right:1px solid #f3f4f6;color:#4b5563;line-height:1.5;vertical-align:top}
        .cat-prose th:last-child,.cat-prose td:last-child{border-right:none}
        .cat-prose tr:nth-child(even) td{background:#fafafa}
        .cat-prose tr:hover td{background:#fff7ed}
        .cat-prose img{max-width:100%!important;height:auto!important;border-radius:10px;margin:0.4em 0;display:block}
        .cat-prose *{max-width:100%;box-sizing:border-box}
      `}</style>

      <div className="min-h-screen bg-gray-50 pt-20">

        {/* ── Page Header ── */}
        <div className="bg-white border-b border-gray-100">
          <div className="mx-auto w-full px-4 md:px-15 py-8">
            {/* Breadcrumb */}
            <nav className="flex items-center gap-1.5 text-xs text-gray-400 mb-3 flex-wrap">
              <Link href="/" className="hover:text-orange-500 transition-colors">Home</Link>
              {activeParent ? (
                <>
                  <span>›</span>
                  <Link href={`/${parentSlugParam}`} className="hover:text-orange-500 transition-colors">{activeParent.name}</Link>
                </>
              ) : (
                <>
                  <span>›</span>
                  <span className="text-orange-500 font-semibold">Government Jobs</span>
                </>
              )}
              {activeChild && (
                <>
                  <span>›</span>
                  <span className="text-orange-500 font-semibold">{activeChild.name}</span>
                </>
              )}
            </nav>
            <h1 className="text-3xl font-black text-gray-900 mb-1">
              {activeChild?.name || activeParent?.name || "Government Jobs"}
            </h1>
            {/* <p className="text-sm text-gray-400">
              {loading ? "Loading…" : `${total} article${total !== 1 ? "s" : ""}`}
            </p> */}
          </div>
        </div>

        {/* ── Filter Bar ── */}
        <div className="bg-white border-b border-gray-100 sticky top-[64px] z-30 shadow-sm">
          <div className="mx-auto w-full px-4 md:px-15 py-3 flex flex-col sm:flex-row gap-3">

            {/* Search */}
            <div className="relative flex-1">
              <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                type="text"
                value={search}
                onChange={e => handleSearch(e.target.value)}
                placeholder="Search Government Jobs…"
                className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100 bg-white"
              />
            </div>

            {/* Parent Category */}
            <select
              value={parentId}
              onChange={e => handleParent(e.target.value)}
              className="px-4 py-2.5 rounded-xl border border-gray-200 text-sm text-gray-700 focus:outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100 bg-white min-w-[160px]"
            >
              <option value="">All Government Jobs</option>
              {(filterData?.parents || []).map(p => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>

            {/* Sub-Category — only when the chosen category has any */}
            {visibleChildren.length > 0 && (
              <select
                value={childId}
                onChange={e => handleChild(e.target.value)}
                className="px-4 py-2.5 rounded-xl border border-gray-200 text-sm text-gray-700 focus:outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100 bg-white min-w-[160px]"
              >
                <option value="">Sub-Category</option>
                {visibleChildren.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            )}

          </div>
        </div>

        {/* ── Articles Grid ── */}
        <div className="mx-auto w-full px-4 md:px-15 py-8">
          {error ? (
            <div className="text-center py-16">
              <p className="text-gray-400 mb-4">{error}</p>
              <button onClick={clearAll} className="px-5 py-2 rounded-xl bg-orange-500 text-white text-sm font-bold hover:bg-orange-600 transition">
                Try Again
              </button>
            </div>
          ) : loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[...Array(9)].map((_, i) => <CardSkeleton key={i} />)}
            </div>
          ) : articles.length === 0 ? (
            <div className="text-center py-20">
              <div className="text-5xl mb-4">🔍</div>
              <h3 className="text-xl font-black text-gray-800 mb-2">No Government Jobs found</h3>
              <p className="text-gray-400 text-sm mb-6">No Government Jobs found for your search.</p>
              <button onClick={clearAll} className="px-5 py-2.5 rounded-xl bg-orange-500 text-white text-sm font-bold hover:bg-orange-600 transition">
                Clear Filters
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {visibleArticles.map(a => <ArticleCard key={a._id} article={a} />)}
              </div>
              {/* Ad above "Load More" — kept well clear of the button so nobody taps it by accident */}
              {visibleArticles.length >= 6 && <ListAd adKey={filterKey} className="mt-8 mb-10" />}
              {hasMore && (
                <div className="flex justify-center mt-8">
                  <button
                    onClick={handleLoadMore}
                    className="px-6 py-2.5 rounded-xl bg-orange-500 text-white text-sm font-bold hover:bg-orange-600 transition"
                  >
                    Load More
                  </button>
                </div>
              )}
            </>
          )}

          {(activeChild?.description || activeParent?.description) && (
            <div className="bg-white border border-gray-100 rounded-2xl px-5 py-6 sm:px-8 sm:py-8 mt-10">
              {/* Category text with an ad every ~200 words (never in the FAQs) */}
              <div className="cat-prose text-sm sm:text-base">
                {splitForAds(sanitizeHtml(activeChild?.description || activeParent?.description)).map((part, i, all) => (
                  <Fragment key={`${filterKey}-${i}`}>
                    <div style={{ display: "contents" }} dangerouslySetInnerHTML={{ __html: part }} />
                    {i < all.length - 1 && <ContentAd index={i} className="my-6" />}
                  </Fragment>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
