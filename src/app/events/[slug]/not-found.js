import Link from "next/link";

export default function CollegeVisitNotFound() {
  return (
    <div className="min-h-[70vh] bg-white pt-32 pb-16 px-4 text-center">
      <h1 className="text-2xl font-extrabold text-slate-900">College visit not found</h1>
      <p className="mt-2 text-gray-500">This page may have been moved or removed.</p>
      <Link href="/events?tab=images" className="mt-6 inline-flex rounded-xl bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-600">
        See all college visits
      </Link>
    </div>
  );
}
