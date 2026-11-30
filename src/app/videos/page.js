import Link from "next/link";
import { generateCollectionPageSchema, generateItemListSchema, generateBreadcrumbSchema } from "@/utils/schemaHelpers";
import { getVideos, youtubeThumb, formatDate, SITE_URL } from "./videoData";

const PAGE_SIZE = 24;
const TITLE = "Career Guidance Videos - Career Mitra";
const DESCRIPTION =
  "Watch Career Mitra videos on government job notifications, apprenticeships, registrations and career guidance — explained step by step.";

export async function generateMetadata({ searchParams }) {
  const sp = (await searchParams) ?? {};
  const page = Math.max(1, Number.parseInt(sp.page, 10) || 1);
  const url = page > 1 ? `${SITE_URL}/videos?page=${page}` : `${SITE_URL}/videos`;
  return {
    title: page > 1 ? `${TITLE} (Page ${page})` : TITLE,
    description: DESCRIPTION,
    keywords: "career mitra videos, government jobs videos, apprenticeship registration, career guidance telugu",
    alternates: { canonical: url },
    openGraph: { title: TITLE, description: DESCRIPTION, url, type: "website", siteName: "Career Mitra", images: [{ url: `${SITE_URL}/default_og_image.png`, width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION, images: [`${SITE_URL}/default_og_image.png`] },
  };
}

export default async function VideosPage({ searchParams }) {
  const sp = (await searchParams) ?? {};
  const page = Math.max(1, Number.parseInt(sp.page, 10) || 1);
  const { videos, pagination } = await getVideos({ page, limit: PAGE_SIZE });
  const totalPages = pagination?.totalPages || 1;

  const schemas = [
    generateCollectionPageSchema({ name: TITLE, description: DESCRIPTION, url: "/videos" }),
    generateItemListSchema(videos.map((v) => ({ url: `/videos/${v.slug}`, name: v.title }))),
    generateBreadcrumbSchema([{ name: "Home", item: "/" }, { name: "Videos", item: "/videos" }]),
  ].filter(Boolean);

  return (
    <>
      {schemas.map((s, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(s) }} />
      ))}
      <div className="min-h-screen bg-white pt-24 sm:pt-28 pb-16">
        <div className="w-full mx-auto px-4 md:px-15">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Career Mitra <span className="text-orange-600">Videos</span>
          </h1>
          <p className="mt-1 text-sm text-gray-500 max-w-2xl">{DESCRIPTION}</p>

          {videos.length === 0 ? (
            <p className="mt-10 rounded-2xl border border-dashed border-gray-200 p-10 text-center text-gray-400">No videos yet. Please check back soon.</p>
          ) : (
            <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {videos.map((v) => (
                <li key={v.id}>
                  <Link href={`/videos/${v.slug}`} className="group block h-full overflow-hidden rounded-2xl border border-gray-200 bg-white hover:border-orange-300 hover:shadow-lg transition-all">
                    <span className="relative block aspect-video bg-gray-100 overflow-hidden">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={v.thumbnail_url || youtubeThumb(v.youtube_id)} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />
                      <span className="absolute inset-0 flex items-center justify-center">
                        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-red-600 text-white shadow-lg ring-2 ring-white/80">
                          <svg viewBox="0 0 24 24" className="ml-0.5 h-4 w-4" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
                        </span>
                      </span>
                    </span>
                    <span className="block p-4">
                      <span className="line-clamp-2 font-semibold leading-snug text-slate-900 group-hover:text-orange-600">{v.title}</span>
                      <span className="mt-2 flex items-center gap-2 text-[11px] text-gray-400">
                        {v.category && <span className="font-semibold text-orange-600">{v.category}</span>}
                        {formatDate(v.created_at)}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}

          {totalPages > 1 && (
            <nav aria-label="Pagination" className="mt-10 flex items-center justify-center gap-3 text-sm">
              {page > 1 && <Link href={page === 2 ? "/videos" : `/videos?page=${page - 1}`} className="rounded-xl border border-gray-200 px-4 py-2 hover:border-orange-300">← Previous</Link>}
              <span className="text-gray-500">Page {page} of {totalPages}</span>
              {page < totalPages && <Link href={`/videos?page=${page + 1}`} className="rounded-xl border border-gray-200 px-4 py-2 hover:border-orange-300">Next →</Link>}
            </nav>
          )}
        </div>
      </div>
    </>
  );
}
