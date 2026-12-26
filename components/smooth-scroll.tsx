"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { scroller } from "@/lib/scroll";

/**
 * Smooth wheel scrolling with Lenis (about 4 KB gzip). Touch keeps native
 * scrolling, and people who ask for reduced motion get the browser default.
 * Dialogs, popovers, and anything marked data-lenis-prevent scroll
 * natively so their own scroll locks keep working.
 */
export function SmoothScroll() {
  const pathname = usePathname();

  // A page may mount well after the address changed (its loading state comes first), so this
  // only forgets a page once a different one opens.
  useEffect(() => {
    if (scroller.cameBackTo !== pathname) scroller.cameBackTo = "";
  }, [pathname]);
  useEffect(() => {
    const onPopState = () => { scroller.cameBackTo = window.location.pathname; };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const lenis = new Lenis({
      autoRaf: true,
      lerp: 0.12,
      anchors: { offset: -80 },
      allowNestedScroll: true,
      stopInertiaOnNavigate: true,
      prevent: (node) =>
        Boolean(node.closest?.('[role="dialog"], [popover], [data-lenis-prevent]')),
    });

    scroller.attach(lenis);

    // Modals and the blog sidebar lock scroll with body overflow: hidden.
    // Lenis scrolls the window itself, so pause it while that lock is on.
    const syncLock = () => {
      if (document.body.style.overflow === "hidden") lenis.stop();
      else lenis.start();
    };
    const observer = new MutationObserver(syncLock);
    observer.observe(document.body, { attributes: true, attributeFilter: ["style"] });

    return () => {
      observer.disconnect();
      scroller.attach(null);
      lenis.destroy();
    };
  }, []);

  return null;
}
