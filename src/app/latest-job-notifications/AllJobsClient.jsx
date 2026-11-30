"use client";

import { useState, useMemo, useRef, useEffect, Suspense } from "react";
import { createPortal } from "react-dom";
import { useSearchParams } from "next/navigation";
import AllJobCard from "@/components/AllJobCard";

import { generateCollectionPageSchema, generateItemListSchema, generateTableSchema } from "@/utils/schemaHelpers";
import { getDeadlineStatusText, isDeadlineExpired, getDeadlineDayDifference } from "@/utils/jobDeadline";
import { formatISTDateNumeric } from "@/utils/istDate";
import { useJobs, mapUnifiedJob } from "@/context/JobContext";
import { useAuth } from "@/context/AuthContext";
import { PUBLIC_API_BASE_URL, JOBS_LIST_DEFAULT_QUERY, buildJobsListUrl, buildJobsListingUrl } from "@/utils/api";
import JobsSeoArticle from "./JobsSeoArticle";
import JobFilterSidebar, { ActiveFilterPills, ClosingSegment, JobFilterMobileBar, JobFilterSheet, changeClosingWithin } from "@/components/jobs/JobFilterPanel";
import { ChevronLeft, ChevronRight, MapPin } from "lucide-react";
// import JobQuickFilters from "@/components/jobs/JobQuickFilters"; // Department chips — hidden for now
import JobTabs from "@/components/jobs/JobTabs";
import JobsVideoCards from "@/components/jobs/JobsVideoCards";
import useJobFilterOptions from "@/components/jobs/useJobFilterOptions";
import { JobCardsSkeleton, JobTableSkeleton } from "@/components/skeletons/Skeletons";
import {
  EMPTY_JOB_FILTERS, DEFAULT_JOB_FILTERS, isDefaultJobFilters, SORT_OPTIONS, filtersFromSearchParams, filtersToApiParams, filtersToUrlQuery, countActiveFilters,
  ALL_INDIA, joinStates, toggleState, statesLabel,
} from "@/utils/jobFilters";


// ── Icons ─────────────────────────────────────────────────────────────────────
const SearchIcon = () => (
  <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" className="text-gray-400 shrink-0">
    <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
  </svg>
);
const ChevLeft = () => (
  <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
    <polyline points="15 18 9 12 15 6" />
  </svg>
);
const ChevRight = () => (
  <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
    <polyline points="9 18 15 12 9 6" />
  </svg>
);
const XIcon = () => (
  <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
    <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);
const BriefcaseEmptyIcon = () => (
  <svg width="56" height="56" fill="none" stroke="currentColor" strokeWidth="1.2" viewBox="0 0 24 24" className="text-orange-200 mx-auto mb-4">
    <rect x="2" y="7" width="20" height="14" rx="2" /><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2" />
  </svg>
);
const GridIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <rect x="3" y="3" width="7" height="7" rx="1" />
    <rect x="14" y="3" width="7" height="7" rx="1" />
    <rect x="3" y="14" width="7" height="7" rx="1" />
    <rect x="14" y="14" width="7" height="7" rx="1" />
  </svg>
);
const TableIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <rect x="3" y="3" width="18" height="18" rx="2" />
    <line x1="3" y1="9" x2="21" y2="9" />
    <line x1="3" y1="15" x2="21" y2="15" />
    <line x1="9" y1="3" x2="9" y2="21" />
    <line x1="15" y1="3" x2="15" y2="21" />
  </svg>
);
const DownloadIcon = () => (
  <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <polyline points="7 10 12 15 17 10" />
    <line x1="12" y1="15" x2="12" y2="3" />
  </svg>
);
const CalendarIcon = () => (
  <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
    <rect x="3" y="4" width="18" height="18" rx="2" />
    <line x1="8" y1="2" x2="8" y2="6" />
    <line x1="16" y1="2" x2="16" y2="6" />
    <line x1="3" y1="10" x2="21" y2="10" />
  </svg>
);
const LocationIcon = () => (
  <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
    <circle cx="12" cy="10" r="3" />
  </svg>
);
const BuildingIcon = () => (
  <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
    <rect x="4" y="2" width="16" height="20" rx="2" />
    <line x1="9" y1="8" x2="15" y2="8" />
    <line x1="9" y1="12" x2="15" y2="12" />
    <line x1="9" y1="16" x2="13" y2="16" />
  </svg>
);
const UsersIcon = () => (
  <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
  </svg>
);
const GraduationIcon = () => (
  <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
    <path d="M12 3L1 9l11 6 11-6-11-6z" />
    <path d="M5 13v6a8 8 0 0 0 14 0v-6" />
  </svg>
);

const ITEMS_PER_PAGE = JOBS_LIST_DEFAULT_QUERY.limit;
const JOB_TYPE_TABS = [
  { key: "jobs", label: "Jobs" },
  { key: "internship", label: "Internships" },
  { key: "skillup", label: "Skillup" },
  // { key: "jobs", label: "jobs" },
];

const normalizeExternalUrl = (value) => {
  if (!value || typeof value !== "string") return "";
  const v = value.trim();
  if (!v) return "";
  return /^https?:\/\//i.test(v) ? v : `https://${v}`;
};

// Always the IST calendar day, whatever the visitor's timezone.
const formatDateDDMMYYYY = (value) => (value ? formatISTDateNumeric(value) || value : "-");

// ── Pagination ─────────────────────────────────────────────────────────────────
function Pagination({ current, total, onChange }) {
  if (total <= 1) return null;
  const pages = [];
  const delta = 2;
  const left = Math.max(2, current - delta);
  const right = Math.min(total - 1, current + delta);

  pages.push(1);
  if (left > 2) pages.push("...");
  for (let i = left; i <= right; i++) pages.push(i);
  if (right < total - 1) pages.push("...");
  if (total > 1) pages.push(total);

  return (
    <div className="flex items-center justify-center gap-1.5 pt-12">
      <button
        onClick={() => onChange(current - 1)}
        disabled={current === 1}
        className="w-9 h-9 flex items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-500 hover:border-orange-300 hover:text-orange-500 disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-200"
      >
        <ChevLeft />
      </button>
      {pages.map((p, i) =>
        p === "..." ? (
          <span key={`e${i}`} className="w-9 h-9 flex items-center justify-center text-gray-400 text-sm">…</span>
        ) : (
          <button
            key={p}
            onClick={() => onChange(p)}
            className={`w-9 h-9 rounded-xl text-sm font-bold transition-all duration-200
              ${p === current
                ? "bg-orange-500 text-white shadow-md shadow-orange-200 scale-110"
                : "bg-white border border-gray-200 text-gray-600 hover:border-orange-300 hover:text-orange-500"
              }`}
          >
            {p}
          </button>
        )
      )}
      <button
        onClick={() => onChange(current + 1)}
        disabled={current === total}
        className="w-9 h-9 flex items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-500 hover:border-orange-300 hover:text-orange-500 disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-200"
      >
        <ChevRight />
      </button>
    </div>
  );
}

