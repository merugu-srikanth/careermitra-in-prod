"use client";

import { useSyncExternalStore } from "react";
import AdSenseUnit from "./AdSenseUnit";

// Responsive in-list ad (used on article listing pages, above "Load More").
// Uses AdSense units "Article Body 07" — desktop / mobile.
const QUERY = "(min-width: 1024px)";
const SLOT = { desktop: "3944035199", mobile: "5373501088" };

function subscribe(onChange) {
  const mql = window.matchMedia(QUERY);
  mql.addEventListener("change", onChange);
  return () => mql.removeEventListener("change", onChange);
}

/** `adKey` should change when the list changes (page / filter), so a fresh ad is requested. */
export default function ListAd({ adKey, className = "" }) {
  const isDesktop = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => null // server render: unknown → no ad yet (avoids hydration mismatch)
  );
  if (isDesktop === null) return null;
  return (
    <div className={`mx-auto w-full max-w-[970px] min-h-[100px] text-center ${className}`}>
      <AdSenseUnit key={`${isDesktop ? "d" : "m"}-${adKey}`} slot={isDesktop ? SLOT.desktop : SLOT.mobile} />
    </div>
  );
}
