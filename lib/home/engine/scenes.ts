import { clamp, ease, INTRO, mix, ringSpot, rnd, span, TURN, type SceneId, type View } from "../timeline";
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
const unmark = (root: Element, ...names: string[]) =>
  names.forEach((name) => all(root, `.${name}`).forEach((el) => el.classList.remove(name)));

type Spot = { x: number; y: number; w: number };
/** Centre and width of an element inside its pinned screen. */
function restingSpot(el: Element, section: Element): Spot {
  const a = one(section, ".pin").getBoundingClientRect(), b = el.getBoundingClientRect();
  return { x: b.left - a.left + b.width / 2, y: b.top - a.top + b.height / 2, w: b.width };
}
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

/** Fragments form a ring around the title. Then each project gets one unit of scroll and tears into the next. */
const work: Actor = (section, { go }) => {
  const title = one(section, ".stage-title"), nav = one(section, ".stage-nav");
  const jumps = all<HTMLButtonElement>(section, ".jump button");
  const cards = all(section, ".project").map((el) => {
    const media = one(el, ".media");
    return { el, media, info: one(el, ".info"), picture: sliceImage(media, 12, true) };
  });
  const n = cards.length, units = INTRO + n;
  const listening = new AbortController();
  jumps.forEach((button, i) => button.addEventListener("click", () => go("work", (INTRO + i + TURN / 2) / units), { signal: listening.signal }));
  let view: View, slots: Spot[] = [];

  function place(i: number, x: number, y: number, scale: number, rotate: number, opacity: number, z: number) {
    const { el, media } = cards[i], slot = slots[i];
    media.style.transform = `${move(x - slot.x, y - slot.y)} scale(${scale}) rotate(${rotate}deg)`;
    fade(media, opacity);
    media.style.setProperty("--line", `${1 / scale}px`);
    el.style.zIndex = String(z);
  }
  function text(i: number, v: number, shift = 0) {
    const { el, info } = cards[i];
    fade(info, v);
    info.style.transform = move(shift, 0);
    el.classList.toggle("on", v > 0.6);
  }
  function heading(v: number) {
    fade(title, v);
    title.style.visibility = v < 0.01 ? "hidden" : "visible";
  }

  function ring(q: number) {
    const { W, H, C, small } = view, cx = W / 2, cy = (H - 72) / 2 + 20;
    const join = ease(span(q, 0, 0.5)), open = ease(span(q, 0.66, 1)), shown = span(q, 0, 0.08);
    heading(span(q, 0.06, 0.26) * (1 - span(q, 0.64, 0.78)));
    cards.forEach(({ picture }, i) => {
      const { x, y } = ringSpot(i, n, view, join), slot = slots[i];
      const turn = (1 - join) * (rnd(i + 9) - 0.5) * 80, scale = (C * (small ? 0.29 : 0.22)) / slot.w;
      if (i === 0) {
        place(0, mix(x, slot.x, open), mix(y, slot.y, open), mix(scale, 1, open), turn, shown, 5);
        tear(picture, Math.max(1 - join, Math.sin(open * Math.PI) * 0.35), 0, slot.w * 0.5);
        text(0, span(q, 0.9, 1));
      } else {
        const out = 1 + open * 1.4;
        place(i, cx + (x - cx) * out, cy + (y - cy) * out, scale, turn, shown * (1 - span(open, 0.1, 0.8)), 2);
        tear(picture, Math.max(1 - join, open), i * 7, slot.w * 0.5);
        text(i, 0);
      }
    });
  }
  /** Project k tears into project k + 1, band by band. */
  function changeChannel(k: number, t: number) {
    const force = Math.sin(t * Math.PI), reach = view.W * (view.small ? 0.35 : 0.22);
    const swap = (band: number) => 0.25 + rnd(band * 5.3 + k) * 0.5;
    const show = (i: number, opacity: number, z: number) => place(i, slots[i].x, slots[i].y, 1, 0, opacity, z);
    cards.forEach(({ picture }, i) => {
      if (i === k || (i === k + 1 && t > 0)) return;
      show(i, 0, 1);
      tear(picture, 0, i, 0);
      text(i, 0);
    });
    show(k, 1, 3);
    tear(cards[k].picture, force, k * 11, reach, t > 0 ? (band) => t < swap(band) : undefined);
    text(k, 1 - span(t, 0, 0.35), -60 * t);
    if (k + 1 < n && t > 0) {
      show(k + 1, 1, 4);
      tear(cards[k + 1].picture, force, k * 11 + 5, reach, (band) => t >= swap(band));
      text(k + 1, span(t, 0.65, 1), 60 * (1 - t));
    }
  }

  return {
    measure(next) {
      view = next;
      slots = cards.map(({ media }) => restingSpot(media, section));
    },
    draw(_, t) {
      const u = t * units, v = u - INTRO, k = clamp(Math.floor(v), 0, n - 1);
      const turn = k < n - 1 ? span(v - k, TURN, 1) : 0, shown = span(u, 0.3, 0.9);
      fade(nav, shown);
      nav.classList.toggle("off", shown < 0.5);
      if (v < 0) ring(u / INTRO);
      else { heading(0); changeChannel(k, turn); }
      const now = v < -0.15 ? -1 : turn > 0.5 ? k + 1 : k;
      jumps.forEach((button, i) => (i === now ? button.setAttribute("aria-current", "true") : button.removeAttribute("aria-current")));
    },
    destroy() {
      listening.abort();
      cards.forEach(({ picture }) => picture.destroy());
      jumps.forEach((button) => button.removeAttribute("aria-current"));
      unmark(section, "on", "off");
    },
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
  hero, teams, work, contact,
};
