import EventsPageClient from "./EventsPageClient";
import { generateWebPageSchema, generateOrganizationSchema } from '@/utils/schemaHelpers';
import { getVisits } from "./collegeData";

export const metadata = {
  title: "Events & Media - Videos & College Visit Photos | Career Mitra",
  description: "Watch Career Mitra videos and see photos from our career guidance sessions at colleges.",
  alternates: {
    canonical: "https://careermitra.in/events",
  },
  openGraph: {
    title: "Events & Media - Career Mitra",
    description: "Watch Career Mitra videos and see photos from our career guidance sessions at colleges.",
    url: "https://careermitra.in/events",
    images: [{ url: "https://careermitra.in/default_og_image.png" }],
  },
};

const API_BASE = "https://careermitra.in/api/media";
const DEFAULT_LIMIT = 32;
const VIDEO_TYPES = ["video", "youtube"];

/** Page 1 of the Videos tab: uploaded videos + YouTube videos, in the admin's order. */
async function getInitialVideos() {
  try {
    const responses = await Promise.all(VIDEO_TYPES.map(async (media_type) => {
      // "order" = the order chosen in the admin panel (older API versions don't know it → newest).
      const url = (sort) => `${API_BASE}?${new URLSearchParams({ page: "1", limit: String(DEFAULT_LIMIT), sort, media_type })}`;
      let res = await fetch(url("order"), { next: { revalidate: 300 } });
      if (!res.ok) res = await fetch(url("newest"), { next: { revalidate: 300 } });
      if (!res.ok) throw new Error(`Media API responded ${res.status}`);
      const payload = await res.json();
      return payload?.data || payload || {};
    }));
    const time = (m) => new Date(m?.created_at || m?.createdAt || 0).getTime();
    const position = (m) => m?.display_order ?? Number.MAX_SAFE_INTEGER;
    return {
      media: responses
        .flatMap((d) => (Array.isArray(d.media) ? d.media : []))
        .sort((a, b) => position(a) - position(b) || time(b) - time(a)),
      totalCount: responses.reduce((sum, d) => sum + (d.pagination?.total ?? 0), 0),
      totalPages: Math.max(1, ...responses.map((d) => d.pagination?.totalPages ?? 1)),
    };
  } catch {
    return { media: [], totalCount: 0, totalPages: 1 };
  }
}

export default async function Page({ searchParams }) {
  const sp = (await searchParams) ?? {};
  const initialTab = sp.tab === "images" ? "images" : "videos";
  const schemas = [
    generateWebPageSchema({
      name: "Events & Media | Career Mitra",
      description: "Watch Career Mitra videos and see photos from our career guidance sessions at colleges.",
      url: "https://careermitra.in/events"
    }),
    generateOrganizationSchema()
  ];
  const [initialData, initialColleges] = await Promise.all([getInitialVideos(), getVisits({ page: 1, limit: 12 })]);
  return (
    <>
      {schemas.map((s, idx) => (
        <script
          key={idx}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(s) }}
        />
      ))}
      <EventsPageClient initialData={initialData} initialColleges={initialColleges} initialTab={initialTab} />
    </>
  );
}

