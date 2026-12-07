"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  FaVideo, FaImage, FaTag, FaRegClock,
  FaExternalLinkAlt, FaYoutube, FaSearch, FaChevronLeft, FaChevronRight
} from "react-icons/fa";
import CollegeCard from "./CollegeCard";
import ContentAd from "@/components/Ads/ContentAd";

import { generateWebPageSchema } from '@/utils/schemaHelpers';

/* ─── Config ──────────────────────────────────────────────── */
const API_BASE    = "https://careermitra.in/api/media";
const DEFAULT_LIMIT = 32;

const EVENTS_DOC_STYLES = `
.bl-article-doc {
  background: #f8fafc;
  border-radius: 24px;
  padding: 45px;
  margin-top: 64px;
  border: 1px solid #e2e8f0;
}
@media(max-width: 768px) {
  .bl-article-doc {
    padding: 28px 20px;
    border-radius: 16px;
    margin-top: 48px;
  }
}
.bl-doc-title {
  font-family: 'Poppins', sans-serif;
  font-size: clamp(1.6rem, 3.2vw, 2.5rem);
  font-weight: 700;
  color: #000;
  line-height: 1.25;
  margin-bottom: 28px;
  text-align: center;
}
.bl-doc-p {
  font-size: 1rem;
  color: #475569;
  line-height: 1.8;
  margin-bottom: 24px;
}
.bl-doc-link {
  color: #2563eb;
  text-decoration: underline;
  transition: color 0.2s;
}
.bl-doc-link:hover {
  color: #1d4ed8;
}
`;

// Videos = uploaded videos + YouTube videos. Images = college visit photo albums (one card per college).
const MEDIA_TABS = [
  { key: "videos", label: "Videos", icon: FaVideo },
  { key: "images", label: "Images", icon: FaImage },
];
const VIDEO_TYPES = ["video", "youtube"];
const COLLEGES_API = "https://careermitra.in/api/college-visits";
const COLLEGES_LIMIT = 12;

/* ─── Helpers ─────────────────────────────────────────────── */
function formatDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

async function fetchAsBase64(url) {
  if (!url) return null;
  try {
    const r = await fetch(url);
    const blob = await r.blob();
    return new Promise((res, rej) => {
      const reader = new FileReader();
      reader.onloadend = () => res(reader.result);
      reader.onerror = rej;
      reader.readAsDataURL(blob);
    });
  } catch { return null; }
}

