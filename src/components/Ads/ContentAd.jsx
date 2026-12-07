"use client";

import { useSyncExternalStore } from "react";
import AdSenseUnit from "./AdSenseUnit";
import { BODY_AD_SLOTS } from "./adContent";

// Responsive ad placed between two blocks of written content. Desktop and mobile use their own units;
// AdSense picks the shape (wide banner / rectangle) that fits the column it sits in.
const QUERY = "(min-width: 1024px)";

function subscribe(onChange) {
  const mql = window.matchMedia(QUERY);
  mql.addEventListener("change", onChange);
  return () => mql.removeEventListener("change", onChange);
}

/** `index` = position of the ad on the page (0, 1, 2 …) → picks the unit. */
export default function ContentAd({ index = 0, className = "my-8" }) {
  const isDesktop = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => null // server render: unknown → no ad yet (avoids hydration mismatch)
  );
  if (isDesktop === null) return null;
  const slots = BODY_AD_SLOTS[isDesktop ? "desktop" : "mobile"];
  return (
    <div className={`w-full min-w-0 text-center ${className}`}>
      <AdSenseUnit key={`${isDesktop ? "d" : "m"}-${index}`} slot={slots[index % slots.length]} contained />
    </div>
  );
}
