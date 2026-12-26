import {
  clamp, ease, INTRO, mix, ringSpot, rnd, span, TURN, type SceneId, type View,
} from "../timeline";
import { drawArt, forgetArt } from "./art";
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

/** Text beside a picture. It comes from (x, y) and can be clicked once it is mostly there. */
function speak(el: HTMLElement, v: number, x: number, y = 0) {
  fade(el, v);
  el.style.transform = move(x * (1 - ease(v)), y * (1 - ease(v)));
  el.classList.toggle("on", v > 0.6);
}
type Spot = { x: number; y: number; w: number };
/** Centre and width of an element inside its pinned screen. */
function restingSpot(el: Element, section: Element): Spot {
  const a = one(section, ".pin").getBoundingClientRect(), b = el.getBoundingClientRect();
  return { x: b.left - a.left + b.width / 2, y: b.top - a.top + b.height / 2, w: b.width };
}
/** From big and centred (move 0) to its place beside the text (move 1). */
const shrink = (spot: Spot, { W, H }: View, big: number, moved: number) =>
  `${move(mix(W / 2 - spot.x, 0, moved), mix(H / 2 + 28 - spot.y, 0, moved))} scale(${mix(big, 1, moved)})`;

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

/** Paper strips close in from both sides. Then each folder slides up from below and covers the one before it. */
const openSource: Actor = (section) => {
  const strips = all(section, ".strips i"), inner = one(section, ".tools-inner"), list = one(section, ".folders");
  const tools = all(section, ".tool").map((el) => ({
    el, card: one(el, ".card"), picture: one(el, "img"), words: [one(el, ".card-text"), one(el, ".links")],
  }));
  const n = tools.length;
  let drop = 0;
  return {
    measure({ small }) {
      const height = list.clientHeight, tab = height - tools[0].card.offsetHeight;
      const picture = tools[0].picture.offsetWidth / 1.905; // the previews are 1200 by 630
      const used = Math.min(height, tab + (small ? picture + 300 : Math.max(picture, 330)));
      list.style.height = `${used}px`;
      drop = small ? 0 : (height - used) / 2; // a tall screen shares its spare room above and below
    },
    draw(e, t) {
      strips.forEach((strip, i) => {
        const closed = ease(span(e, rnd(i + 3) * 0.35, 0.65 + rnd(i + 3) * 0.2));
        strip.style.transform = `translate3d(${(1 - closed) * (i % 2 ? 101 : -101)}%,0,0)`;
      });
      fade(inner, span(e, 0.8, 1));
      inner.style.transform = move(0, drop);
      const at = t * n, up = tools.map((_, i) => (i ? ease(span(at, i - 0.4, i + 0.2)) : 1));
      tools.forEach(({ el, card, picture, words }, i) => {
        const pushed = up[i + 1] ?? 0, late = ease(span(up[i], 0.45, 1));
        card.style.transform = `translate3d(0,${(1 - up[i]) * 101}%,0) scale(${1 - pushed * 0.06})`;
        picture.style.transform = `scale(${mix(1.25, 1, up[i])})`; // the picture settles as the folder lands
        fade(picture, 1 - pushed * 0.65); // the covered folder goes dark behind the new one
        words.forEach((el, k) => {
          el.style.transform = move((1 - late) * (60 + k * 50), 0);
          fade(el, 1 - pushed * 0.65);
        });
        el.classList.toggle("active", up[i] > 0.5 && pushed <= 0.5);
      });
    },
    destroy: () => unmark(section, "active"),
  };
};

/** The dark closes like a shutter. Then two reels turn against each other: years go up, pictures come down. */
const story: Actor = (section) => {
  const jaws = all(section, ".jaws i"), inner = one(section, ".story-inner");
  const chapters = all(section, ".chapter").map((el) => ({
    el, year: one(el, ".year"), words: one(el, ".words"), frame: one(el, ".frame"), art: one<SVGSVGElement>(el, ".art"),
  }));
  const last = chapters.length - 1;
  let view: View, yearStep = 0, frameStep = 0;
  return {
    measure(next) {
      view = next;
      yearStep = chapters[0].year.offsetHeight + 12;
      frameStep = chapters[0].frame.offsetHeight + 20;
      chapters.forEach(({ art }) => forgetArt(art));
    },
    draw(e, t) {
      const { W, small } = view;
      jaws.forEach((jaw, i) => { jaw.style.transform = `translate3d(0,${(i ? 1 : -1) * (1 - ease(span(e, 0, 0.8))) * 101}%,0)`; });
      fade(inner, span(e, 0.75, 1));
      const v = t * chapters.length, k = Math.min(last, Math.floor(v));
      const now = k < last ? k + ease(span(v - k, 0.55, 1)) : last;
      chapters.forEach(({ el, year, words, frame, art }, i) => {
        const d = i - now, far = Math.abs(d);
        const dim = (floor: number) => (far < 1 ? mix(1, floor, far) : floor * (1 - span(far, 1, 1.7)));
        year.style.transform = small ? move(d * 60, 0) : move(0, d * yearStep);
        fade(year, small ? 1 - span(far, 0, 0.5) : dim(0.2));
        frame.style.transform = small ? move(d * W * 0.92, 0) : move(0, -d * frameStep);
        fade(frame, d > 0 ? 1 - span(d, 0.3, 1) : dim(0.25)); // a blank sheet waiting its turn would look like a broken image
        words.style.transform = move(0, d * 60);
        fade(words, 1 - span(far, 0.05, 0.45));
        el.classList.toggle("on", far < 0.4);
        drawArt(art, i ? span(v, i - 0.35, i + 0.3) : span(e * 0.6 + v, 0.4, 0.9)); // the pen starts as the picture arrives
      });
    },
    destroy() {
      unmark(section, "on");
      chapters.forEach(({ art }) => forgetArt(art));
    },
  };
};

