import type { CSSProperties, ReactNode } from "react";
import type { SceneId, SceneVars } from "@/lib/home/timeline";

export type SceneProps = { id: SceneId; vars: SceneVars };

/**
 * One section of the home page. As plain HTML it is a normal block. With motion
 * (see motion.css) it becomes a tall block whose `.pin` stays on screen while
 * the scroll engine plays the scene.
 */
export function Scene({
  id,
  vars,
  label,
  labelledBy,
  children,
}: SceneProps & { label?: string; labelledBy?: string; children: ReactNode }) {
  return (
    <section
      id={id}
      className={`scene scene-${id}`}
      style={vars as CSSProperties}
      aria-label={label}
      aria-labelledby={labelledBy}
    >
      <div className="pin">{children}</div>
    </section>
  );
}

/** A link that leaves the site. `about` tells apart links that share the same visible text. */
export function OutLink({
  href,
  className,
  about,
  children,
}: {
  href: string;
  className?: string;
  about?: string;
  children: ReactNode;
}) {
  return (
    <a href={href} target="_blank" rel="noopener" className={className}>
      {children}
      <span className="sr-only">{about ? `, ${about}` : ""} (opens in a new tab)</span>
    </a>
  );
}
