"use client";

import { useEffect, useRef, useState } from "react";
import { ControlIcon } from "@/components/ui/control-icon";

type Props = { text: string; className: string; children: string; /** Show an icon and keep the words for screen readers. */ icon?: boolean };

/** Copies text. Hidden until JavaScript runs, because without it the button could do nothing. */
export function CopyButton({ text, className, children, icon = false }: Props) {
  const [ready, setReady] = useState(false);
  const [message, setMessage] = useState("");
  const button = useRef<HTMLButtonElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    setReady(true);
    return () => clearTimeout(timer.current);
  }, []);

  async function copy() {
    const el = button.current;
    if (el && !message) el.style.minWidth = `${el.offsetWidth}px`; // the shorter "Copied" must not shift the row
    let result = "Copied";
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      result = `Copy failed: ${text}`;
    }
    setMessage(result);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setMessage(""), 2000);
  }

  return (
    <>
      <button ref={button} type="button" hidden={!ready} data-copy="" className={className} onClick={copy}>
        {icon && <ControlIcon name={!message ? "copy" : message === "Copied" ? "check" : "cross"} />}
        <span className={icon ? "sr-only" : undefined}>{message || children}</span>
      </button>
      <span role="status" className="sr-only">{message}</span>
    </>
  );
}
