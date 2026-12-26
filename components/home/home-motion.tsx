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
    const engine = createEngine(root, plan.current);
    return () => engine.destroy();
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