/** Descriptions are rich text (HTML) from the admin editor → plain text for the card preview. */
function plainText(html = "") {
  return String(html)
    .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, " ")
    .replace(/<\/(p|div|li|h[1-6])>|<br\s*\/?>/gi, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

const VIDEO_SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const YT_ID_RE = /^[A-Za-z0-9_-]{6,20}$/;

const MEDIA_ID_RE = /^[a-f0-9]{24}$/;

/**
 * Where a YouTube card goes: its own video page on Career Mitra — by page URL (slug),
 * or by media id until it has one (the page then redirects to the slug URL).
 * YouTube itself only as a last resort.
 */
function youtubeTarget(item) {
  if (typeof item.slug === "string" && VIDEO_SLUG_RE.test(item.slug)) {
    return { href: `/videos/${item.slug}`, internal: true };
  }
  const id = String(item.id || item._id || "");
  if (MEDIA_ID_RE.test(id)) {
    return { href: `/videos/${id}`, internal: true };
  }
  if (item.youtube_id && YT_ID_RE.test(item.youtube_id)) {
    return { href: `https://www.youtube.com/watch?v=${item.youtube_id}`, internal: false };
  }
  return null;
}

/* ─── Skeleton ────────────────────────────────────────────── */
function MediaSkeleton() {
  return (
    <div className="rounded-2xl overflow-hidden bg-white border border-slate-100 shadow-sm">
      <div className="h-44 bg-slate-100 animate-pulse" />
      <div className="p-4 space-y-2">
        <div className="h-3 rounded-full bg-slate-100 animate-pulse w-1/3" />
        <div className="h-4 rounded-full bg-slate-100 animate-pulse w-3/4" />
        <div className="h-3 rounded-full bg-slate-100 animate-pulse w-full" />
      </div>
    </div>
  );
}

/* ─── Card ────────────────────────────────────────────────── */
function MediaCard({ item, index }) {
  const fileUrl = item.file_url?.startsWith("http")
    ? item.file_url
    : `https://careermitra.in/api${item.file_url}`;

  const [mediaSrc, setMediaSrc] = useState(null);

  useEffect(() => {
    if (item.media_type !== "image" && item.media_type !== "video") return;
    let cancelled = false;
    fetchAsBase64(fileUrl).then((src) => { if (!cancelled) setMediaSrc(src); });
    return () => { cancelled = true; };
  }, [fileUrl, item.media_type]);

  const isYoutube = item.media_type === "youtube";
  const ytTarget  = isYoutube ? youtubeTarget(item) : null;
  const ytThumb   = isYoutube && item.youtube_id && YT_ID_RE.test(item.youtube_id)
    ? `https://i.ytimg.com/vi/${item.youtube_id}/hqdefault.jpg`
    : null;
  // Card text: meta description for video pages, otherwise the (rich-text) description.
  const summary = plainText(isYoutube && item.meta_description ? item.meta_description : item.description);

  const typeBadge = {
    video:   { bg: "bg-rose-50 text-rose-600 border-rose-100",   icon: <FaVideo size={9} />,    label: "Video"   },
    youtube: { bg: "bg-red-50 text-red-600 border-red-100",      icon: <FaYoutube size={9} />,  label: "YouTube" },
    image:   { bg: "bg-violet-50 text-violet-600 border-violet-100", icon: <FaImage size={9} />, label: "Image"  },
  }[item.media_type] || { bg: "bg-slate-50 text-slate-500 border-slate-100", icon: <FaImage size={9} />, label: "Media" };

  const card = (
    <>
      {/* Media area */}
      <div className={`relative overflow-hidden bg-slate-50 ${isYoutube ? "aspect-video" : ""}`}
        style={isYoutube ? undefined : { height: "11rem" }}>

        {item.media_type === "image" && (
          mediaSrc
            ? <img src={mediaSrc} alt={item.title || "media"} className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500" />
            : <div className="h-full flex items-center justify-center"><FaImage className="text-slate-300 text-3xl animate-pulse" /></div>
        )}

        {item.media_type === "video" && (
          mediaSrc
            ? <video controls className="h-full w-full object-cover"><source src={mediaSrc} type={item.mime_type || "video/mp4"} /></video>
            : <div className="h-full flex items-center justify-center"><FaVideo className="text-slate-300 text-3xl" /></div>
        )}

        {/* YouTube: thumbnail only (nothing plays here) — the card opens the video page. */}
        {isYoutube && (
          <>
            {ytThumb
              ? <img src={ytThumb} alt={item.title || "YouTube video"} loading={index < 4 ? "eager" : "lazy"}
                  className="absolute inset-0 h-full w-full object-cover group-hover:scale-105 transition-transform duration-500" />
              : <div className="absolute inset-0 flex items-center justify-center"><FaYoutube className="text-slate-300 text-4xl" /></div>}
            <span className="absolute inset-0 bg-black/10 group-hover:bg-black/25 transition-colors duration-300" aria-hidden="true" />
            <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex h-12 w-17 items-center justify-center rounded-2xl bg-red-600 text-white shadow-lg shadow-black/30 group-hover:scale-110 group-hover:bg-red-500 transition-transform duration-300" aria-hidden="true">
              <svg viewBox="0 0 24 24" className="h-6 w-6 translate-x-px" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
            </span>
          </>
        )}

        {/* Type badge */}
        <span className={`absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${typeBadge.bg}`}>
          {typeBadge.icon} {typeBadge.label}
        </span>
      </div>

      {/* Content */}
      <div className="p-4">
        {item.category && (
          <span className="inline-flex items-center gap-1 rounded-full border border-amber-100 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-600">
            <FaTag size={8} /> {item.category}
          </span>
        )}
        <h3 className={`mt-2 text-sm font-bold text-slate-800 line-clamp-2 leading-snug ${ytTarget ? "group-hover:text-orange-600 transition-colors" : ""}`}>
          {item.title || "Untitled"}
        </h3>
        {summary && (
          <p className="mt-1 text-xs text-slate-400 line-clamp-2 leading-relaxed">
            {summary}
          </p>
        )}
        {ytTarget && (
          <span className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-orange-600">
            <FaYoutube size={12} className="text-red-600" />
            {ytTarget.internal ? "Watch video" : "Watch on YouTube"}
            {!ytTarget.internal && <FaExternalLinkAlt size={8} />}
          </span>
        )}
        {/* <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400 border-t border-slate-50 pt-3">
          <span className="flex items-center gap-1">
            <FaRegClock size={9} />
            {formatDate(item.createdAt || item.updatedAt)}
          </span>
          <span className="flex items-center gap-1 text-violet-500 font-medium group-hover:text-violet-700 transition-colors">
            View <FaExternalLinkAlt size={8} />
          </span>
        </div> */}
      </div>
    </>
  );

  const linkClass = "block h-full focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 focus-visible:ring-offset-2 rounded-2xl";

  return (
    <motion.article
      className={`rounded-2xl overflow-hidden bg-white border border-slate-100 shadow-sm hover:shadow-md transition-shadow duration-300 group ${ytTarget ? "hover:border-orange-200" : ""}`}
      initial={false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: index * 0.05, ease: "easeOut" }}
    >
      {ytTarget?.internal ? (
        <Link href={ytTarget.href} className={linkClass} aria-label={`Watch: ${item.title || "video"}`}>{card}</Link>
      ) : ytTarget ? (
        <a href={ytTarget.href} target="_blank" rel="noopener noreferrer" className={linkClass} aria-label={`Watch on YouTube: ${item.title || "video"}`}>{card}</a>
      ) : card}
    </motion.article>
  );
}

