import { ease, mix, rnd, span, type SceneId, type View } from "../timeline";
import type { Life } from "./faces";
import { sliceImage, sliceText, tear } from "./tear";

/**
 * What one scene does. measure() runs with every inline style removed. draw() gets e, how far the
 * scene has covered the previous one, and t, how far its own movement is, both 0..1.
 */
export type SceneActor = { measure(view: View): void; draw(e: number, t: number): void; destroy(): void };
export type Stage = { life: Life; go(id: SceneId, t: number): void };

const one = <T extends Element = HTMLElement>(root: Element, selector: string) => root.querySelector<T>(selector)!;
const all = <T extends Element = HTMLElement>(root: Element, selector: string) => [...root.querySelectorAll<T>(selector)];
const move = (x: number, y: number) => `translate3d(${x}px,${y}px,0)`;
const fade = (el: HTMLElement, v: number) => { el.style.opacity = String(v); };
type Actor = (section: HTMLElement, stage: Stage) => SceneActor;

const hero: Actor = (section, { life }) => {
  const portrait = sliceImage(one(section, ".portrait"), 22, false);
  const copy = one(section, ".hero-copy"), net = one<HTMLCanvasElement>(section, ".net");
  const face = life.add({ target: portrait, net, words: one(section, "h1"), reach: 1.8, portrait: true });
  return {
    measure() {},
    draw(_, t) {
      const gone = span(t, 0.3, 0.8);
      face.set(t ** 1.3, 1 - span(t, 0.6, 1));
      fade(net, 1 - gone);
      fade(copy, 1 - gone);
      copy.style.transform = move(-80 * ease(gone), 0);
      copy.style.pointerEvents = gone > 0.5 ? "none" : "";
    },
    destroy: () => portrait.destroy(),
  };
};

/** Scraps of paper land as one strip, then scatter. The project fragments fly in where they left. */
const teams: Actor = (section) => {
  const scraps = all(section, ".scraps li"), title = one(section, "h2");
  let view: View;
  return {
    measure(next) { view = next; },
    draw(e, t) {
      const { W, H, small } = view, out = span(t, 0.55, 1) ** 1.6;
      scraps.forEach((li, i) => {
        const wait = rnd(i + 21) * 0.3, off = 1 - ease(span(e * 0.7 + t * 1.5, wait, wait + 0.6)), side = i % 2 ? 1 : -1;
        const x = small ? side * W * (1.1 * off + 1.2 * out) : (i - (scraps.length - 1) / 2) * W * 0.3 * out;
        const y = small ? 0 : side * H * (0.75 * off - (0.45 + rnd(i + 5) * 0.4) * out);
        li.style.transform = `${move(x, y)} rotate(${side * (off * 14 + out * 30)}deg)`;
        fade(li, e ? 1 - span(out, 0.7, 1) : 0); // before its turn this screen already peeks over the bottom edge
      });
      fade(title, span(e, 0.5, 1) * (1 - span(t, 0.55, 0.75)));
    },
    destroy() {},
  };
};

const contact: Actor = (section, { life }) => {
  const pin = one(section, ".pin"), row = one(section, ".contact-row"), net = one<HTMLCanvasElement>(section, ".net");
  const words = one(section, ".huge"), target = sliceText(words, 9);
  const face = life.add({ target, net, words, reach: 1 });
  return {
    measure() {},
    draw(e, t) {
      pin.style.backgroundColor = `color-mix(in srgb, var(--page) ${span(e, 0, 0.8) * 100}%, transparent)`;
      face.set(1 - ease(span(e * 0.4 + t * 0.6, 0.2, 0.85)), span(e, 0.4, 0.9));
      fade(net, span(e, 0.5, 1));
      fade(row, span(t, 0.45, 0.8));
    },
    destroy: () => target.destroy(),
  };
};

/** A scene without an actor would simply stay pinned. */
export const ACTORS: Partial<Record<SceneId, Actor>> = {
  hero, teams, contact,
};
