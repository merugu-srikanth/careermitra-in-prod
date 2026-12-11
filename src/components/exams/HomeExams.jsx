"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { API_BASE_URL } from "@/utils/api";
import { ExamRow, ExamTableHead } from "./ExamTable";

const SPEED = 25; // pixels per second

/** Home page: the 10 latest exams in a box that scrolls by itself (pauses while the visitor uses it). */
export default function HomeExams({ initialExams = [] }) {
  const [exams, setExams] = useState(initialExams);
  const [loops, setLoops] = useState(false); // list is taller than the box → repeat it for a seamless loop
  const boxRef = useRef(null);
  const listRef = useRef(null);
  const paused = useRef(false);
  const resumeTimer = useRef(null);

  // the server fetch can fail (slow API) — try once from the browser
  useEffect(() => {
    if (initialExams.length) return;
    fetch(`${API_BASE_URL}/exams?limit=10`)
      .then((r) => r.json())
      .then((json) => setExams(json?.data?.items || []))
      .catch(() => {});
  }, [initialExams.length]);

  useEffect(() => {
    const box = boxRef.current;
    const list = listRef.current;
    if (!box || !list) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const measure = () => setLoops(list.offsetHeight > box.clientHeight);
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    observer.observe(list);
    return () => observer.disconnect();
  }, [exams]);

  useEffect(() => {
    const box = boxRef.current;
    if (!box || !loops) return;
    let frame, last, position = box.scrollTop;
    const tick = (now) => {
      if (!paused.current && last) {
        const height = listRef.current.offsetHeight;
        position = (position + (SPEED * Math.min(now - last, 100)) / 1000) % height;
        box.scrollTop = position;
      } else {
        position = box.scrollTop; // follow the visitor's own scrolling
      }
      last = now;
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [loops]);

  useEffect(() => () => clearTimeout(resumeTimer.current), []);

  if (!exams.length) return null;

  const pause = () => {
    clearTimeout(resumeTimer.current);
    paused.current = true;
  };
  const resumeSoon = () => {
    clearTimeout(resumeTimer.current);
    resumeTimer.current = setTimeout(() => { paused.current = false; }, 1500);
  };

  return (
    <section className="mx-auto w-full max-w-5xl px-4 py-10">
      <div className="mb-4 flex items-end justify-between gap-3">
        <div>
          <h2 className="text-xl md:text-2xl font-bold text-slate-900">Latest Exams</h2>
          <p className="mt-1 text-xs md:text-sm text-slate-500">Recently posted exams with their important dates</p>
        </div>
        <Link href="/exams" className="shrink-0 rounded-xl bg-orange-500 px-4 py-2 text-xs md:text-sm font-semibold text-white hover:bg-orange-600">
          More Exams →
        </Link>
      </div>

      <div
        ref={boxRef}
        className="max-h-[380px] overflow-y-auto rounded-2xl border border-orange-100 bg-white shadow-sm"
        onMouseEnter={pause}
        onMouseLeave={resumeSoon}
        onTouchStart={pause}
        onTouchEnd={resumeSoon}
        onTouchCancel={resumeSoon}
        onWheel={() => { pause(); resumeSoon(); }}
        onFocus={pause}
        onBlur={resumeSoon}
      >
        <table className="w-full table-fixed border-collapse">
          <ExamTableHead className="sticky top-0 z-10" />
          <tbody ref={listRef}>
            {exams.map((exam) => <ExamRow key={exam.id} exam={exam} />)}
          </tbody>
          {loops && (
            <tbody aria-hidden="true">
              {exams.map((exam) => <ExamRow key={exam.id} exam={exam} hidden />)}
            </tbody>
          )}
        </table>
      </div>
    </section>
  );
}
