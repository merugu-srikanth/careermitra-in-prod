"use client";

import { useEffect } from "react";

const VIGNETTE_HASH = "#google_vignette";

/**
 * Google's full-screen "vignette" ad adds #google_vignette to the URL while it is open.
 * Closing it can leave the page scrolled further down than where the visitor was.
 * This puts them back: same page → same position, new page → top.
 * It only scrolls our page; the ad itself is not touched.
 */
export default function VignetteScrollFix() {
  useEffect(() => {
    const page = () => window.location.pathname + window.location.search;
    let last = { page: page(), y: window.scrollY }; // last position seen with no ad open
    let open = false;
    let timers = [];

    const USER_INPUT = ["wheel", "touchstart", "keydown", "mousedown"];
    const stop = () => {
      timers.forEach(clearTimeout);
      timers = [];
      USER_INPUT.forEach((e) => window.removeEventListener(e, stop));
    };

    const restore = () => {
      stop();
      const top = last.page === page() ? last.y : 0;
      // the jump can come a moment after the ad closes, so repeat briefly — until the visitor scrolls
      timers = [0, 100, 300, 600].map((ms) =>
        setTimeout(() => window.scrollTo({ top, behavior: "instant" }), ms)
      );
      timers.push(
        setTimeout(() => {
          stop();
          last = { page: page(), y: window.scrollY };
        }, 700)
      );
      USER_INPUT.forEach((e) => window.addEventListener(e, stop, { passive: true }));
    };

    const check = () => {
      const isOpen = window.location.hash === VIGNETTE_HASH;
      if (isOpen === open) return;
      open = isOpen;
      if (!isOpen) restore();
    };

    const onScroll = () => {
      check();
      if (!open && !timers.length) last = { page: page(), y: window.scrollY };
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("hashchange", check);
    window.addEventListener("popstate", check);
    const poll = setInterval(check, 200); // pushState fires no event

    return () => {
      stop();
      clearInterval(poll);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("hashchange", check);
      window.removeEventListener("popstate", check);
    };
  }, []);

  return null;
}
