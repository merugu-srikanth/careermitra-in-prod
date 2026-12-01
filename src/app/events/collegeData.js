// Server-side data helpers for college visit albums: Events & Media → Images and /events/[slug]
// (college outreach photo albums managed in Admin → College Visits).
import { cache } from "react";
import { INTERNAL_API_BASE_URL } from "@/utils/api";

export const SITE_URL = "https://careermitra.in";
const REVALIDATE_SECONDS = 300;
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
/** Uploaded photos are served by the API at <api>/public_media/… */
const MEDIA_BASE = (process.env.NEXT_PUBLIC_MEDIA_BASE_URL || "https://careermitra.in/api").replace(/\/$/, "");

export const isValidSlug = (slug) => typeof slug === "string" && slug.length <= 120 && SLUG_RE.test(slug);
export const visitPageUrl = (slug) => `${SITE_URL}/events/${slug}`;
export const photoUrl = (url) => (!url ? "" : /^https?:\/\//.test(url) ? url : `${MEDIA_BASE}${url.startsWith("/") ? "" : "/"}${url}`);

export const stripHtml = (html = "") =>
  String(html)
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();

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

/**
 * One college by page URL. null → 404 page.
 * Throws on other failures so a temporary API problem is not cached as "not found".
 */
export const getVisit = cache(async (slug) => {
  if (!isValidSlug(slug)) return null;
  const res = await fetch(`${INTERNAL_API_BASE_URL}/college-visits/${slug}`, { next: { revalidate: REVALIDATE_SECONDS } });
  if (res.status === 404 || res.status === 400) return null;
  if (!res.ok) throw new Error(`College visits API failed (${res.status})`);
  return (await res.json())?.data || null;
});

const EMPTY = (page) => ({ visits: [], pagination: { total: 0, page, totalPages: 0 } });

/** College cards. Never throws — empty list on failure (e.g. API not deployed yet). */
export const getVisits = cache(async ({ page = 1, limit = 12, exclude = "" } = {}) => {
  try {
    const qs = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (exclude) qs.set("exclude", exclude);
    const res = await fetch(`${INTERNAL_API_BASE_URL}/college-visits?${qs}`, { next: { revalidate: REVALIDATE_SECONDS } });
    if (!res.ok) return EMPTY(page);
    const data = (await res.json())?.data;
    return Array.isArray(data?.visits) ? data : EMPTY(page);
  } catch {
    return EMPTY(page);
  }
});
