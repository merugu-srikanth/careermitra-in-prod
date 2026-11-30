import Link from "next/link";
import { generateCollectionPageSchema, generateItemListSchema, generateBreadcrumbSchema } from "@/utils/schemaHelpers";
import { getVisits, photoUrl, SITE_URL } from "./collegeData";
import CollegeCard from "./CollegeCard";

const PAGE_SIZE = 12;
const TITLE = "College Visits - Career Mitra Outreach";
const DESCRIPTION =
  "Photos from Career Mitra's college outreach visits — career guidance sessions on government jobs, apprenticeships and higher studies at colleges across Andhra Pradesh and Telangana.";

export async function generateMetadata({ searchParams }) {
  const sp = (await searchParams) ?? {};
  const page = Math.max(1, Number.parseInt(sp.page, 10) || 1);
  const url = page > 1 ? `${SITE_URL}/college-visits?page=${page}` : `${SITE_URL}/college-visits`;
  const { visits } = await getVisits({ page: 1, limit: 1 });
  const image = visits[0]?.cover_url ? photoUrl(visits[0].cover_url) : `${SITE_URL}/default_og_image.png`;
  return {
    title: page > 1 ? `${TITLE} (Page ${page})` : TITLE,
    description: DESCRIPTION,
    keywords: "career mitra college visits, career guidance session, college outreach, campus awareness program",
    alternates: { canonical: url },
    openGraph: { title: TITLE, description: DESCRIPTION, url, type: "website", siteName: "Career Mitra", images: [{ url: image }] },
    twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION, images: [image] },
  };
}

export default async function CollegeVisitsPage({ searchParams }) {
  const sp = (await searchParams) ?? {};
  const page = Math.max(1, Number.parseInt(sp.page, 10) || 1);
  const { visits, pagination } = await getVisits({ page, limit: PAGE_SIZE });
  const totalPages = pagination?.totalPages || 1;
  const totalPhotos = visits.reduce((n, v) => n + (v.photo_count || 0), 0);

  const schemas = [
    generateCollectionPageSchema({ name: TITLE, description: DESCRIPTION, url: "/college-visits" }),
    generateItemListSchema(visits.map((v) => ({ url: `/college-visits/${v.slug}`, name: v.college_name }))),
    generateBreadcrumbSchema([{ name: "Home", item: "/" }, { name: "College Visits", item: "/college-visits" }]),
  ].filter(Boolean);

  return (
    <>
      {schemas.map((s, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(s) }} />
      ))}
      <div className="min-h-screen bg-white pt-24 sm:pt-28 pb-16">
        {/* Header */}
        <section className="w-full mx-auto px-4 md:px-15">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[11px] text-gray-400">
            <Link href="/" className="hover:text-orange-500">Home</Link>
            <span className="text-gray-300">›</span>
            <span className="text-gray-500">College Visits</span>
          </nav>
          <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-3xl">
              <p className="text-xs font-bold uppercase tracking-widest text-orange-600">Career Mitra Outreach</p>
              <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                Our <span className="text-orange-600">College Visits</span>
              </h1>
              <p className="mt-2 text-sm text-gray-500 leading-relaxed">{DESCRIPTION}</p>
            </div>
            {pagination.total > 0 && (
              <div className="flex gap-3">
                <div className="rounded-2xl border border-orange-100 bg-orange-50 px-4 py-2.5 text-center">
                  <div className="text-xl font-extrabold text-orange-600">{pagination.total}</div>
                  <div className="text-[11px] font-semibold text-orange-700/80">Colleges</div>
                </div>
                {page === 1 && totalPages === 1 && (
                  <div className="rounded-2xl border border-gray-200 bg-gray-50 px-4 py-2.5 text-center">
                    <div className="text-xl font-extrabold text-slate-800">{totalPhotos}</div>
                    <div className="text-[11px] font-semibold text-gray-500">Photos</div>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Colleges */}
        <section aria-label="Colleges" className="w-full mx-auto px-4 md:px-15 mt-8">
          {visits.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-gray-200 p-12 text-center text-gray-400">College visit photos will appear here soon.</p>
          ) : (
            <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {visits.map((v, i) => <li key={v.id}><CollegeCard v={v} priority={i < 4} /></li>)}
            </ul>
          )}

          {totalPages > 1 && (
            <nav aria-label="Pagination" className="mt-10 flex items-center justify-center gap-3 text-sm">
              {page > 1 && <Link href={page === 2 ? "/college-visits" : `/college-visits?page=${page - 1}`} className="rounded-xl border border-gray-200 px-4 py-2 hover:border-orange-300">← Previous</Link>}
              <span className="text-gray-500">Page {page} of {totalPages}</span>
              {page < totalPages && <Link href={`/college-visits?page=${page + 1}`} className="rounded-xl border border-gray-200 px-4 py-2 hover:border-orange-300">Next →</Link>}
            </nav>
          )}
        </section>

        {/* Invite */}
        <section className="w-full mx-auto px-4 md:px-15 mt-14">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-3xl bg-slate-900 px-6 py-7 sm:px-10">
            <div>
              <h2 className="text-lg sm:text-xl font-extrabold text-white">Want a Career Mitra session at your college?</h2>
              <p className="mt-1 text-sm text-slate-300">Free guidance for students on government jobs, apprenticeships and career planning.</p>
            </div>
            <Link href="/contact-us" className="shrink-0 rounded-xl bg-orange-500 px-5 py-3 text-sm font-bold text-white hover:bg-orange-600">Invite us →</Link>
          </div>
        </section>
      </div>
    </>
  );
}
