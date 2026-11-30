import Link from "next/link";
import { photoUrl, formatDate } from "./collegeData";

const Pin = () => (
  <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    <path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" />
  </svg>
);
const Camera = () => (
  <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    <path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" />
  </svg>
);

/** College card: photo collage (cover + 2 small) → opens the college page. */
export default function CollegeCard({ v, priority = false }) {
  const t = v.preview_photos || [];
  const extra = v.photo_count - 3;
  return (
    <Link href={`/college-visits/${v.slug}`}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white hover:border-orange-300 hover:shadow-xl transition-all">
      <span className="grid aspect-16/10 grid-cols-3 grid-rows-2 gap-0.5 overflow-hidden bg-gray-100">
        {t[0] && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photoUrl(t[0].url)} alt={t[0].caption || v.college_name} loading={priority ? "eager" : "lazy"}
            className={`${t.length > 1 ? "col-span-2" : "col-span-3"} row-span-2 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105`} />
        )}
        {t.slice(1, 3).map((p, i) => (
          <span key={p.id} className={`relative block overflow-hidden ${t.length === 2 ? "row-span-2" : ""}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photoUrl(p.url)} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
            {i === 1 && extra > 0 && (
              <span className="absolute inset-0 flex items-center justify-center bg-black/50 text-lg font-extrabold text-white">+{extra}</span>
            )}
          </span>
        ))}
      </span>
      <span className="flex flex-1 flex-col p-4">
        <span className="line-clamp-2 font-bold leading-snug text-slate-900 group-hover:text-orange-600">{v.college_name}</span>
        <span className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-500">
          {v.location && <span className="inline-flex items-center gap-1"><Pin />{v.location}</span>}
          {v.visit_date && <time dateTime={v.visit_date}>{formatDate(v.visit_date)}</time>}
        </span>
        <span className="mt-auto pt-3 flex items-center justify-between text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-2.5 py-1 font-semibold text-orange-700"><Camera />{v.photo_count} photo{v.photo_count === 1 ? "" : "s"}</span>
          <span className="font-semibold text-orange-600 group-hover:translate-x-0.5 transition-transform">View photos →</span>
        </span>
      </span>
    </Link>
  );
}