/* ─── Main Page ───────────────────────────────────────────── */
export default function EventsPage({ initialData, initialColleges, initialTab = "videos" }) {
  const hasInitialData = !!initialData;
  const [activeTab, setActiveTabRaw] = useState(initialTab === "images" ? "images" : "videos");

  // ── Videos tab ──
  const [media, setMedia]           = useState(initialData?.media || []);
  const [loading, setLoading]       = useState(!hasInitialData);
  const [page, setPage]             = useState(1);
  const [totalPages, setTotalPages] = useState(initialData?.totalPages ?? 1);
  const [totalCount, setTotalCount] = useState(initialData?.totalCount ?? 0);
  const [sortOrder, setSortOrder]   = useState("order"); // "order" = as arranged in the admin panel
  const [search, setSearch]         = useState("");
  const [error, setError]           = useState("");
  const skipNextFetch               = useRef(hasInitialData);
  const isFirstReset                = useRef(true);

  // ── Images tab (college visit albums) ──
  const [colleges, setColleges]         = useState(initialColleges?.visits || []);
  const [collegePage, setCollegePage]   = useState(1);
  const [collegePages, setCollegePages] = useState(initialColleges?.pagination?.totalPages ?? 1);
  const [collegeTotal, setCollegeTotal] = useState(initialColleges?.pagination?.total ?? 0);
  const [collegeLoading, setCollegeLoading] = useState(false);
  const [collegeError, setCollegeError] = useState("");
  const collegesLoaded = useRef(!!initialColleges);

  // Tab is kept in the address (/events?tab=images) so it can be shared and survives a refresh.
  const setActiveTab = (key) => {
    setActiveTabRaw(key);
    try { window.history.replaceState(null, "", key === "images" ? "/events?tab=images" : "/events"); } catch { /* ignore */ }
  };

  // Colleges: load page 1 if the server didn't, then more on "Load More".
  useEffect(() => {
    if (activeTab !== "images") return;
    if (collegePage === 1 && collegesLoaded.current) return;
    let cancelled = false;
    (async () => {
      setCollegeLoading(true); setCollegeError("");
      try {
        const res = await fetch(`${COLLEGES_API}?page=${collegePage}&limit=${COLLEGES_LIMIT}`);
        if (!res.ok) throw new Error(String(res.status));
        const data = (await res.json())?.data || {};
        if (cancelled) return;
        const list = Array.isArray(data.visits) ? data.visits : [];
        setColleges((prev) => (collegePage === 1 ? list : [...prev, ...list]));
        setCollegePages(data.pagination?.totalPages ?? 1);
        setCollegeTotal(data.pagination?.total ?? list.length);
        collegesLoaded.current = true;
      } catch {
        if (!cancelled) setCollegeError("Unable to load photos. Please try again later.");
      } finally {
        if (!cancelled) setCollegeLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [activeTab, collegePage]);

  // Reset page and clear media list on filter or search changes
  useEffect(() => {
    if (isFirstReset.current) {
      isFirstReset.current = false;
      return;
    }
    setPage(1);
    setMedia([]);
  }, [sortOrder, search]);

  useEffect(() => {
    // Skip the very first fetch when the server already supplied page 1 (default filters)
    if (skipNextFetch.current) {
      skipNextFetch.current = false;
      return;
    }
    let cancelled = false;
    async function fetchMedia() {
      setLoading(true); setError("");
      try {
        // The API filters one media_type per request — Videos (video + youtube)
        // fetches each and merges them.
        const responses = await Promise.all(VIDEO_TYPES.map(async (type) => {
          const params = new URLSearchParams({ page: String(page), limit: String(DEFAULT_LIMIT), sort: sortOrder });
          params.set("media_type", type);
          if (search.trim()) params.set("search", search.trim());
          let response = await fetch(`${API_BASE}?${params.toString()}`);
          if (!response.ok && sortOrder === "order") {
            // Older API without the "order" sort → newest first.
            params.set("sort", "newest");
            response = await fetch(`${API_BASE}?${params.toString()}`);
          }
          const payload  = await response.json();
          return payload?.data || payload || {};
        }));
        if (cancelled) return;
        const time = (m) => new Date(m?.created_at || m?.createdAt || 0).getTime();
        const position = (m) => m?.display_order ?? Number.MAX_SAFE_INTEGER;
        const newMedia = responses
          .flatMap((d) => (Array.isArray(d.media) ? d.media : []))
          .sort((a, b) => (sortOrder === "oldest" ? time(a) - time(b)
            : sortOrder === "order" ? position(a) - position(b) || time(b) - time(a)
            : time(b) - time(a)));
        const data = {
          pagination: {
            total: responses.reduce((sum, d) => sum + (d.pagination?.total ?? 0), 0),
            totalPages: Math.max(1, ...responses.map((d) => d.pagination?.totalPages ?? 1)),
          },
        };

        if (page === 1) {
          setMedia(newMedia);
        } else {
          setMedia((prev) => [...prev, ...newMedia]);
        }
        setTotalCount(data.pagination?.total ?? 0);
        setTotalPages(data.pagination?.totalPages ?? 1);
      } catch {
        if (!cancelled) setError("Unable to load media. Please try again later.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    fetchMedia();
    return () => { cancelled = true; };
  }, [page, sortOrder, search]);

  const isImages = activeTab === "images";
  const photoTotal = colleges.reduce((sum, v) => sum + (v.photo_count || 0), 0);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans mt-20">

      {/* ── Header ── */}
      <div className="bg-white border-b border-slate-100">
        <div className="w-full mx-auto px-4 md:px-15 py-8 text-center">
          <motion.div
            initial={false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: "easeOut" }}
          >
            <h1 className="text-2xl sm:text-5xl font-black text-orange-600 leading-tight mx-auto">
              Events & Media
            </h1>
            <p className="mt-1.5 text-sm text-slate-400 max-w-lg mx-auto">
              Browse the latest images, videos and announcements published by Career Mitra.
            </p>
          </motion.div>
        </div>
      </div>

      {/* ── Controls ── */}
      <div className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-100 shadow-sm">
        <div className="w-full mx-auto px-4 md:px-15 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">

          {/* Tabs */}
          <div role="tablist" aria-label="Events & Media" className="grid w-full sm:w-80 grid-cols-2 gap-1 rounded-full border border-slate-200/80 bg-slate-100/90 p-1 shadow-sm">
            {MEDIA_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.key)}
                  className={`relative flex h-9 w-full items-center justify-center gap-2 rounded-full px-3 text-sm font-semibold transition-all duration-200 ${
                    active
                      ? "text-white"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {active && (
                    <motion.div
                      layoutId="tab-bg"
                      className="absolute inset-0 rounded-full bg-linear-to-r from-orange-500 to-red-500 shadow-lg shadow-orange-500/20"
                      transition={{ type: "spring", stiffness: 400, damping: 35 }}
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-2">
                    {Icon && <Icon size={14} className={active ? "text-white" : "text-slate-400"} />}
                    {tab.label}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Search + Sort (videos) */}
          {isImages ? (
            <p className="text-xs text-slate-400 sm:text-right">
              Photos from Career Mitra sessions at colleges — open a college to see all its photos.
            </p>
          ) : (
          <div className="flex items-center gap-2 sm:justify-end">
            <div className="relative flex-1 sm:flex-none">
              <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-300 text-[11px]" />
              <input
                type="search"
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                placeholder="Search…"
                className="h-11 w-full sm:w-60 rounded-full border border-slate-200 bg-white pl-8 pr-3 text-sm text-slate-700 placeholder:text-slate-300 focus:border-violet-400 focus:outline-none focus:ring-1 focus:ring-violet-200 transition"
              />
            </div>
            <select
              value={sortOrder}
              onChange={(e) => { setSortOrder(e.target.value); setPage(1); }}
              className="h-11 rounded-full border border-slate-200 bg-white px-4 text-sm font-medium text-slate-600 cursor-pointer focus:border-violet-400 focus:outline-none transition"
            >
              <option value="order">Featured</option>
              <option value="newest">Newest</option>
              <option value="oldest">Oldest</option>
            </select>
          </div>
          )}
        </div>
      </div>

      {/* ── Content ── */}
      <main className="w-full mx-auto px-4 md:px-15 py-8">

        {isImages ? (
          /* ── Images: one collage card per college → college page ── */
          <section aria-label="College visit photos">
            {!collegeError && colleges.length > 0 && (
              <p className="text-xs text-slate-400 mb-5">
                <span className="font-semibold text-slate-600">{collegeTotal}</span> college{collegeTotal === 1 ? "" : "s"}
                {collegePage >= collegePages && <> · <span className="font-semibold text-slate-600">{photoTotal}</span> photos</>}
              </p>
            )}
            {collegeError ? (
              <div className="rounded-2xl border border-red-100 bg-red-50 p-10 text-center">
                <p className="font-semibold text-red-500 text-sm">{collegeError}</p>
                <p className="mt-1 text-xs text-slate-400">Please refresh or try again later.</p>
              </div>
            ) : colleges.length === 0 && !collegeLoading ? (
              <div className="rounded-2xl border border-slate-100 bg-white p-14 text-center">
                <p className="font-semibold text-slate-400 text-sm">No photos yet.</p>
                <p className="mt-1 text-xs text-slate-300">Photos from our college visits will appear here soon.</p>
              </div>
            ) : (
              <ul className="grid gap-5 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {colleges.map((v, i) => (
                  <li key={v.id || v.slug}><CollegeCard v={v} priority={i < 4} /></li>
                ))}
                {collegeLoading && Array.from({ length: 4 }).map((_, i) => <li key={`s${i}`}><MediaSkeleton /></li>)}
              </ul>
            )}
            {!collegeLoading && !collegeError && collegePage < collegePages && (
              <div className="flex justify-center mt-10 mb-6">
                <button type="button" onClick={() => setCollegePage((p) => p + 1)}
                  className="px-8 py-3 bg-white text-orange-600 border-2 border-orange-500 rounded-xl font-bold hover:bg-orange-500 hover:text-white hover:scale-[1.02] transform transition duration-200 shadow-sm">
                  Load More
                </button>
              </div>
            )}
          </section>
        ) : (
        <>
        {/* Count line */}
        {!loading && !error && media.length > 0 && (
          <p className="text-xs text-slate-400 mb-5">
            Showing <span className="font-semibold text-slate-600">{media.length}</span> of{" "}
            <span className="font-semibold text-slate-600">{totalCount}</span> videos
          </p>
        )}

        <AnimatePresence mode="wait">
          {error ? (
            <motion.div
              key="error"
              className="rounded-2xl border border-red-100 bg-red-50 p-10 text-center"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            >
              <p className="font-semibold text-red-500 text-sm">{error}</p>
              <p className="mt-1 text-xs text-slate-400">Please refresh or try again later.</p>
            </motion.div>
          ) : (
            <motion.div
              key={`grid-videos-${page}-${search}`}
              className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
              initial={hasInitialData && page === 1 ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              {media.length === 0 && !loading ? (
                <div className="col-span-full rounded-2xl border border-slate-100 bg-white p-14 text-center">
                  <p className="font-semibold text-slate-400 text-sm">No videos found.</p>
                  <p className="mt-1 text-xs text-slate-300">Try a different search.</p>
                </div>
              ) : (
                <>
                  {media.map((item, i) => (
                    <MediaCard key={item._id || item.id || i} item={item} index={i} />
                  ))}
                  {loading && Array.from({ length: 8 }).map((_, i) => <MediaSkeleton key={i} />)}
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Load More Button */}
        {!loading && page < totalPages && (
          <div className="flex justify-center mt-10 mb-6">
            <button
              onClick={() => setPage((p) => p + 1)}
              className="px-8 py-3 bg-white text-orange-600 border-2 border-orange-500 rounded-xl font-bold hover:bg-orange-500 hover:text-white hover:scale-[1.02] transform transition duration-200 shadow-sm"
            >
              Load More
            </button>
          </div>
        )}
        </>
        )}

        {/* ── PDF Content Document Section ── */}
        <div className="bl-article-doc max-w-4xl mx-auto">
          <style dangerouslySetInnerHTML={{ __html: EVENTS_DOC_STYLES }} />
          <h2 className="bl-doc-title">
            Career Mitra Events & Media - Government Jobs & Career Events
          </h2>
          
          <p className="bl-doc-p">
            The Career Mitra Events & Media page is a dedicated section for viewing the latest images, videos, and announcements shared by <Link href="/" className="bl-doc-link">Career Mitra</Link>. The page is designed to keep students, job seekers, and government job aspirants updated on the platform’s recent activities and media content.
          </p>
          
          <p className="bl-doc-p">
            Career Mitra is a platform that shares government job notifications and career advice for people across India. The Events and Media page adds a visual side to this work. Anyone can see recent pictures, watch videos, or check <a href="https://www.youtube.com/@Career_Mitra_Official" target="_blank" rel="noopener noreferrer" className="bl-doc-link">YouTube</a> content in one place. There is no need to search through different parts of the website. Everything lies together in clear categories.
          </p>
          
          <p className="bl-doc-p">
            A search bar is also provided for viewers to find specific content fast. This helps busy job seekers who want quick answers without wasting time. This page is useful for anyone who wants more than job alerts.
          </p>
          
          <ContentAd index={0} className="my-6" />

          <p className="bl-doc-p">
            Career Mitra shares news about<Link href="/government-jobs" className="bl-doc-link">government recruitment</Link>, career tips, internships, and skill-building programs. Its main site brings updates from central and state departments, banks, defense organizations, and other public offices.
          </p>
          
          <p className="bl-doc-p">
            The Events and Media page adds another layer by showing these updates in a visual form. This section also fits into Career Mitra's larger goal, which is to make career information simple and easy to reach. The platform gives job suggestions based on user profiles, shares daily opportunity updates, and sends alerts for government jobs.
          </p>
          
          <p className="bl-doc-p">
            Users can also read guidance articles. These explain eligibility rules, how recruitment works, and different career paths in government jobs. In short, the Career Mitra Events and Media page acts as one place for all visual and announcement content.
          </p>
          
          <p className="bl-doc-p">
            Students, fresh graduates, and job aspirants can browse recent photos, videos, and updates here. At the same time, they can explore other career resources on the site. The layout is simple. The categories are clear. This makes it easy for anyone to browse and stay updated on what Career Mitra is doing.
          </p>
        </div>
      </main>
    </div>
  );
}