/** Red columns rise. One piece of news at a time: the photo, then it tears away and the award replaces it. */
const press: Actor = (section) => {
  const columns = all(section, ".columns i"), says = all(section, ".say");
  const [photo, award] = all(section, ".shown").map((el) => sliceImage(el, 14, true));
  let view: View, spot: Spot;
  return {
    measure(next) {
      view = next;
      spot = restingSpot(photo.el, section);
    },
    draw(e, t) {
      const { W, H, C, small } = view;
      columns.forEach((column, i) => { column.style.transform = `translate3d(0,${(1 - ease(span(e, i * 0.05, 0.6 + i * 0.05))) * 101}%,0)`; });
      const whole = ease(span(t, 0, 0.16)), moved = ease(span(t, 0.2, 0.34));
      const leave = span(t, 0.54, 0.66), come = ease(span(t, 0.6, 0.76));
      const big = Math.min(small ? W * 0.94 : C * 0.86, (H - 110) * 0.94 * 1.905) / spot.w;
      photo.el.style.transform = shrink(spot, view, big, moved);
      tear(photo, Math.max(1 - whole, leave), 8, spot.w * 0.6);
      fade(photo.el, span(e, 0.7, 0.95) * (1 - span(leave, 0.5, 1)));
      speak(says[0], span(t, 0.3, 0.4) * (1 - span(leave, 0, 0.6)), 50);
      tear(award, 1 - come, 23, spot.w * 0.6);
      fade(award.el, span(t, 0.6, 0.66));
      speak(says[1], span(t, 0.72, 0.84), -50);
    },
    destroy() {
      photo.destroy();
      award.destroy();
      unmark(section, "on");
    },
  };
};

/** A hexagon, the shape of the badge, opens through the red. */
const certified: Actor = (section) => {
  const iris = one(section, ".iris"), say = one(section, ".say"), seal = sliceImage(one(section, ".seal"), 16, false);
  let view: View, spot: Spot;
  return {
    measure(next) {
      view = next;
      spot = restingSpot(seal.el, section);
    },
    draw(e, t) {
      const { W, H } = view, r = Math.hypot(W, H) * 0.6 * ease(span(e, 0, 0.9)), s = r * 0.866;
      const corners = [[0, -r], [s, -r / 2], [s, r / 2], [0, r], [-s, r / 2], [-s, -r / 2]];
      iris.style.clipPath = `polygon(${corners.map(([x, y]) => `${W / 2 + x}px ${H / 2 + y}px`).join(",")})`;
      seal.el.style.transform = shrink(spot, view, Math.min(W * 0.8, H * 0.62) / spot.w, ease(span(t, 0.4, 0.65)));
      tear(seal, 1 - ease(span(e * 0.35 + t, 0.2, 0.72)), 41, spot.w * 1.1);
      fade(seal.el, span(e, 0.45, 0.7));
      speak(say, span(t, 0.58, 0.78), 0, 40);
    },
    destroy() {
      seal.destroy();
      unmark(section, "on");
    },
  };
};

/** The page turns sideways: scrolling down walks along the line from brief to launch. */
const process: Actor = (section) => {
  const panel = one(section, ".panel"), track = one(section, ".track"), walked = one(section, ".walk i");
  const list = one(section, ".steps"), steps = all(section, ".step"), arts = all<SVGSVGElement>(section, ".art");
  const last = steps.length - 1;
  let slide = 0;
  return {
    measure({ W }) {
      slide = Math.max(0, list.offsetWidth - W);
      arts.forEach(forgetArt);
    },
    draw(e, t) {
      const go = span(t, 0.16, 0.92), active = Math.round(go * last);
      panel.style.transform = `translate3d(${(1 - ease(e)) * 100}%,0,0)`;
      track.style.transform = move(-slide * go, 0);
      walked.style.transform = `scaleX(${mix(0.02, 1, go)})`;
      steps.forEach((step, i) => step.classList.toggle("lit", i === active));
      // Each picture finishes as its step reaches the middle of the walk.
      arts.forEach((art, i) => drawArt(art, i ? span(go, (i - 0.8) / last, i / last) : span(e * 0.5 + t * 6, 0.35, 1)));
    },
    destroy() {
      unmark(section, "lit");
      arts.forEach(forgetArt);
    },
  };
};

const contact: Actor = (section, { life }) => {
  const pin = one(section, ".pin"), lead = one(section, ".contact-lead"), rows = all(section, ".reach li"), net = one<HTMLCanvasElement>(section, ".net");
  const words = one(section, ".huge"), target = sliceText(words, 9);
  const face = life.add({ target, net, words, reach: 1 });
  return {
    measure() {},
    draw(e, t) {
      pin.style.backgroundColor = `color-mix(in srgb, var(--page) ${span(e, 0, 0.8) * 100}%, transparent)`;
      face.set(1 - ease(span(e * 0.4 + t * 0.6, 0.2, 0.85)), span(e, 0.4, 0.9));
      fade(net, span(e, 0.5, 1));
      fade(lead, span(t, 0.4, 0.7));
      rows.forEach((row, i) => { // the rows slide in from both sides, like the slices of the title
        const v = ease(span(t, 0.4 + i * 0.12, 0.7 + i * 0.12));
        fade(row, v);
        row.style.transform = move((1 - v) * (i % 2 ? 120 : -120), 0);
      });
    },
    destroy: () => target.destroy(),
  };
};

/** A scene without an actor would simply stay pinned. */
export const ACTORS: Partial<Record<SceneId, Actor>> = {
  hero, teams, work, "open-source": openSource, story, press, certified, process, contact,
};
