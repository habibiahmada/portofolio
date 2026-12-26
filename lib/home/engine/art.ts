import { clamp, ease, span } from "../timeline";

const drawn = new WeakMap<SVGSVGElement, number>();

/** p: 0 empty sheet, 1 finished drawing. Without inline styles a drawing is finished, which is what the plain page shows. */
export function drawArt(svg: SVGSVGElement, p: number): void {
  p = Math.round(p * 200) / 200;
  if (drawn.get(svg) === p) return;
  drawn.set(svg, p);
  const strokes = svg.querySelectorAll<SVGElement>("[pathLength]"), n = strokes.length;
  strokes.forEach((stroke, i) => {
    const q = clamp(p * (n + 6) - i, 0, 5) / 5;
    stroke.style.strokeDashoffset = String(1 - q);
    stroke.style.opacity = String(Math.min(1, q * 4));
  });
  svg.querySelectorAll("text").forEach((t) => { t.style.opacity = String(span(p, 0.35, 0.7)); });
  svg.querySelectorAll<SVGElement>(".pop").forEach((s) => { s.style.opacity = String(span(p, 0.72, 0.95)); });
  svg.querySelectorAll<SVGElement>("[data-in]").forEach((part) => {
    const [x, y] = part.dataset.in!.split(" ").map(Number), away = 1 - ease(span(p, 0.3, 1));
    part.style.transform = `translate(${x * away}px,${y * away}px)`;
  });
}

/** Call after a drawing's inline styles were removed, so the next drawArt paints again. */
export const forgetArt = (svg: SVGSVGElement) => void drawn.delete(svg);
