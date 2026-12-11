"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import AdSenseUnit from "@/components/Ads/AdSenseUnit";
import { API_BASE_URL } from "@/utils/api";
import { ExamRow, ExamTableHead } from "@/components/exams/ExamTable";

const PAGE_SIZE = 20;
const RAIL_SLOT = "8664505684"; // AdSense "Sidebar-01"

// Side rails only where there is room beside the table.
const WIDE = "(min-width: 1280px)";
const subscribe = (onChange) => {
  const mql = window.matchMedia(WIDE);
  mql.addEventListener("change", onChange);
  return () => mql.removeEventListener("change", onChange);
};

// Only one rail may stay in view while scrolling (AdSense allows a single sticky unit).
function Rail({ show, sticky = false }) {
  return (
    <aside className="hidden xl:block">
      {show && (
        <div className={`w-40 ${sticky ? "sticky top-24" : ""}`}>
          <AdSenseUnit slot={RAIL_SLOT} format="vertical" contained />
        </div>
      )}
    </aside>
  );
}

/** All live exams; the next set loads as the visitor scrolls down. */
export default function ExamsClient({ initial }) {
  const [exams, setExams] = useState(initial?.items || []);
  const [page, setPage] = useState(initial ? 1 : 0); // last page loaded
  const [hasMore, setHasMore] = useState(initial ? initial.pagination.hasNextPage : true);
  const [failed, setFailed] = useState(false);
  const busy = useRef(false);
  const endRef = useRef(null);
  const wide = useSyncExternalStore(subscribe, () => window.matchMedia(WIDE).matches, () => false);

  const loadMore = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    setFailed(false);
    try {
      const res = await fetch(`${API_BASE_URL}/exams?page=${page + 1}&limit=${PAGE_SIZE}`);
      const json = await res.json();
      if (!json.success) throw new Error(json.message);
      setExams((current) => {
        const seen = new Set(current.map((e) => e.id));
        return [...current, ...json.data.items.filter((e) => !seen.has(e.id))];
      });
      setPage((p) => p + 1);
      setHasMore(json.data.pagination.hasNextPage);
    } catch {
      setFailed(true);
    } finally {
      busy.current = false;
    }
  }, [page]);

  useEffect(() => {
    const end = endRef.current;
    if (!end || !hasMore || failed) return;
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) loadMore(); },
      { rootMargin: "400px" }
    );
    observer.observe(end);
    return () => observer.disconnect();
  }, [loadMore, hasMore, failed]);

  return (
    <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-6 px-4 xl:grid-cols-[160px_minmax(0,1fr)_160px]">
      <Rail show={wide} />

      <div className="mx-auto w-full max-w-4xl min-w-0">
        <nav aria-label="Breadcrumb" className="text-xs text-slate-400">
          <Link href="/" className="hover:text-orange-600">Home</Link> › Exams
        </nav>
        <h1 className="mt-2 text-2xl md:text-3xl font-bold text-slate-900">Latest Exams &amp; Important Dates</h1>
        <p className="mt-2 text-sm text-slate-500">
          Application dates and exam dates of current exams, newest posting first. Always confirm on the official website before applying.
        </p>

        <div className="mt-5 overflow-hidden rounded-2xl border border-orange-100 bg-white shadow-sm">
          <table className="w-full table-fixed border-collapse">
            <ExamTableHead />
            <tbody>
              {exams.map((exam) => <ExamRow key={exam.id} exam={exam} details />)}
            </tbody>
          </table>
          {!exams.length && !hasMore && (
            <p className="px-4 py-10 text-center text-sm text-slate-500">No exams are listed right now. Please check back soon.</p>
          )}
        </div>

        <div ref={endRef} className="py-4 text-center text-sm text-slate-400" role="status">
          {failed ? (
            <button type="button" onClick={loadMore} className="rounded-xl border border-orange-200 px-4 py-2 font-semibold text-orange-600">
              Could not load exams — try again
            </button>
          ) : hasMore ? "Loading exams…" : exams.length > PAGE_SIZE ? "You have seen all the exams." : null}
        </div>
      </div>

      <Rail show={wide} sticky />
    </div>
  );
}
