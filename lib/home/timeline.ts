/**
 * The maths behind the scroll-driven home page. Pure functions, no DOM.
 * Lengths are in screens (1 = one viewport height), moments are 0..1.
 */

export type SceneId =
  | "hero" | "teams" | "work" | "open-source" | "story" | "press" | "certified" | "process" | "contact";

export type SceneSpec = {
  id: SceneId;
  /** Screens spent covering the previous scene. */
  enter: number;
  /** Screens spent on the scene's own movement, and the same for small screens. */
  play: number;
  playSmall: number;
  /** The moment of `play` where the picture is finished. Links land here. */
  land: number;
};
export type SceneBox = { top: number; enterPx: number; playPx: number };
/** W and H: size of the pinned screen. C: width of the content column. */
export type View = { W: number; H: number; C: number; small: boolean };

export const SMALL_MAX = 820;

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const span = (v: number, a: number, b: number) => clamp((v - a) / (b - a));
export const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** Fixed pseudo-random numbers, so the same scroll position always looks the same. */
export const rnd = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** Work: the ring takes INTRO units, then each project one unit, resting for TURN of it. */
export const INTRO = 2.3;
export const TURN = 0.6;

export function buildScenes(counts: { companies: number; projects: number; tools: number }): SceneSpec[] {
  const units = INTRO + counts.projects;
  const scene = (id: SceneId, enter: number, play: number, land: number, playSmall = play): SceneSpec =>
    ({ id, enter, play, playSmall, land });
  return [
    scene("hero", 0, 0.75, 0),
    counts.companies ? scene("teams", 0.45, 0.85, 0.3) : null,
    counts.projects ? scene("work", 0, units * 0.54, (INTRO * 0.58) / units, units * 0.42) : null,
    counts.tools ? scene("open-source", 0.7, counts.tools * 0.475, 0.04) : null,
    scene("story", 0.7, 2.5, 0.07),
    scene("press", 0.7, 2.1, 0.45),
    scene("certified", 0.8, 1, 0.95),
    scene("process", 0.7, 1.7, 0.1, 1.9),
    scene("contact", 0.6, 0.6, 1),
  ].filter((s) => s !== null);
}

export type SceneVars = Record<"--enter" | "--play" | "--play-small" | "--next", number>;

/** Numbers CSS needs to size a scene. Consecutive scenes overlap by the next one's `enter`. */
export function sceneVars(specs: SceneSpec[], index: number): SceneVars {
  const s = specs[index];
  return { "--enter": s.enter, "--play": s.play, "--play-small": s.playSmall, "--next": specs[index + 1]?.enter ?? 0 };
}

/** e: how far the scene has covered the previous one. t: how far its own movement is. */
export function progress(y: number, box: SceneBox): { e: number; t: number } {
  return {
    e: box.enterPx ? clamp((y - box.top) / box.enterPx) : 1,
    t: clamp((y - box.top - box.enterPx) / box.playPx),
  };
}

export const yAt = (box: SceneBox, t: number) => box.top + box.enterPx + t * box.playPx;

/**
 * When a control receives focus: the stretch of the scene in which it is visible,
 * and where to go if the reader is outside that stretch.
 * "control" is something visible during the whole scene: the project index, a tool's spine.
 */
export function focusWindow(
  id: SceneId,
  item: { index: number; count: number; kind: "item" | "control" },
): { from: number; to: number; go: number } {
  const { index: i, count: n, kind } = item;
  switch (id) {
    case "hero":
      return { from: 0, to: 0.3, go: 0 };
    case "work": {
      const units = INTRO + n;
      if (kind === "control") return { from: 0.12, to: 1, go: (INTRO * 0.58) / units };
      return { from: (INTRO + i) / units, to: (INTRO + i + TURN) / units, go: (INTRO + i + TURN / 2) / units };
    }
    case "open-source":
      if (kind === "control") return { from: 0, to: 1, go: 0.04 };
      return { from: (i + (i ? 0.2 : 0)) / n, to: (i + 0.75) / n, go: (i + 0.45) / n };
    case "story": // its links sit in the last chapter
      return { from: 0.82, to: 1, go: 0.92 };
    case "press":
      return i === 0 ? { from: 0.38, to: 0.54, go: 0.46 } : { from: 0.82, to: 1, go: 0.92 };
    case "certified":
      return { from: 0.75, to: 1, go: 0.95 };
    case "contact":
      return { from: 0.8, to: 1, go: 1 };
    default:
      return { from: 0, to: 1, go: 0 };
  }
}

/**
 * Centre of fragment i of n while the fragments circle the "Featured projects" title.
 * join: 0 still flying in, 1 in the ring.
 */
export function ringSpot(i: number, n: number, { W, H, C, small }: View, join: number): { x: number; y: number } {
  const cx = W / 2, cy = (H - 72) / 2 + 20, far = 1 + (1 - join) * (0.7 + rnd(i + 2) * 0.9);
  if (!small) {
    const angle = -Math.PI / 2 + ((i + 0.5) / n) * Math.PI * 2 + (1 - join) * 1.5;
    return { x: cx + Math.cos(angle) * C * 0.385 * far, y: cy + Math.sin(angle) * H * 0.315 * far };
  }
  // A phone has no room beside the title: one row above it, one below.
  const above = Math.ceil(n / 2), row = i < above ? -1 : 1, count = i < above ? above : n - above;
  const column = (i < above ? i : i - above) - (count - 1) / 2;
  const step = 0.31 * Math.min(1, 2 / Math.max(1, count - 1));
  return {
    x: cx + column * W * step * far,
    y: cy + row * H * (0.24 + (Math.abs(column) < 0.5 ? 0.07 : 0)) * far,
  };
}

/** Sizes on the open source shelf: a closed tool shows only its spine, the open one gets the rest. */
export function shelf(length: number, count: number, small: boolean): { spine: number; body: number } {
  const spine = small ? 48 : 76;
  return { spine, body: length - spine * count };
}
