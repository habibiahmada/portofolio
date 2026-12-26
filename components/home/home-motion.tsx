"use client";

import { useLayoutEffect, useRef } from "react";
import { createEngine } from "@/lib/home/engine";
import { BOOT_SCRIPT } from "@/lib/home/motion";
import type { SceneSpec } from "@/lib/home/timeline";
import { Rail } from "./rail";

/**
 * Starts the scroll engine for the home page around it. Must be the first child of `<main data-home>`:
 * the inline script decides about motion before the browser paints anything below it.
 */
export function HomeMotion({ specs }: { specs: SceneSpec[] }) {
  const script = useRef<HTMLScriptElement>(null);
  const plan = useRef(specs);

  // A layout effect, so the scenes have their height before the browser restores a scroll position.
  useLayoutEffect(() => {
    const root = script.current?.closest<HTMLElement>("[data-home]");
    if (!root) return;
    let engine: ReturnType<typeof createEngine> | undefined;
    const start = () => { engine = createEngine(root, plan.current); };
    // Opened at the top, nothing is waiting for the engine: give it a task of its own, so that a slow
    // phone can answer a tap between React's work and this. Anywhere else it has to be there first.
    const html = document.documentElement;
    const atTop = html.hasAttribute("data-home-motion") && window.scrollY === 0 && !window.location.hash;
    const timer = atTop ? setTimeout(start) : undefined;
    if (!atTop) start();
    return () => {
      clearTimeout(timer);
      engine?.destroy();
    };
  }, []);

  return (
    <>
      {/* Runs only on a full page load. After that the engine decides, so React may treat it as text. */}
      <script
        ref={script}
        type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: BOOT_SCRIPT }}
      />
      <Rail />
    </>
  );
}
