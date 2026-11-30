// Server-side data helpers for /videos and /videos/[slug] (YouTube video pages
// managed in Admin → Media Library).
import { cache } from "react";
import { INTERNAL_API_BASE_URL } from "@/utils/api";

export const SITE_URL = "https://careermitra.in";
const REVALIDATE_SECONDS = 300;
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const isValidSlug = (slug) => typeof slug === "string" && slug.length <= 120 && SLUG_RE.test(slug);
export const videoPageUrl = (slug) => `${SITE_URL}/videos/${slug}`;
export const youtubeWatchUrl = (id) => `https://www.youtube.com/watch?v=${id}`;
export const youtubeEmbedUrl = (id) => `https://www.youtube.com/embed/${id}`;
export const youtubeThumb = (id) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;

export const stripHtml = (html = "") =>
  String(html)
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();

/** Cuts plain text at a word boundary. */
export const excerpt = (text = "", max = 160) => {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), max - 30)).trim()}…`;
};

export const formatDate = (d) => {
  const date = d ? new Date(d) : null;
  if (!date || Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
};

const MONGO_ID_RE = /^[a-f0-9]{24}$/;
const YT_ID_RE = /^[A-Za-z0-9_-]{6,20}$/;

/** URL part for a video: its page URL (slug), or its media id while it has none yet. */
export const videoKey = (v) => (isValidSlug(v?.slug) ? v.slug : (MONGO_ID_RE.test(String(v?.id || v?._id || "")) ? String(v.id || v._id) : null));

/**
 * One video by slug — or by media id (links made before the item had a page URL,
 * or while the API does not have /media/videos yet).
 * Returns null when it does not exist (→ 404 page).
 * Throws on other failures so a temporary API problem is not cached as "not found".
 */
export const getVideo = cache(async (key) => {
  if (!isValidSlug(key)) return null;
  const opts = { next: { revalidate: REVALIDATE_SECONDS } };

  const res = await fetch(`${INTERNAL_API_BASE_URL}/media/videos/${key}`, opts);
  if (res.ok) {
    const json = await res.json();
    if (json?.data) return json.data;
  } else if (res.status !== 404) {
    throw new Error(`Video API failed (${res.status})`);
  }

  // Fallback: the key is a media id.
  if (!MONGO_ID_RE.test(key)) return null;
  const byId = await fetch(`${INTERNAL_API_BASE_URL}/media/${key}`, opts);
  if (byId.status === 404 || byId.status === 400) return null;
  if (!byId.ok) throw new Error(`Media API failed (${byId.status})`);
  const m = (await byId.json())?.data;
  if (!m || m.media_type !== "youtube" || !YT_ID_RE.test(String(m.youtube_id || ""))) return null;
  return {
    ...m,
    slug: isValidSlug(m.slug) ? m.slug : null,
    thumbnail_hq: youtubeThumb(m.youtube_id),
  };
});

const EMPTY = (page) => ({ videos: [], pagination: { total: 0, page, totalPages: 0 } });

/** Video cards for the list page / "More videos". Never throws — empty list on failure. */
export const getVideos = cache(async ({ page = 1, limit = 12, exclude = "" } = {}) => {
  const opts = { next: { revalidate: REVALIDATE_SECONDS } };
  try {
    const qs = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (exclude) qs.set("exclude", exclude);
    const res = await fetch(`${INTERNAL_API_BASE_URL}/media/videos?${qs}`, opts);
    if (res.ok) {
      const json = await res.json();
      return json?.data || EMPTY(page);
    }
    // Older API without /media/videos answers 404, or 400 ("videos" read as a media id).
    if (res.status !== 404 && res.status !== 400) return EMPTY(page);

    // Older API without /media/videos → build the cards from the media list (YouTube only).
    const q2 = new URLSearchParams({ page: String(page), limit: String(Math.min(limit + (exclude ? 1 : 0), 50)), media_type: "youtube", sort: "order" });
    let r2 = await fetch(`${INTERNAL_API_BASE_URL}/media?${q2}`, opts);
    if (!r2.ok) { q2.set("sort", "newest"); r2 = await fetch(`${INTERNAL_API_BASE_URL}/media?${q2}`, opts); }
    if (!r2.ok) return EMPTY(page);
    const d = (await r2.json())?.data || {};
    const videos = (Array.isArray(d.media) ? d.media : [])
      .filter((m) => YT_ID_RE.test(String(m.youtube_id || "")) && videoKey(m) && videoKey(m) !== exclude)
      .slice(0, limit)
      .map((m) => ({
        id: String(m.id || m._id),
        slug: videoKey(m),
        title: m.title,
        youtube_id: m.youtube_id,
        video_type: m.video_type ?? null,
        category: m.category,
        meta_description: m.meta_description || "",
        thumbnail_url: youtubeThumb(m.youtube_id),
        created_at: m.created_at || m.createdAt,
      }));
    const total = d.pagination?.total ?? videos.length;
    return { videos, pagination: { total, page, limit, totalPages: Math.ceil(total / limit) } };
  } catch {
    return EMPTY(page);
  }
});
