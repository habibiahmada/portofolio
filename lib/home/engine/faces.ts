import { ease, rnd, span, type View } from "../timeline";
import type { Tearable } from "./tear";

/**
 * What stays alive between scrolls: the portrait in the hero and the giant words at the end.
 * Bands slip where the pointer crosses them, a short glitch runs every few seconds, and a network
 * of dots drifts behind. All of it runs only while one of the two is on screen.
 */
export type FaceOptions = {
  target: Tearable;
  net: HTMLCanvasElement;
  /** Words that flash along with the glitch. */
  words: HTMLElement;
  /** How far a band can fly, in content widths. */
  reach: number;
  /** The portrait also leans with the pointer and arrives torn. */
  portrait?: boolean;
};
/** base: how torn the scroll wants it. seen: its opacity. */
export type Face = { set(base: number, seen: number): void };
export type Life = {
  add(options: FaceOptions): Face;
  measure(view: View): void;
  setCalm(calm: boolean): void;
  destroy(): void;
};

// A canvas cannot read the page's colour tokens, so the network has its own two per theme.
const TINTS = {
  light: { red: "192 24 24", blue: "31 84 214" },
  dark: { red: "255 90 90", blue: "77 134 255" },
};
const JOLT_MS = 320, JOLT_EVERY = 5000, BIRTH_MS = 1100;

type Point = { x: number; y: number };
type Dot = Point & { vx: number; vy: number; hot: boolean };
type Living = FaceOptions & { ctx: CanvasRenderingContext2D | null; base: number; seen: number; row: number; over: boolean };

