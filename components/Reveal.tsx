"use client";

import { useEffect } from "react";

/**
 * Subtle scroll-reveal for anything carrying `data-reveal`.
 *
 * No-JS safe: elements are only hidden once this mounts and stamps
 * `reveal-ready` on <html> (see globals.css), so static HTML without
 * JavaScript renders everything visible. Elements already on screen are
 * revealed on the first observer callback, so nothing above the fold waits
 * on a scroll.
 *
 * This component lives in the root layout, which does NOT remount on
 * client-side navigation. So it can't just scan the page once: a
 * MutationObserver picks up every `[data-reveal]` element that arrives later
 * (a page reached through a <Link>). Before Nov 2026 it scanned once, and any
 * page reached by clicking a link stayed at opacity 0 until a full reload.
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

    const watch = (scope: ParentNode) => {
      if (scope instanceof HTMLElement && scope.matches("[data-reveal]:not(.is-visible)")) io.observe(scope);
      scope.querySelectorAll?.<HTMLElement>("[data-reveal]:not(.is-visible)").forEach((el) => io.observe(el));
    };

    watch(document);

    const mo = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.type === "attributes") {
          // React reused a node and rewrote its className, dropping `is-visible`.
          if (m.target instanceof HTMLElement) watch(m.target);
          continue;
        }
        m.addedNodes.forEach((node) => {
          if (node instanceof HTMLElement) watch(node);
        });
      }
    });
    mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });

    return () => {
      mo.disconnect();
      io.disconnect();
      root.classList.remove("reveal-ready");
    };
  }, []);

  return null;
}
