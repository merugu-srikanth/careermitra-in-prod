import Link from "next/link";

export default function VideoNotFound() {
  return (
    <div className="min-h-[70vh] bg-white pt-32 pb-16 px-4 text-center">
      <h1 className="text-2xl font-extrabold text-slate-900">Video not found</h1>
      <p className="mt-2 text-gray-500">This video may have been moved or removed.</p>
      <Link href="/videos" className="mt-6 inline-flex rounded-xl bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-600">
        Browse all videos
      </Link>
    </div>
  );
}
