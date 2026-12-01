import Link from "next/link";
import { notFound } from "next/navigation";
import DOMPurify from "isomorphic-dompurify";
import { generateBreadcrumbSchema } from "@/utils/schemaHelpers";
import { getVisit, getVisits, visitPageUrl, photoUrl, stripHtml, excerpt, formatDate, SITE_URL } from "../collegeData";
import CollegeCard from "../CollegeCard";
import PhotoGallery from "./PhotoGallery";

const LOGO_URL = `${SITE_URL}/NewLogo.png`;

function metaDescriptionFor(v) {
  return v.meta_description
    || excerpt(stripHtml(v.description), 160)
    || `Photos from Career Mitra's career guidance visit to ${v.college_name}${v.location ? `, ${v.location}` : ""}.`;
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const v = await getVisit(slug);
  if (!v) return { title: "College visit not found - Career Mitra", robots: { index: false, follow: true } };
  const title = v.meta_title || `${v.college_name} – College Visit Photos | Career Mitra`;
  const description = metaDescriptionFor(v);
  const url = visitPageUrl(v.slug);
  const cover = v.photos?.[0];
  return {
    title,
    description,
    ...(v.meta_keywords && { keywords: v.meta_keywords }),
    alternates: { canonical: url },
    openGraph: {
      title, description, url, type: "article", siteName: "Career Mitra",
      ...(cover && { images: [{ url: photoUrl(cover.url), ...(cover.width && { width: cover.width, height: cover.height }), alt: v.college_name }] }),
    },
    twitter: { card: "summary_large_image", title, description, ...(cover && { images: [photoUrl(cover.url)] }) },
  };
}

/** Rich text from the admin editor (sanitized by the API — cleaned again here). Plain text → paragraphs. */
function contentHtml(description) {
  const raw = String(description || "").trim();
  if (!raw) return "";
  if (!/<[a-z][\s\S]*>/i.test(raw)) {
    return raw.split(/\n{2,}/).map((p) => `<p>${p.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])).replace(/\n/g, "<br/>")}</p>`).join("");
  }
  return DOMPurify.sanitize(raw, { USE_PROFILES: { html: true }, ADD_ATTR: ["target", "rel"] });
}

export default async function CollegeVisitPage({ params }) {
  const { slug } = await params;
  const v = await getVisit(slug);
  if (!v) notFound();

  const { visits: more } = await getVisits({ limit: 3, exclude: v.slug });
  const url = visitPageUrl(v.slug);
  const html = contentHtml(v.description);
  const date = formatDate(v.visit_date);
  const photos = (v.photos || []).map((p) => ({ id: p.id, src: photoUrl(p.url), caption: p.caption, width: p.width, height: p.height }));

  const schemas = [
    {
      "@context": "https://schema.org",
      "@type": "ImageGallery",
      name: `${v.college_name} – College Visit`,
      description: metaDescriptionFor(v),
      url,
      ...(v.visit_date && { datePublished: v.visit_date }),
      ...(v.meta_keywords && { keywords: v.meta_keywords }),
      about: {
        "@type": "CollegeOrUniversity",
        name: v.college_name,
        ...(v.location && { address: v.location }),
      },
      publisher: { "@type": "Organization", name: "Career Mitra", url: SITE_URL, logo: { "@type": "ImageObject", url: LOGO_URL } },
      image: photos.map((p) => ({
        "@type": "ImageObject",
        contentUrl: p.src,
        ...(p.caption && { caption: p.caption }),
        ...(p.width && { width: p.width, height: p.height }),
      })),
    },
    // The visit itself as an event (only when the admin set a visit date — events need one).
    v.visit_date && {
      "@context": "https://schema.org",
      "@type": "EducationEvent",
      name: `Career Mitra career guidance session at ${v.college_name}`,
      description: metaDescriptionFor(v),
      url,
      startDate: String(v.visit_date).slice(0, 10),
      endDate: String(v.visit_date).slice(0, 10),
      eventStatus: "https://schema.org/EventScheduled",
      eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
      location: {
        "@type": "Place",
        name: v.college_name,
        address: v.location || v.college_name,
      },
      organizer: { "@type": "Organization", name: "Career Mitra", url: SITE_URL },
      ...(photos.length && { image: photos.slice(0, 5).map((p) => p.src) }),
      isAccessibleForFree: true,
    },
    generateBreadcrumbSchema([
      { name: "Home", item: "/" },
      { name: "Events & Media", item: "/events" },
      { name: v.college_name, item: `/events/${v.slug}` },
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
            <Link href="/events?tab=images" className="hover:text-orange-500 shrink-0">Events &amp; Media</Link>
            <span className="text-gray-300 shrink-0">›</span>
            <span className="text-gray-500 truncate min-w-0">{v.college_name}</span>
          </nav>
        </div>

        <main className="w-full mx-auto px-4 md:px-15 pt-6 sm:pt-8">
          {/* Title */}
          <p className="text-xs font-bold uppercase tracking-widest text-orange-600">College Visit</p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold text-slate-900 leading-snug tracking-tight">{v.college_name}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
            {v.location && (
              <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-3 py-1 font-medium text-gray-700">
                <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></svg>
                {v.location}
              </span>
            )}
            {date && <time dateTime={v.visit_date} className="rounded-full bg-gray-100 px-3 py-1 font-medium text-gray-700">{date}</time>}
            <span className="rounded-full bg-orange-50 px-3 py-1 font-semibold text-orange-700">{photos.length} photo{photos.length === 1 ? "" : "s"}</span>
          </div>

          {/* Photos */}
          <section aria-label="Photos" className="mt-6">
            <PhotoGallery photos={photos} title={v.college_name} />
            {photos.length > 1 && <p className="mt-2 text-xs text-gray-400">Tap a photo to view it full screen.</p>}
          </section>

          {/* About the visit */}
          {html && (
            <section aria-label="About the visit" className="mt-8 max-w-3xl">
              <h2 className="text-lg font-bold text-slate-900">About the visit</h2>
              <div className="video-prose mt-3 text-[15px] leading-relaxed text-slate-700" dangerouslySetInnerHTML={{ __html: html }} />
            </section>
          )}

          {/* More colleges */}
          {more.length > 0 && (
            <section aria-label="More college visits" className="mt-14">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-900">More college visits</h2>
                <Link href="/events?tab=images" className="text-sm font-semibold text-orange-600 hover:underline">View all →</Link>
              </div>
              <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {more.map((m) => <li key={m.id}><CollegeCard v={m} /></li>)}
              </ul>
            </section>
          )}
        </main>
      </div>
    </>
  );
}
