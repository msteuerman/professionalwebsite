"use client";

import { useEffect } from "react";

/**
 * Subtle scroll-reveal for anything carrying `data-reveal`.
 *
 * No-JS safe: elements are only hidden once this mounts and stamps
 * `reveal-ready` on <html> (see globals.css), so static HTML without
 * JavaScript renders everything visible. Elements already on screen at mount
 * are revealed on the first observer callback, so nothing above the fold
 * waits on a scroll.
 */
export function Reveal() {
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduce.matches || !("IntersectionObserver" in window)) return;

    const root = document.documentElement;
    root.classList.add("reveal-ready");

    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add("is-visible");
            io.unobserve(e.target);
          }
        }
      },
      { rootMargin: "0px 0px -10% 0px", threshold: 0.05 },
    );

    document.querySelectorAll<HTMLElement>("[data-reveal]").forEach((el) => io.observe(el));

    return () => {
      io.disconnect();
      root.classList.remove("reveal-ready");
    };
  }, []);

  return null;
}
