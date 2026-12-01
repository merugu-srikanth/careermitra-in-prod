"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Photo grid (first photo large) + full-screen viewer:
 * ← → keys, Esc, swipe on phones, thumbnail strip, captions.
 * `photos`: [{ id, src, caption, width, height }]
 */
export default function PhotoGallery({ photos, title }) {
  const [open, setOpen] = useState(-1);
  const touch = useRef(null);
  const n = photos.length;

  const go = useCallback((d) => setOpen((i) => (i < 0 ? i : (i + d + n) % n)), [n]);
  const close = useCallback(() => setOpen(-1), []);

  useEffect(() => {
    if (open < 0) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") close();
      else if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [open, go, close]);

  // Preload neighbours so next / previous open instantly.
  useEffect(() => {
    if (open < 0 || n < 2) return;
    [photos[(open + 1) % n], photos[(open - 1 + n) % n]].forEach((p) => { const i = new Image(); i.src = p.src; });
  }, [open, n, photos]);

  if (!n) return null;
  const cur = open >= 0 ? photos[open] : null;
  // Big cover (2×2) + small photos. 5 photos (the usual album) fill 4 columns exactly;
  // 3 photos fill 3 columns exactly.
  const cols = n === 1 ? "grid-cols-1" : n === 2 ? "grid-cols-2" : n === 3 ? "grid-cols-2 lg:grid-cols-3" : "grid-cols-2 lg:grid-cols-4";

  return (
    <>
      <ul className={`grid gap-2 sm:gap-3 ${cols}`}>
        {photos.map((p, i) => (
          <li key={p.id} className={i === 0 && n > 2 ? "col-span-2 row-span-2" : ""}>
            <button type="button" onClick={() => setOpen(i)} aria-label={`Open photo ${i + 1} of ${n}${p.caption ? `: ${p.caption}` : ""}`}
              className={`group relative block w-full overflow-hidden rounded-xl bg-gray-100 ring-1 ring-black/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 ${n === 1 ? "aspect-video" : "aspect-4/3 h-full"}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.src} alt={p.caption || `${title} — photo ${i + 1}`} loading={i < 3 ? "eager" : "lazy"}
                width={p.width || undefined} height={p.height || undefined}
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
              <span className="absolute inset-0 bg-black/0 group-hover:bg-black/15 transition-colors" />
              {p.caption && (
                <span className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/70 to-transparent px-3 pb-2 pt-6 text-left text-xs font-medium text-white line-clamp-2">{p.caption}</span>
              )}
            </button>
          </li>
        ))}
      </ul>

      {cur && (
        <div role="dialog" aria-modal="true" aria-label={`${title} photos`} className="fixed inset-0 z-100 flex flex-col bg-black/95"
          onClick={close}
          onTouchStart={(e) => { touch.current = e.touches[0].clientX; }}
          onTouchEnd={(e) => {
            if (touch.current == null) return;
            const dx = e.changedTouches[0].clientX - touch.current;
            touch.current = null;
            if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
          }}>
          {/* Top bar */}
          <div className="flex items-center justify-between px-4 py-3 text-white" onClick={(e) => e.stopPropagation()}>
            <span className="text-sm font-semibold tabular-nums">{open + 1} / {n}</span>
            <span className="hidden sm:block truncate px-4 text-sm text-white/70">{title}</span>
            <button type="button" onClick={close} aria-label="Close" className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 hover:bg-white/20">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M6 6l12 12M18 6L6 18" /></svg>
            </button>
          </div>

          {/* Photo */}
          <div className="relative flex flex-1 min-h-0 items-center justify-center px-2 sm:px-16">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img key={cur.id} src={cur.src} alt={cur.caption || `${title} — photo ${open + 1}`} onClick={(e) => e.stopPropagation()}
              className="max-h-full max-w-full rounded-lg object-contain shadow-2xl" />
            {n > 1 && (
              <>
                <button type="button" onClick={(e) => { e.stopPropagation(); go(-1); }} aria-label="Previous photo"
                  className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/25">
                  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M15 6l-6 6 6 6" /></svg>
                </button>
                <button type="button" onClick={(e) => { e.stopPropagation(); go(1); }} aria-label="Next photo"
                  className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/25">
                  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M9 6l6 6-6 6" /></svg>
                </button>
              </>
            )}
          </div>

          {/* Caption + thumbnails */}
          <div className="px-4 pb-4 pt-3" onClick={(e) => e.stopPropagation()}>
            {cur.caption && <p className="mb-3 text-center text-sm text-white/90">{cur.caption}</p>}
            {n > 1 && (
              <div className="flex justify-center gap-2 overflow-x-auto pb-1">
                {photos.map((p, i) => (
                  <button key={p.id} type="button" onClick={() => setOpen(i)} aria-label={`Photo ${i + 1}`}
                    className={`h-12 w-16 shrink-0 overflow-hidden rounded-md ring-2 transition ${i === open ? "ring-orange-500 opacity-100" : "ring-transparent opacity-50 hover:opacity-90"}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.src} alt="" loading="lazy" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