// ── Table View Component ──────────────────────────────────────────────────────
/** "Karnataka · Bengaluru", "All India" — district only when it names a real place. */
const jobPlace = (job) => {
  const state = String(job?.state || "").trim();
  const district = String(job?.district || "").trim();
  const realDistrict = district && !/all india|multiple/i.test(district) && district !== state;
  return [state, realDistrict ? district : ""].filter(Boolean).join(" · ");
};

/** "Experienced · 3 years" — shown only while an Experience filter is on. */
const jobExperience = (job) => [job?.experienceLevel, job?.experienceYears].filter(Boolean).join(" · ") || "-";

function TableView({ jobs, onApply, onViewNotification, onViewQual, startIndex = 0, showExperience = false }) {
  const containerRef = useRef(null);

  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = 0;
    }
  }, [startIndex]);

  const scrollerRef = useRef(null);
  const [edges, setEdges] = useState({ left: false, right: false });
  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const update = () => setEdges({ left: el.scrollLeft > 4, right: el.scrollLeft + el.clientWidth < el.scrollWidth - 4 });
    update();
    el.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => { el.removeEventListener("scroll", update); window.removeEventListener("resize", update); };
  }, [jobs]);
  const nudge = (dir) => scrollerRef.current?.scrollBy({ left: dir * 320, behavior: "smooth" });
  const sideArrow = "absolute top-1/2 -translate-y-1/2 z-30 w-9 h-9 flex items-center justify-center rounded-full bg-white/95 border border-orange-200 text-orange-600 shadow-lg hover:bg-orange-500 hover:text-white transition-colors";

  return (
    <div className="relative">
    {edges.left && <button type="button" aria-label="Scroll left" onClick={() => nudge(-1)} className={`${sideArrow} -left-3`}><ChevronLeft size={18} /></button>}
    {edges.right && <button type="button" aria-label="Scroll right" onClick={() => nudge(1)} className={`${sideArrow} -right-3`}><ChevronRight size={18} /></button>}
    <div ref={scrollerRef} className="overflow-x-auto rounded-2xl border border-gray-200 bg-white shadow-sm">
      <div ref={containerRef} className="overflow-y-auto max-h-[70vh]">
        <table className="min-w-full table-fixed divide-y divide-gray-200">
          <thead className="bg-linear-to-r from-orange-50 to-amber-50 sticky top-0 z-20 isolate">
            <tr>
              <th scope="col" className="w-10 px-2 py-3 border border-amber-300 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">s no</th>
              <th scope="col" className={`${showExperience ? "w-[28%]" : "w-[34%]"} px-2 py-3 border border-amber-300 text-left text-xs font-bold text-gray-600 uppercase tracking-wider`}>Job Title</th>
              <th scope="col" className="w-[16%] px-2 py-3 border border-amber-300 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">Qualification</th>
              <th scope="col" className="w-[8%] px-2 py-3 border border-amber-300 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">Posts</th>
              <th scope="col" className="w-[8%] px-2 py-3 border border-amber-300 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">Age Limit</th>
              {showExperience && (
                <th scope="col" className="w-[10%] px-2 py-3 border border-amber-300 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">Experience</th>
              )}
              {/* <th scope="col" className="px-2 py-3 border border-amber-300 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">Location</th> */}
              <th scope="col" className="w-[14%] px-2 py-3 border border-amber-300 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">Dates</th>
              <th scope="col" className="w-[14%] px-2 py-3 border border-amber-300 text-center text-xs font-bold text-gray-600 uppercase tracking-wider">Action</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-100">
            {jobs.map((job, idx) => {
              const isExpired = isDeadlineExpired(job.lastDate);
              const isActive = !isExpired;
              const deadlineStatusText = getDeadlineStatusText(job.lastDate);
              const isExpiryAlert = String(deadlineStatusText || "").toLowerCase().includes("expires");
              return (
                <tr key={job.id} className="hover:bg-orange-50/30 transition-colors duration-150 group">
                  <td className="px-2 py-3 border border-amber-300 align-top text-sm text-gray-400 font-mono">{startIndex + idx + 1}</td>
                  <td className="px-2 py-3 border border-amber-300 align-top">
                    <div className="text-sm font-bold text-gray-800 group-hover:text-orange-600 transition-colors whitespace-normal wrap-break-word leading-snug">
                      {job.title}
                    </div>
                    <div className="flex items-center gap-1.5 text-sm text-gray-500 mt-1">
                      <BuildingIcon />
                      <span className="whitespace-normal wrap-break-word leading-snug">{job.org}</span>
                    </div>
                    {jobPlace(job) && (
                      <div className="flex items-center gap-1.5 text-xs text-gray-500 mt-1">
                        <LocationIcon />
                        <span className={`font-semibold ${job.state === "All India" ? "text-blue-600" : "text-emerald-700"}`}>{jobPlace(job)}</span>
                      </div>
                    )}
                  </td>
                  <td className="px-2 py-3 border border-amber-300 align-top">
                    <div className="text-xs text-gray-600 leading-snug">
                      {job.qualifications && job.qualifications.length > 45
                        ? `${job.qualifications.substring(0, 45)}...`
                        : (job.qualifications || "-")}
                    </div>
                    {((job.qualifications && job.qualifications.length > 45) || job.qualificationLevel) && (
                      <button
                        onClick={() => onViewQual({
                          title: job.title,
                          org: job.org,
                          qualifications: job.qualifications,
                          qualificationLevel: job.qualificationLevel,
                          qualificationStream: job.qualificationStream,
                        })}
                        className="mt-1 text-[11px] font-semibold text-orange-500 hover:text-orange-700 hover:underline transition-colors"
                      >
                        View More ↓
                      </button>
                    )}
                  </td>
                  <td className="px-2 py-3 border border-amber-300 align-top">
                    <div className="flex items-center gap-1.5">
                      <UsersIcon />
                      <span className="text-sm font-semibold text-gray-700">{job.noOfPosts?.toLocaleString()}</span>
                    </div>
                  </td>
                  <td className="px-2 py-3 border border-amber-300 align-top text-sm text-gray-600 whitespace-normal wrap-break-word">{job.age} years</td>
                  {showExperience && (
                    <td className="px-2 py-3 border border-amber-300 align-top text-xs leading-snug">
                      <div className="font-semibold text-gray-700">{job.experienceLevel || "-"}</div>
                      {job.experienceYears && <div className="mt-0.5 text-gray-500">{job.experienceYears}</div>}
                    </td>
                  )}
                  {/* <td className="px-2 py-3 border border-amber-300 whitespace-nowrap">
                    <div className="flex items-center gap-1.5">
                      <LocationIcon />
                      <span className="text-sm text-gray-600">{job.location || "All India"}</span>
                    </div>
                  </td> */}
                  <td className="px-2 py-3 border border-amber-200 align-top">
                    <div className="flex flex-col gap-2 text-xs leading-snug">
                      <div className="flex items-start gap-1.5 text-gray-600">
                        <span className="mt-0.5 shrink-0"><CalendarIcon /></span>
                        <div className="min-w-0 whitespace-normal wrap-break-word">
                          <span className="font-semibold text-gray-500">Start Date:</span>{" "}
                          <span className="font-medium text-gray-700">{formatDateDDMMYYYY(job.postedDate)}</span>
                        </div>
                      </div>
                      <div className="flex items-start gap-1.5">
                        <span className="mt-0.5 shrink-0"><CalendarIcon /></span>
                        <div className="min-w-0 flex flex-col gap-1">
                          <span className={`font-semibold whitespace-normal wrap-break-word ${isExpired ? "text-red-600" : "text-orange-700"}`}>
                            Deadline: {formatDateDDMMYYYY(job.lastDate)}
                          </span>
                          {deadlineStatusText && (
                            <span
                              className={`inline-flex w-fit items-center rounded-full px-2 py-0.5 text-[11px] font-bold border ${isExpiryAlert
                                ? "bg-amber-100 text-amber-800 border-amber-300 animate-pulse"
                                : isExpired
                                  ? "bg-red-100 text-red-700 border-red-300"
                                  : "bg-green-100 text-green-700 border-green-300"
                                }`}
                            >
                              {deadlineStatusText}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-2 py-3 border border-amber-300 align-top text-center">
                    <div className="flex flex-col items-stretch justify-center gap-1.5">
                      <button
                        onClick={() => onViewNotification(job.notificationUrl, isExpired)}
                        disabled={!isActive || !job.notificationUrl}
                        className={`text-xs font-bold px-2 py-1.5 rounded-lg transition-all duration-200 whitespace-normal wrap-break-word leading-tight
                          ${isActive && job.notificationUrl
                            ? "bg-green-500 hover:bg-green-600 text-white shadow-sm hover:shadow-md"
                            : "bg-gray-100 text-gray-400 cursor-not-allowed"
                          }`}
                      >
                        View Notification
                      </button>
                      <button
                        onClick={() => onApply(job.applyLink, isExpired)}
                        disabled={!isActive}
                        className={`text-xs font-bold px-2 py-1.5 rounded-lg transition-all duration-200 whitespace-normal wrap-break-word leading-tight
                          ${isActive
                            ? "bg-orange-500 hover:bg-orange-600 text-white shadow-sm hover:shadow-md"
                            : "bg-gray-100 text-gray-400 cursor-not-allowed"
                          }`}
                      >
                        {isActive ? "Apply" : "Closed"}
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
    </div>
  );
}

// Reads the ?q= navbar-search param and reports it up via a callback. Kept as
// its own leaf component (never inlined into AllJobs) specifically so that
// calling useSearchParams() only forces THIS component to bail out of
// static/ISR rendering — not the whole AllJobs tree it sits inside. If
// useSearchParams() were called directly in AllJobs, Next has no choice but
// to defer AllJobs' entire output (including the server-seeded job table) to
// client-side-only rendering, which would silently undo the SSR/ISR fix
// below. Suspense fallback is null since there's nothing to visually show —
// it never renders a placeholder, only ever real (or absent) output.
function QueryPrefill({ onQuery, onFilters }) {
  const searchParams = useSearchParams();
  useEffect(() => {
    const q = searchParams.get("q");
    if (q) onQuery(q);
    // Shared filter links: ?state=Telangana&qualificationLevel=Graduation&sort=deadline ...
    const sort = searchParams.get("sort");
    onFilters(filtersFromSearchParams(searchParams), SORT_OPTIONS.some((o) => o.value === sort) ? sort : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}

// Client-side order for the loaded dataset — same keys as the API's sort.
const compareJobs = (sortBy) => (a, b) => {
  if (sortBy === "deadline") {
    if (!a.lastDate) return b.lastDate ? 1 : 0;
    if (!b.lastDate) return -1;
    return a.lastDate.localeCompare(b.lastDate);
  }
  if (sortBy === "posts") return (Number(b.noOfPosts) || 0) - (Number(a.noOfPosts) || 0);
  if (sortBy === "title") return String(a.title).localeCompare(String(b.title));
  // latest: posted date (IST day), then creation time
  return String(b.postedDate || "").localeCompare(String(a.postedDate || ""))
    || new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
};

// ── Main Page ──────────────────────────────────────────────────────────────────
// initialJobs/initialTotalItems — server-fetched (page.js) default listing
// view (page 1, no filters), seeded here so first paint has real rows instead
// of the loading skeleton. initialError is set when that server fetch failed;
// in that case we deliberately fall back to the normal client-side fetch
// below rather than trusting empty initial data.
export default function AllJobs({ initialJobs = [], initialTotalItems = 0, initialError = null }) {
  const { token } = useAuth();

  const hasServerData = initialError == null;

  // Server-side jobs states
  const [jobs, setJobs] = useState(hasServerData ? initialJobs : []);
  const [loading, setLoading] = useState(!hasServerData);
  const [error, setError] = useState(null);
  const [totalItems, setTotalItems] = useState(hasServerData ? initialTotalItems : 0);
  const [tabCounts, setTabCounts] = useState({ jobs: 0, internship: 0, skillup: 0 });

  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState(JOBS_LIST_DEFAULT_QUERY.categoryId);
  const [qualModal, setQualModal] = useState(null); // stores qualification text to show in modal
  const [sortBy, setSortBy] = useState(JOBS_LIST_DEFAULT_QUERY.sort);
  const [jobType, setJobType] = useState(JOBS_LIST_DEFAULT_QUERY.jobType);
  const [page, setPage] = useState(JOBS_LIST_DEFAULT_QUERY.page);
  // Filter panel (state, qualification, category, sector, language, age, status) — kept in the URL.
  // Starts on Telangana (DEFAULT_JOB_FILTERS) — the server pre-fetched exactly this view.
  const [filters, setFilters] = useState(JOBS_LIST_DEFAULT_QUERY.filters);
  const [sheet, setSheet] = useState(null); // mobile filters sheet: null | "filters" | "state"
  const filterKey = JSON.stringify(filtersToApiParams(filters));
  const urlReadyRef = useRef(false);
  const { options: filterOptions } = useJobFilterOptions(jobType, filters);

  // Consumed exactly once, on the effect's very first run. Since page/jobType/
  // sortBy/selectedCategory are all seeded directly from JOBS_LIST_DEFAULT_QUERY
  // above, that first run is structurally guaranteed to request the identical
  // query the server already fetched — this isn't inferred from timing, it's
  // the same constant on both sides. Only skips when the server fetch actually
  // succeeded; a failed server fetch (hasServerData === false) leaves this
  // false so the normal client fetch runs and can recover.
  const skipInitialFetchRef = useRef(hasServerData);
  const [viewMode, setViewMode] = useState("auto"); // "auto" | "grid" | "table"

  // Full dataset cache used for smart client-side search (backend `search`
  // param only does a single-string substring match, so multi-word queries
  // like "civil aviation" return nothing server-side).
  const [allJobs, setAllJobs] = useState([]);
  const [allLoaded, setAllLoaded] = useState(false);
  const [allLoading, setAllLoading] = useState(false);
  const [searchError, setSearchError] = useState(null);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const searchBarRef = useRef(null);
  const [dropdownRect, setDropdownRect] = useState(null);

  const trimmedSearch = search.trim();
  const isSearchMode = trimmedSearch.length > 0;

  const activeFilterCount = countActiveFilters(filters);
  const hasFilters = Boolean(search || selectedCategory || activeFilterCount || sortBy !== "latest" || jobType !== "jobs");

  const changeFilter = (key, value) => {
    setFilters((prev) => {
      const next = { ...prev, [key]: value };
      if (key === "state") {
        next.state = joinStates([value]); // several states, comma-separated; "All India" = every job
        next.district = "";
        next.includeAllIndia = true; // picked states + nationwide (All India) jobs
      }
      if (key === "qualificationLevel") next.qualificationStream = "";
      return next;
    });
    setPage(1);
  };
  // Several keys at once (tabs, state picker).
  const patchFilters = (patch) => {
    setFilters((prev) => ({ ...prev, ...patch }));
    setPage(1);
  };
  // Sidebar / sheet work on a draft = { ...filters, category, sort } and apply it in one go.
  const appliedDraft = useMemo(() => ({ ...filters, category: selectedCategory, sort: sortBy }), [filters, selectedCategory, sortBy]);
  const applyFilters = ({ category, sort, ...next }) => {
    setFilters({ ...EMPTY_JOB_FILTERS, ...next });
    setSelectedCategory(category);
    setSortBy(sort);
    setPage(1);
  };
  const removeFilter = (key) => {
    if (key === "category") { setSelectedCategory(""); setPage(1); return; }
    if (key === "closingWithin") { changeClosingWithin("", sortBy, changeFilter, setSortBy); return; }
    if (key.startsWith("state:")) { changeFilter("state", toggleState(filters.state, key.slice(6))); return; }
    changeFilter(key, "");
  };
  // "Change state": the sidebar's state box on desktop, the state picker on mobile.
  const openStateChooser = () => {
    const select = document.getElementById("job-filter-state");
    if (select && window.matchMedia("(min-width: 1024px)").matches) {
      select.focus();
      select.click(); // opens the state list
    } else {
      setSheet("state");
    }
  };

  // Keep the URL in step with the filters so the link can be shared.
  useEffect(() => {
    if (!urlReadyRef.current || typeof window === "undefined") return;
    // The default (Telangana) view keeps a clean URL.
    const qs = filtersToUrlQuery(isDefaultJobFilters(filters) ? EMPTY_JOB_FILTERS : filters, { q: search, sort: sortBy });
    const next = `${window.location.pathname}${qs ? `?${qs}` : ""}`;
    if (next !== `${window.location.pathname}${window.location.search}`) window.history.replaceState(null, "", next);
  }, [filters, sortBy, search]);

  // Fetch dynamic tab counts on search change
  useEffect(() => {
    const fetchCounts = async () => {
      try {
        const types = ["jobs", "internship", "skillup"];
        const counts = { jobs: 0, internship: 0, skillup: 0 };
        await Promise.all(
          types.map(async (type) => {
            const url = buildJobsListingUrl(PUBLIC_API_BASE_URL, type, { page: 1, limit: 1, search });
            const res = await fetch(url);
            const json = await res.json();
            if (json.success) {
              counts[type] = json.data?.pagination?.total ?? 0;
            }
          })
        );
        setTabCounts(counts);
      } catch (err) {
        console.error("Failed to fetch tab counts:", err);
      }
    };
    fetchCounts();
  }, [search]);

  // Fetch jobs jobs on state change (skipped while a client-side search is active)
  useEffect(() => {
    if (isSearchMode) return;
    if (skipInitialFetchRef.current) {
      // The server already fetched this exact default view for first paint —
      // skip the redundant duplicate request. Only ever fires once: every
      // later run of this effect (page/filter changes) finds the ref already
      // false and fetches normally.
      skipInitialFetchRef.current = false;
      return;
    }
    const fetchPageJobs = async () => {
      setLoading(true);
      setError(null);
      try {
        const url = buildJobsListUrl(PUBLIC_API_BASE_URL, {
          page,
          limit: ITEMS_PER_PAGE,
          sort: sortBy,
          jobType,
          categoryId: selectedCategory,
          filters,
        });
        const res = await fetch(url);
        const json = await res.json();
        if (json.success) {
          const mapped = (json.data?.jobs || []).map(mapUnifiedJob);
          setJobs(mapped);
          setTotalItems(json.data?.pagination?.total ?? mapped.length);
        } else {
          setError(json.message || "Failed to load jobs");
        }
      } catch (err) {
        setError("Error connecting to server");
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchPageJobs();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- filterKey stands for `filters`
  }, [page, jobType, sortBy, selectedCategory, isSearchMode, filterKey]);

  // Fetch the entire (current job_type's) dataset once, lazily, on first search
  // keystroke, so search can match "anything" across every field, not just title.
  const allRequestRef = useRef(0);
  const fetchAllForSearch = async () => {
    const requestId = ++allRequestRef.current;
    try {
      setAllLoading(true);
      setSearchError(null);

      const apiFilters = filtersToApiParams(filters);
      const pageUrl = (p) => buildJobsListingUrl(PUBLIC_API_BASE_URL, jobType, { limit: 100, sort: "latest", page: p, ...apiFilters });
      const first = await fetch(pageUrl(1));
      const firstJson = await first.json();
      if (!firstJson.success) throw new Error(firstJson.message || "Failed to load jobs");

      let items = (firstJson.data?.jobs || []).map(mapUnifiedJob);
      const totalPagesAll = firstJson.data?.pagination?.totalPages || 1;

      if (totalPagesAll > 1) {
        const pagePromises = [];
        for (let p = 2; p <= totalPagesAll; p++) {
          pagePromises.push(fetch(pageUrl(p)).then((r) => r.json()));
        }
        const results = await Promise.all(pagePromises);
        results.forEach((r) => {
          if (r.success) items = items.concat((r.data?.jobs || []).map(mapUnifiedJob));
        });
      }

      if (requestId !== allRequestRef.current) return; // a newer filter change won
      setAllJobs(items);
      setAllLoaded(true);
    } catch (err) {
      console.error("Error fetching jobs for search:", err);
      if (requestId === allRequestRef.current) setSearchError("Unable to load jobs for search.");
    } finally {
      if (requestId === allRequestRef.current) setAllLoading(false);
    }
  };

  // Fetched eagerly on mount (not just lazily on search) because the category
  // dropdown's option list is also derived from this same dataset — the API
  // has no standalone "job categories" endpoint, and the categories previously
  // shown here came from the unrelated blog taxonomy (`/api/blogs/filters`),
  // whose ids never matched a real job's category_id, so the filter always
  // silently returned zero jobs.
  // ...and fetched again (server-filtered) whenever the filter panel changes.
  useEffect(() => {
    fetchAllForSearch();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- filterKey stands for `filters`
  }, [filterKey, jobType]);

  const categoriesList = useMemo(() => {
    const map = new Map();
    allJobs.forEach((job) => {
      if (job.categoryId && job.category && !map.has(job.categoryId)) {
        map.set(job.categoryId, job.category);
      }
    });
    return Array.from(map, ([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name));
  }, [allJobs]);

  // Relevance-ranked, multi-field, multi-word client-side search
  const scoreAndFilter = (list, words) =>
    list
      .map((job) => {
        const haystack = [job.title, job.org, job.category, job.qualifications]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        const score = words.reduce((acc, w) => acc + (haystack.includes(w) ? 1 : 0), 0);
        return { job, score };
      })
      .filter((entry) => entry.score > 0);

  const searchMatches = useMemo(() => {
    if (!isSearchMode) return [];
    const words = trimmedSearch.toLowerCase().split(/\s+/).filter(Boolean);
    const filtered = selectedCategory
      ? allJobs.filter((job) => job.categoryId === selectedCategory)
      : allJobs;

    const scored = scoreAndFilter(filtered, words);
    scored.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return compareJobs(sortBy)(a.job, b.job);
    });

    return scored.map((entry) => entry.job);
  }, [isSearchMode, trimmedSearch, allJobs, selectedCategory, sortBy]);

  // Live suggestion dropdown shown right under the search box (top 8 matches)
  const suggestions = useMemo(() => {
    if (!trimmedSearch || !allLoaded) return [];
    const words = trimmedSearch.toLowerCase().split(/\s+/).filter(Boolean);
    const scored = scoreAndFilter(allJobs, words);
    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, 8).map((entry) => entry.job);
  }, [trimmedSearch, allLoaded, allJobs]);

  // Track the search bar's on-screen position so the suggestions dropdown can
  // be portaled to <body> and escape the hero section's `overflow-hidden`
  // (used for its decorative blur circles), which was clipping the dropdown.
  useEffect(() => {
    if (!showSuggestions || !trimmedSearch) return;
    const updateRect = () => {
      if (!searchBarRef.current) return;
      const rect = searchBarRef.current.getBoundingClientRect();
      setDropdownRect({ top: rect.bottom + 8, left: rect.left, width: rect.width });
    };
    updateRect();
    window.addEventListener("resize", updateRect);
    window.addEventListener("scroll", updateRect, true);
    return () => {
      window.removeEventListener("resize", updateRect);
      window.removeEventListener("scroll", updateRect, true);
    };
  }, [showSuggestions, trimmedSearch]);

  const [statusFilter, setStatusFilter] = useState("all"); // "all" | "active" | "expired"

  // Dynamic Active & Expired Counts from currently loaded jobs or full dataset
  const { activeCount, expiredCount, totalCount } = useMemo(() => {
    const list = (allLoaded && allJobs.length > 0)
      ? allJobs
      : (jobs && jobs.length > 0 ? jobs : []);

    let active = 0;
    let expired = 0;
    for (const job of list) {
      if (isDeadlineExpired(job.lastDate)) {
        expired++;
      } else {
        active++;
      }
    }

    if (!allLoaded && totalItems > 0 && list.length > 0) {
      const activeRatio = active / list.length;
      active = Math.round(totalItems * activeRatio);
      expired = totalItems - active;
    }

    return {
      activeCount: active,
      expiredCount: expired,
      totalCount: totalItems || list.length,
    };
  }, [allLoaded, allJobs, jobs, totalItems]);

  const filteredJobsList = useMemo(() => {
    let list = isSearchMode ? searchMatches : (allLoaded && allJobs.length > 0 ? allJobs : jobs);

    if (!isSearchMode && selectedCategory) {
      list = list.filter((job) => job.categoryId === selectedCategory);
    }

    if (statusFilter === "active") {
      list = list.filter((job) => !isDeadlineExpired(job.lastDate));
    } else if (statusFilter === "expired") {
      list = list.filter((job) => isDeadlineExpired(job.lastDate));
    }

    if (!isSearchMode && allLoaded && allJobs.length > 0) {
      list = [...list].sort(compareJobs(sortBy));
    }

    return list;
  }, [isSearchMode, searchMatches, allLoaded, allJobs, jobs, selectedCategory, statusFilter, sortBy]);

  const displayedJobs = (allLoaded && allJobs.length > 0) || isSearchMode || statusFilter !== "all" || selectedCategory
    ? filteredJobsList.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE)
    : jobs;
  const displayedTotalItems = (allLoaded && allJobs.length > 0) || isSearchMode || statusFilter !== "all" || selectedCategory
    ? filteredJobsList.length
    : totalItems;
  const displayedTotalPages = Math.max(1, Math.ceil(displayedTotalItems / ITEMS_PER_PAGE));
  const displayedLoading = isSearchMode ? allLoading && !allLoaded : loading;
  const displayedError = isSearchMode ? searchError : error;

  const handlePageChange = (p) => {
    setPage(p);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const clearFilters = (base = EMPTY_JOB_FILTERS) => {
    setSearch("");
    setSelectedCategory("");
    setStatusFilter("all");
    setFilters(base);
    setSortBy("latest");
    setJobType("jobs");
    setPage(1);
  };
  const resetFilters = () => clearFilters(DEFAULT_JOB_FILTERS);

  const handleApply = (applyLink, isExpired) => {
    if (isExpired) return;
    const url = normalizeExternalUrl(applyLink);
    if (!url) return;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const handleViewNotification = (notificationUrl, isExpired) => {
    if (isExpired || !notificationUrl) return;
    const url = normalizeExternalUrl(notificationUrl);
    if (!url) return;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  // Table schema mirrors the desktop <table> in TableView — only generated
  // when that table is actually the visible view, so structured data never
  // claims a table exists when the grid view (or an error/empty/loading
  // state) is what's really on screen.
  const tableSchema = useMemo(() => {
    if (viewMode !== "table" || displayedLoading || displayedError || displayedJobs.length === 0) return null;
    return generateTableSchema({
      name: "Latest Government Job Notifications",
      description: "Verified government vacancies from top organisations across India, updated regularly.",
      url: "/latest-job-notifications",
      headers: ["S No", "Job Title", "Organization", "Qualification", "Posts", "Age Limit", "Start Date", "Deadline"],
      rows: displayedJobs.map((job, idx) => [
        String((page - 1) * ITEMS_PER_PAGE + idx + 1),
        job.title || "N/A",
        job.org || "N/A",
        job.qualifications || "N/A",
        job.noOfPosts != null ? String(job.noOfPosts) : "N/A",
        job.age ? `${job.age} years` : "N/A",
        formatDateDDMMYYYY(job.postedDate),
        formatDateDDMMYYYY(job.lastDate),
      ]),
    });
  }, [viewMode, displayedLoading, displayedError, displayedJobs, page]);

  return (
    <div className="min-h-screen bg-linear-to-br from-orange-50/40 via-white to-green-50/20">
      <Suspense fallback={null}>
        <QueryPrefill
          onQuery={setSearch}
          onFilters={(fromUrl, sortFromUrl) => {
            if (countActiveFilters(fromUrl)) setFilters(fromUrl);
            if (sortFromUrl) setSortBy(sortFromUrl);
            urlReadyRef.current = true;
          }}
        />
      </Suspense>
      {tableSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(tableSchema).replace(/</g, "\\u003c") }}
        />
      )}

      <div className="w-full mx-auto px-4 md:px-8 xl:px-15 pt-24 lg:pt-28 pb-8">
        <div className="flex items-start gap-5">
          {/* ── Filters: sticky sidebar (desktop) ───────────────────────────────── */}
          <aside className="hidden lg:block w-60 xl:w-64 shrink-0 sticky top-24" aria-label="Filter jobs">
            <JobFilterSidebar
              applied={appliedDraft}
              options={filterOptions}
              categories={categoriesList}
              onApply={applyFilters}
              onReset={resetFilters}
              onClearAll={() => clearFilters()}
            />
          </aside>

          <div className="flex-1 min-w-0">
        {/* ── Header ──────────────────────────────────────────────────────────── */}
        <div className="relative overflow-hidden bg-white border border-gray-200/80 rounded-2xl shadow-sm px-5 sm:px-6 py-5 mb-4">
          <div className="absolute -right-20 -top-24 w-64 h-64 rounded-full bg-orange-50 pointer-events-none" aria-hidden />

          {/* Left: title, state, search  |  Right (xl+): YouTube video guides */}
          <div className="relative grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px] xl:items-center">
          <div className="min-w-0">
            <h1 className="text-2xl lg:text-[28px] font-extrabold text-gray-900 tracking-tight leading-tight">
              Latest Government <span className="text-orange-600">Job Notifications</span>
            </h1>
            <p className="mt-1 text-sm text-gray-500 max-w-2xl">
              Verified government vacancies from top organisations across India. Updated regularly.
            </p>
            {/* Which state the list is showing — change it anytime */}
            <div className="mt-3 inline-flex max-w-full flex-wrap items-center gap-x-3 gap-y-1.5 rounded-xl bg-linear-to-r from-orange-500 to-orange-600 pl-3 pr-1.5 py-1.5 text-[13px] text-white shadow-md shadow-orange-500/25">
              <span className="inline-flex items-center gap-1.5">
                <MapPin size={15} className="shrink-0" />
                {filters.state ? (
                  <span>Showing jobs in <b className="font-bold">{statesLabel(filters.state, 3)}</b>{filters.includeAllIndia ? " + All India" : ""}</span>
                ) : <span>Showing jobs from <b className="font-bold">{ALL_INDIA}</b></span>}
              </span>
              <button type="button" onClick={openStateChooser}
                className="rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-orange-600 hover:bg-orange-50 transition-colors">
                Change states
              </button>
            </div>

        <div className="max-w-xl mt-4 relative">
          <div ref={searchBarRef} className="flex flex-col sm:flex-row bg-gray-50 rounded-xl p-1 gap-2 border border-gray-200 focus-within:border-orange-300 focus-within:bg-white">
            <div className="flex-1 flex items-center gap-2.5 px-3 min-w-0">
              <SearchIcon />
              <input
                suppressHydrationWarning={true}
                type="text"
                autoComplete="off"
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); setShowSuggestions(true); }}
                onFocus={() => { if (trimmedSearch) setShowSuggestions(true); }}
                onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
                onKeyDown={(e) => { if (e.key === "Escape") setShowSuggestions(false); }}
                placeholder="Try 'Civil Aviation', HCL, Chennai..."
                className="flex-1 min-w-0 text-sm text-gray-700 placeholder-gray-400 focus:outline-none bg-transparent py-2"
              />
              {search && (
                <button onClick={() => { setSearch(""); setPage(1); setShowSuggestions(false); }} className="text-gray-400 hover:text-gray-600 transition-colors shrink-0">
                  <XIcon />
                </button>
              )}
            </div>
            <button
              type="button"
              suppressHydrationWarning={true}
              onClick={() => setShowSuggestions(false)}
              className="bg-orange-500 hover:bg-orange-600 active:scale-95 text-white text-sm font-semibold px-6 py-2 rounded-lg transition-all duration-200 shrink-0 w-full sm:w-auto"
            >
              Search
            </button>
          </div>

          {/* Suggestions Dropdown — portaled to <body> so it isn't clipped by
              the hero section's overflow-hidden (used for its blur circles) */}
          {showSuggestions && trimmedSearch && dropdownRect && typeof document !== "undefined" && createPortal(
            <div
              style={{ position: "fixed", top: dropdownRect.top, left: dropdownRect.left, width: dropdownRect.width }}
              className="z-100 bg-white border border-orange-100 rounded-2xl shadow-lg max-h-80 overflow-y-auto text-left"
            >
              {!allLoaded ? (
                <div className="px-4 py-3 text-xs text-gray-400 font-semibold">Loading suggestions...</div>
              ) : suggestions.length === 0 ? (
                <div className="px-4 py-3 text-xs text-gray-400 font-semibold">No matches for "{trimmedSearch}"</div>
              ) : (
                suggestions.map((job) => (
                  <button
                    key={job.id}
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      setSearch(job.title);
                      setPage(1);
                      setShowSuggestions(false);
                    }}
                    className="w-full text-left px-4 py-2.5 hover:bg-orange-50 transition-colors border-b border-gray-50 last:border-0"
                  >
                    <p className="text-xs font-bold text-gray-800 truncate">{job.title}</p>
                    <p className="text-[11px] text-gray-500 truncate">
                      {job.org}
                      {job.category ? ` · ${job.category}` : ""}
                    </p>
                  </button>
                ))
              )}
            </div>,
            document.body
          )}
        </div>
          </div>

          <JobsVideoCards />
          </div>
        </div>

        {/* ── Tabs | deadline window + view toggle ─────────────────────────────── */}
        {/* Wraps: when the 5 tabs + deadline switch don't fit one line, the switch moves below. */}
        <div className="flex flex-col sm:flex-row sm:flex-wrap xl:flex-nowrap sm:items-center sm:justify-between gap-2 mb-3">
          <JobTabs jobType={jobType} filters={filters} categoryId={selectedCategory} onPatch={patchFilters} />
          <div className="shrink-0 flex items-center justify-end gap-1.5 sm:ml-auto">
            {/* Deadline window (mobile has it above the filters bar) */}
            <div className="hidden lg:block">
              <ClosingSegment compact value={filters.closingWithin}
                onChange={(v) => changeClosingWithin(v, sortBy, changeFilter, (s) => { setSortBy(s); setPage(1); })} />
            </div>

            {/* View Toggle */}
            <div className="hidden sm:flex h-8 items-center gap-0.5 bg-gray-100 p-0.5 rounded-xl">
              <button
                onClick={() => setViewMode("grid")}
                className={`p-1 rounded-lg transition-all duration-200 ${viewMode === "grid" ? "bg-white shadow-sm text-orange-500" : "text-gray-500 hover:text-orange-400"}`}
                title="Grid View"
              >
                <GridIcon />
              </button>
              <button
                onClick={() => setViewMode("table")}
                className={`p-1 rounded-lg transition-all duration-200 ${viewMode === "table" || viewMode === "auto" ? "bg-white shadow-sm text-orange-500" : "text-gray-500 hover:text-orange-400"}`}
                title="Table View"
              >
                <TableIcon />
              </button>
            </div>
          </div>
        </div>

        {/* ── Mobile: deadline + filters bar ──────────────────────────────────── */}
        <div className="lg:hidden space-y-3 mb-3">
          <ClosingSegment fullWidth value={filters.closingWithin}
            onChange={(v) => changeClosingWithin(v, sortBy, changeFilter, (s) => { setSortBy(s); setPage(1); })} />
          <JobFilterMobileBar applied={appliedDraft} categories={categoriesList} onOpen={() => setSheet("filters")} onRemove={removeFilter} />
        </div>

        {/* ── Result count | selected filters (desktop) ───────────────────────── */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2 mb-4">
          <p className="shrink-0 text-xs text-gray-500 text-center sm:text-left">
            {isSearchMode && allLoading && !allLoaded ? (
              "Searching..."
            ) : (
              <>
                Showing <span className="font-bold text-gray-800">{displayedJobs.length}</span> of{" "}
                <span className="font-bold text-gray-800">{displayedTotalItems}</span> jobs
                {filters.state && (
                  <span className="text-orange-600 font-semibold">
                    {" "}in {statesLabel(filters.state, 3)}{filters.includeAllIndia ? " + All India" : ""}
                  </span>
                )}
                {hasFilters && !filters.state && <span className="text-orange-500 font-semibold"> (filtered)</span>}
                <span className="text-gray-400"> • Page {page} of {displayedTotalPages || 1}</span>
              </>
            )}
          </p>
          <div className="flex items-center justify-center lg:justify-end gap-3 min-w-0">
            <div className="hidden lg:block min-w-0">
              <ActiveFilterPills applied={appliedDraft} categories={categoriesList} onRemove={removeFilter} onClearAll={() => clearFilters()} />
            </div>
            {displayedTotalPages > 1 && (
              <div className="shrink-0 inline-flex items-center gap-1 rounded-xl border border-gray-200 bg-white p-0.5 shadow-sm">
                <button type="button" onClick={() => setPage(Math.max(1, page - 1))} disabled={page <= 1} aria-label="Previous page"
                  className="w-7 h-7 flex items-center justify-center rounded-lg text-gray-600 hover:bg-orange-50 hover:text-orange-600 disabled:opacity-35 disabled:hover:bg-transparent disabled:hover:text-gray-600">
                  <ChevronLeft size={16} />
                </button>
                <span className="px-1 text-xs font-semibold text-gray-600 tabular-nums">{page} / {displayedTotalPages}</span>
                <button type="button" onClick={() => setPage(Math.min(displayedTotalPages, page + 1))} disabled={page >= displayedTotalPages} aria-label="Next page"
                  className="w-7 h-7 flex items-center justify-center rounded-lg text-gray-600 hover:bg-orange-50 hover:text-orange-600 disabled:opacity-35 disabled:hover:bg-transparent disabled:hover:text-gray-600">
                  <ChevronRight size={16} />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* ── Job Display (Grid or Table) ───────────────────────────────────────── */}
        {displayedLoading ? (
          viewMode === "grid" ? (
            <JobCardsSkeleton count={6} />
          ) : viewMode === "table" ? (
            <JobTableSkeleton />
          ) : (
            <>
              <div className="block md:hidden">
                <JobCardsSkeleton count={4} className="grid grid-cols-1 sm:grid-cols-2 gap-5" />
              </div>
              <div className="hidden md:block">
                <JobTableSkeleton />
              </div>
            </>
          )
        ) : displayedError ? (
          <div className="flex flex-col items-center justify-center py-28 text-center">
            <h3 className="text-xl font-bold text-red-600 mb-2">Failed to load jobs</h3>
            <p className="text-gray-500 text-sm mb-6 max-w-xs">{displayedError}</p>
            <button
              onClick={() => (isSearchMode ? fetchAllForSearch() : setPage(1))}
              className="bg-orange-500 hover:bg-orange-600 text-white font-bold text-sm px-4 md:px-15 py-2.5 rounded-xl transition-all duration-200"
            >
              Retry
            </button>
          </div>
        ) : displayedJobs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-28 text-center">
            <BriefcaseEmptyIcon />
            <h3 className="text-xl font-bold text-gray-700 mb-2">No Jobs Found</h3>
            <p className="text-gray-400 text-sm mb-6 max-w-xs">
              {hasFilters
                ? "No jobs match your current filters. Try adjusting your search."
                : "No active listings right now. Check back soon."}
            </p>
            {hasFilters && (
              <button
                onClick={() => clearFilters()}
                className="bg-orange-500 hover:bg-orange-600 text-white font-bold text-sm px-4 md:px-15 py-2.5 rounded-xl transition-all duration-200"
              >
                Clear All Filters
              </button>
            )}
          </div>
        ) : viewMode === "grid" ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
            {displayedJobs.map((job) => (
              <AllJobCard
                key={job.id}
                title={job.title}
                org={job.org}
                lastDate={job.lastDate}
                postedDate={job.postedDate}
                applyLink={job.applyLink}
                notificationUrl={job.notificationUrl}
                noOfPosts={job.noOfPosts}
                age={job.age}
                qualifications={job.qualifications}
                category={job.category}
                location={jobPlace(job)}
                experience={filters.experienceLevel ? jobExperience(job) : ""}
              />
            ))}
          </div>
        ) : viewMode === "table" ? (
          <TableView jobs={displayedJobs} onApply={handleApply} onViewNotification={handleViewNotification} onViewQual={setQualModal} startIndex={(page - 1) * ITEMS_PER_PAGE} showExperience={Boolean(filters.experienceLevel)} />
        ) : (
          <>
            <div className="block md:hidden">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {displayedJobs.map((job) => (
                  <AllJobCard
                    key={job.id}
                    title={job.title}
                    org={job.org}
                    lastDate={job.lastDate}
                    postedDate={job.postedDate}
                    applyLink={job.applyLink}
                    notificationUrl={job.notificationUrl}
                    noOfPosts={job.noOfPosts}
                    age={job.age}
                    qualifications={job.qualifications}
                    category={job.category}
                    location={jobPlace(job)}
                    experience={filters.experienceLevel ? jobExperience(job) : ""}
                  />
                ))}
              </div>
            </div>
            <div className="hidden md:block">
              <TableView jobs={displayedJobs} onApply={handleApply} onViewNotification={handleViewNotification} onViewQual={setQualModal} startIndex={(page - 1) * ITEMS_PER_PAGE} showExperience={Boolean(filters.experienceLevel)} />
            </div>
          </>
        )}

        {/* ── Pagination ───────────────────────────────────────────────────────── */}
        <Pagination current={page} total={displayedTotalPages} onChange={handlePageChange} />

        {displayedJobs.length > 0 && (
          <p className="text-center text-xs text-gray-400 mt-4">
            Showing {(page - 1) * ITEMS_PER_PAGE + 1}–{Math.min((page - 1) * ITEMS_PER_PAGE + displayedJobs.length, displayedTotalItems || displayedJobs.length)} of {displayedTotalItems || displayedJobs.length} jobs
          </p>
        )}

          </div>
        </div>

        {/* ── SEO Article ───────────────────────────────────────────────────────── */}
        <JobsSeoArticle />
      </div>

      <JobFilterSheet
        view={sheet}
        onView={setSheet}
        applied={appliedDraft}
        options={filterOptions}
        categories={categoriesList}
        onApply={applyFilters}
        onReset={resetFilters}
      />

      {/* ── Qualification Modal ── */}
      {qualModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => setQualModal(null)}>
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" />
          <div
            className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[80vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-gray-100">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-orange-600">Qualification Requirements</p>
                <h3 className="mt-1 text-[15px] font-bold text-gray-900 leading-snug">{qualModal.title}</h3>
                {qualModal.org && <p className="mt-0.5 text-xs text-gray-500">{qualModal.org}</p>}
              </div>
              <button
                onClick={() => setQualModal(null)}
                aria-label="Close"
                className="shrink-0 w-7 h-7 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition-colors"
              >
                <XIcon />
              </button>
            </div>
            {/* Body */}
            <div className="overflow-y-auto px-5 py-4 space-y-4">
              <div>
                <p className="text-xs font-semibold text-gray-500 mb-1.5">Qualification Level</p>
                {qualModal.qualificationLevel || qualModal.qualificationStream ? (
                  <div className="flex flex-wrap gap-1.5">
                    {qualModal.qualificationLevel && (
                      <span className="inline-flex items-center rounded-full bg-orange-50 border border-orange-200 px-2.5 py-1 text-xs font-semibold text-orange-700">
                        {qualModal.qualificationLevel}
                      </span>
                    )}
                    {qualModal.qualificationStream && (
                      <span className="inline-flex items-center rounded-full bg-gray-50 border border-gray-200 px-2.5 py-1 text-xs font-medium text-gray-700">
                        {qualModal.qualificationStream}
                      </span>
                    )}
                  </div>
                ) : (
                  <p className="text-sm text-gray-400">Not specified</p>
                )}
              </div>
              <div>
                <p className="text-xs font-semibold text-gray-500 mb-1.5">Qualifications</p>
                <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap rounded-xl bg-gray-50 border border-gray-100 px-3.5 py-3">
                  {qualModal.qualifications || "Not specified"}
                </p>
              </div>
            </div>
            {/* Footer */}
            <div className="px-5 py-3 border-t border-gray-100">
              <button
                onClick={() => setQualModal(null)}
                className="w-full py-2 rounded-xl bg-orange-500 text-white text-sm font-semibold hover:bg-orange-600 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}