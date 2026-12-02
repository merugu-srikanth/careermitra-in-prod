"use client";

import { useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import AdSenseUnit from "./AdSenseUnit";

/**
 * Site-wide header ad (HomePage-Header, fixed 928x90) right below the navbar, plus the <main> wrapper.
 *
 * - Laptop/desktop only: the unit is a fixed 928px wide, so it only renders from 960px up
 *   (a hidden/zero-width slot makes AdSense throw "no slot size for availableWidth=0").
 * - Not on single-article pages (they have their own header + in-article ads), account/login pages
 *   and the policy / about / contact pages (little content — AdSense asks for no ads there).
 */
const QUERY = "(min-width: 960px)";

// No header ad on these first-level pages.
const NO_AD = new Set([
  "login", "register", "reset-password", "verify-otp", "user-dashboard", "user-profile-filling",
  "privacy-policy", "terms-of-service", "disclaimer", "editorial-policy", "correction-policy",
  "about-us", "contact-us", "meet-our-team",
]);
// Folders with their own pages below them (events/<slug>, videos/<slug> …). Any OTHER
// /<a>/<b> or /<a>/<b>/<c> address is a career-guidance / article page → no header ad.
const OWN_SUBPAGES = new Set(["events", "videos", "internships", "announcements", "author", "college-visits", "tools"]);

export function showsHeaderAd(pathname) {
  const seg = (pathname || "/").split("/").filter(Boolean);
  if (seg.length === 0) return true;
  if (NO_AD.has(seg[0])) return false;
  if (seg.length >= 2 && !OWN_SUBPAGES.has(seg[0])) return false;
  return true;
}

function subscribe(onChange) {
  const mql = window.matchMedia(QUERY);
  mql.addEventListener("change", onChange);
  return () => mql.removeEventListener("change", onChange);
}

export default function SiteHeaderAd({ children }) {
  const pathname = usePathname();
  const fits = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false // server render: no ad, avoids hydration mismatch
  );
  const show = fits && showsHeaderAd(pathname);

  return (
    <>
      {show && (
        // pt-24 clears the fixed navbar; the page below keeps its own top padding, so pull <main> up by 80px
        <div className="relative z-10 flex justify-center px-4 pt-24 pb-0">
          <AdSenseUnit key={pathname} slot="5138651658" width={928} height={90} />
        </div>
      )}
      <main className={show ? "-mt-20" : undefined}>{children}</main>
    </>
  );
}
