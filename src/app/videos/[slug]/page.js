import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import DOMPurify from "isomorphic-dompurify";
import { generateVideoObjectSchema, generateBreadcrumbSchema } from "@/utils/schemaHelpers";
import {
  getVideo, getVideos, videoKey, videoPageUrl, youtubeWatchUrl, youtubeEmbedUrl, youtubeThumb,
  stripHtml, excerpt, formatDate, SITE_URL,
} from "../videoData";

const LOGO_URL = `${SITE_URL}/NewLogo.png`;

function metaDescriptionFor(v) {
  return v.meta_description || excerpt(stripHtml(v.description), 160) || `Watch "${v.title}" on Career Mitra.`;
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const v = await getVideo(slug);
  if (!v) {
    return { title: "Video not found - Career Mitra", robots: { index: false, follow: true } };
  }
  const title = v.meta_title || `${v.title} - Career Mitra`;
  const description = metaDescriptionFor(v);
  const url = videoPageUrl(videoKey(v) || slug);
  const image = v.thumbnail_hq || youtubeThumb(v.youtube_id);
  return {
    title,
    description,
    ...(v.meta_keywords && { keywords: v.meta_keywords }),
    ...(v.author?.author_name && { authors: [{ name: v.author.author_name, url: `${SITE_URL}/author/${v.author.id}` }] }),
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      type: "video.other",
      siteName: "Career Mitra",
      images: [{ url: image, width: 480, height: 360, alt: v.title }],
      videos: [{ url: youtubeEmbedUrl(v.youtube_id) }],
    },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

/** Rich text from the admin editor (already sanitized by the API — cleaned again here). Plain text → paragraphs. */
function contentHtml(description) {
  const raw = String(description || "").trim();
  if (!raw) return "";
  if (!/<[a-z][\s\S]*>/i.test(raw)) {
    return raw.split(/\n{2,}/).map((p) => `<p>${p.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])).replace(/\n/g, "<br/>")}</p>`).join("");
  }
  return DOMPurify.sanitize(raw, { USE_PROFILES: { html: true }, ADD_ATTR: ["target", "rel"] });
}

export default async function VideoPage({ params }) {
  const { slug } = await params;
  const v = await getVideo(slug);
  if (!v) notFound();
  // Opened by media id but the video has a page URL now → go to the real page (keeps old links working).
  if (v.slug && v.slug !== slug) permanentRedirect(`/videos/${v.slug}`);

  const key = videoKey(v) || slug;
  const { videos: more } = await getVideos({ limit: 6, exclude: key });
  const url = videoPageUrl(key);
  const html = contentHtml(v.description);
  const vertical = v.video_type === "vertical";
  const author = v.author && typeof v.author === "object" ? v.author : null;
  const published = formatDate(v.created_at);

  const schemas = [
    generateVideoObjectSchema({
      name: v.title,
      description: metaDescriptionFor(v),
      thumbnailUrl: v.thumbnail_hq || youtubeThumb(v.youtube_id),
      uploadDate: v.created_at,
      contentUrl: youtubeWatchUrl(v.youtube_id),
      embedUrl: youtubeEmbedUrl(v.youtube_id),
      extra: {
        url,
        ...(v.meta_keywords && { keywords: v.meta_keywords }),
        publisher: {
          "@type": "Organization",
          name: "Career Mitra",
          url: SITE_URL,
          logo: { "@type": "ImageObject", url: LOGO_URL },
        },
        ...(author && {
          author: {
            "@type": "Person",
            name: author.author_name,
            url: `${SITE_URL}/author/${author.id}`,
            ...(author.avatar_url && !author.avatar_url.startsWith("data:") && { image: author.avatar_url }),
          },
        }),
      },
    }),
    generateBreadcrumbSchema([
      { name: "Home", item: "/" },
      { name: "Videos", item: "/videos" },
      { name: v.title, item: `/videos/${key}` },
    ]),
  ].filter(Boolean);

  return (
    <>
      {schemas.map((s, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(s) }} />
      ))}

      <div className="min-h-screen bg-white pt-24 sm:pt-28 pb-16">
        {/* Breadcrumb */}
        <div className="bg-gray-50 border-y border-gray-100">
          <nav aria-label="Breadcrumb" className="w-full mx-auto px-4 md:px-15 py-2.5 flex items-center gap-1.5 text-[11px] text-gray-400 overflow-hidden whitespace-nowrap">
            <Link href="/" className="hover:text-orange-500 shrink-0">Home</Link>
            <span className="text-gray-300 shrink-0">›</span>
            <Link href="/videos" className="hover:text-orange-500 shrink-0">Videos</Link>
            <span className="text-gray-300 shrink-0">›</span>
            <span className="text-gray-500 truncate min-w-0">{v.title}</span>
          </nav>
        </div>

        <div className="w-full mx-auto px-4 md:px-15 pt-6 sm:pt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px] items-start">
          {/* ── Main ── */}
          <main className="min-w-0">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 leading-snug tracking-tight">{v.title}</h1>

            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-gray-500">
              {v.category && <span className="px-2.5 py-1 rounded-full bg-orange-50 text-orange-700 font-semibold">{v.category}</span>}
              {published && <time dateTime={v.created_at}>{published}</time>}
              {author && (
                <Link href={`/author/${author.id}`} className="inline-flex items-center gap-1.5 hover:text-orange-600">
                  <span>by</span><span className="font-semibold text-gray-700">{author.author_name}</span>
                </Link>
              )}
            </div>

            {/* Video */}
            <div className={`mt-5 overflow-hidden rounded-2xl bg-black shadow-lg ring-1 ring-black/5 ${vertical ? "mx-auto max-w-sm aspect-9/16" : "aspect-video"}`}>
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${v.youtube_id}?rel=0&modestbranding=1`}
                title={v.title}
                className="h-full w-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
              />
            </div>
            <a href={youtubeWatchUrl(v.youtube_id)} target="_blank" rel="noopener noreferrer"
              className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-red-600 hover:underline">
              Watch on YouTube ↗
            </a>

            {/* Content (1–3 paragraphs from the admin editor) */}
            {html && (
              <div className="video-prose mt-6 text-[15px] leading-relaxed text-slate-700" dangerouslySetInnerHTML={{ __html: html }} />
            )}

            {/* Author */}
            {author && (
              <section aria-label="About the author" className="mt-10 flex items-start gap-4 rounded-2xl border border-gray-200 bg-gray-50/60 p-5">
                {author.avatar_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={author.avatar_url} alt={author.author_name} className="h-14 w-14 rounded-full object-cover ring-2 ring-white shadow" />
                ) : (
                  <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-orange-500 text-lg font-bold text-white">
                    {author.author_name?.charAt(0)?.toUpperCase()}
                  </span>
                )}
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">Written by</p>
                  <Link href={`/author/${author.id}`} className="font-bold text-slate-900 hover:text-orange-600">{author.author_name}</Link>
                  {author.bio && <p className="mt-1 text-sm text-gray-600 leading-relaxed">{author.bio}</p>}
                </div>
              </section>
            )}
          </main>

          {/* ── More videos ── */}
          {more.length > 0 && (
            <aside aria-label="More videos" className="lg:sticky lg:top-28">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900">More videos</h2>
                <Link href="/videos" className="text-xs font-semibold text-orange-600 hover:underline">View all →</Link>
              </div>
              <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
                {more.map((m) => (
                  <li key={m.id}>
                    <Link href={`/videos/${m.slug}`} className="group flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-2 hover:border-orange-300 hover:shadow-md transition-all">
                      <span className="relative block w-28 shrink-0 overflow-hidden rounded-lg bg-gray-100 aspect-video">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={m.thumbnail_url || youtubeThumb(m.youtube_id)} alt="" loading="lazy" className="h-full w-full object-cover transition-transform group-hover:scale-105" />
                      </span>
                      <span className="line-clamp-3 text-[13px] font-semibold leading-snug text-gray-800 group-hover:text-orange-600">{m.title}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </aside>
          )}
        </div>
      </div>
    </>
  );
}