export function createLife(): Life {
  const root = document.documentElement, listening = new AbortController(), { signal } = listening;
  const faces: Living[] = [];
  const mouse = { x: -1, y: -1, push: 0, dir: 1, lean: 0 };
  let view: View = { W: 0, H: 0, C: 0, small: false };
  let dots: Dot[] = [], calm = false, frame = 0, born: number | null = null, nextJolt = 0, joltEnd = 0;
  let joltTimer: ReturnType<typeof setTimeout> | undefined;
  let tint = TINTS.dark;

  function readTheme() {
    tint = TINTS[root.classList.contains("dark") ? "dark" : "light"];
    if (calm) faces.forEach(drawNet); // a paused canvas does not repaint by itself
  }

  function paint(face: Living, now: number) {
    const { el, slices } = face.target;
    const birth = face.portrait && !calm && born !== null ? (1 - ease(span(now - born, 0, BIRTH_MS))) * 0.55 : 0;
    const amount = Math.max(face.base, birth), jolt = !calm && now < joltEnd, push = calm || !face.over ? 0 : mouse.push;
    const torn = slices.length > 0 && (amount > 0.004 || jolt || push > 0.01);
    el.classList.toggle("torn", torn);
    if (face.portrait) el.style.translate = calm ? "" : `${mouse.lean * -14}px -47%`;
    if (!torn) return;
    const beat = Math.floor(now / 60);
    slices.forEach((band, k) => {
      let x = (rnd(4 + k * 3.7) - 0.5) * face.reach * view.C * amount;
      if (push > 0.01) { // only the bands near the pointer slip, in the direction it moved
        const d = (k + 0.5) / slices.length - face.row;
        x += mouse.dir * push * 90 * Math.exp(-d * d * 90) * (0.5 + rnd(k + 2));
      }
      if (jolt && rnd(k * 2.3 + beat) > 0.72) x += (rnd(k + beat) - 0.5) * 90;
      band.style.transform = `translate3d(${x}px,0,0)`;
    });
  }

  function link(ctx: CanvasRenderingContext2D, a: Point, b: Point, alpha: number, colour: string) {
    ctx.strokeStyle = `rgb(${colour} / ${alpha})`;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  function moveDots() {
    const { W, H } = view;
    dots.forEach((dot) => { dot.x = (dot.x + dot.vx + W) % W; dot.y = (dot.y + dot.vy + H) % H; });
  }
  /** Where the pointer is on this network, or null while it is over the menu, the footer or another scene. */
  function pointerOn({ net, over }: Living): Point | null {
    if (!over || mouse.x < 0) return null;
    const box = net.getBoundingClientRect(); // the last scene scrolls away while the pointer rests
    const x = mouse.x - box.left, y = mouse.y - box.top;
    return x >= 0 && y >= 0 && x <= box.width && y <= box.height ? { x, y } : null;
  }
  function drawNet(face: Living) {
    const { ctx } = face;
    if (!ctx) return;
    const pointer = pointerOn(face);
    ctx.clearRect(0, 0, view.W, view.H);
    const reach = view.small ? 100 : 160, near = 230;
    dots.forEach((a, i) => {
      for (const b of dots.slice(i + 1)) {
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < reach) link(ctx, a, b, (1 - d / reach) * 0.3, tint.red);
      }
      const m = pointer ? Math.hypot(a.x - pointer.x, a.y - pointer.y) : near;
      if (pointer && m < near) link(ctx, a, pointer, (1 - m / near) * 0.7, tint.blue);
      ctx.fillStyle = `rgb(${a.hot ? tint.red : tint.blue} / .8)`;
      ctx.fillRect(a.x - 1.5, a.y - 1.5, 3, 3);
    });
  }

  function endJolt() {
    clearTimeout(joltTimer);
    faces.forEach((face) => face.words.classList.remove("jolt"));
  }
  function live(now: number) {
    frame = 0;
    const shown = faces.filter((face) => face.seen > 0.02);
    if (calm || document.hidden || !shown.length) return;
    born ??= now;
    nextJolt ||= now + 4000;
    if (now > nextJolt) {
      joltEnd = now + JOLT_MS;
      nextJolt = now + JOLT_EVERY;
      shown.forEach((face) => face.words.classList.add("jolt"));
      joltTimer = setTimeout(endJolt, JOLT_MS);
    }
    mouse.push *= 0.95;
    mouse.lean += ((mouse.x < 0 ? 0 : mouse.x / view.W - 0.5) - mouse.lean) * 0.06;
    moveDots();
    shown.forEach((face) => { paint(face, now); drawNet(face); });
    frame = requestAnimationFrame(live);
  }
  const wake = () => { if (!calm) frame ||= requestAnimationFrame(live); };

  window.addEventListener("pointermove", (e) => {
    if (calm) return;
    if (mouse.x >= 0) {
      const dx = e.clientX - mouse.x;
      mouse.push = Math.min(1, mouse.push + Math.hypot(dx, e.clientY - mouse.y) / 420);
      if (Math.abs(dx) > 2) mouse.dir = Math.sign(dx);
    }
    mouse.x = e.clientX;
    mouse.y = e.clientY;
    faces.forEach((face) => {
      face.over = face.net.closest("section")!.contains(e.target as Node);
      if (face.seen <= 0.02) return;
      const box = face.target.el.getBoundingClientRect();
      face.row = (e.clientY - box.top) / box.height;
    });
  }, { passive: true, signal });
  root.addEventListener("pointerleave", () => { mouse.x = mouse.y = -1; }, { signal });
  document.addEventListener("visibilitychange", wake, { signal });
  const theme = new MutationObserver(readTheme);
  theme.observe(root, { attributes: true, attributeFilter: ["class"] });
  readTheme();

  return {
    add(options) {
      const face: Living = { ...options, ctx: options.net.getContext("2d"), base: 0, seen: 0, row: 0.5, over: false };
      faces.push(face);
      return {
        set(base, seen) {
          face.base = base;
          face.seen = seen;
          face.target.el.style.opacity = String(seen);
          paint(face, performance.now());
          wake();
        },
      };
    },
    measure(next) {
      view = next;
      const density = Math.min(devicePixelRatio, 2);
      faces.forEach(({ net, ctx }) => {
        net.width = net.clientWidth * density;
        net.height = net.clientHeight * density;
        ctx?.setTransform(density, 0, 0, density, 0, 0);
      });
      dots = Array.from({ length: view.small ? 26 : 72 }, (_, i) => ({
        x: rnd(i + 40) * view.W,
        y: rnd(i + 90) * view.H,
        vx: (rnd(i + 7) - 0.5) * 0.35,
        vy: (rnd(i + 17) - 0.5) * 0.35,
        hot: i % 5 === 0,
      }));
      faces.forEach(drawNet);
    },
    setCalm(next) {
      calm = next;
      endJolt();
      joltEnd = 0;
      faces.forEach((face) => { paint(face, performance.now()); drawNet(face); });
      wake();
    },
    destroy() {
      listening.abort();
      theme.disconnect();
      cancelAnimationFrame(frame);
      endJolt();
    },
  };
}
