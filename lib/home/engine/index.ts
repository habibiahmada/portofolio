import { scroller } from "@/lib/scroll";
import { PLAIN_KEY, shouldMove } from "../motion";
import { homeStore } from "../store";
import {
  focusWindow, mix, progress, SMALL_MAX, yAt, type SceneBox, type SceneId, type SceneSpec, type View,
} from "../timeline";
import { createLife, type Life } from "./faces";
import { ACTORS, type SceneActor } from "./scenes";

const Y_KEY = "home-y";
const BAR = 64; // height of the navbar
/** Inline styles the engine writes. React's own ones (`top`, `left`, `color`, the scene lengths) stay. */
const WRITTEN = [
  "transform", "translate", "opacity", "visibility", "z-index", "background-color", "pointer-events",
  "clip-path", "stroke-dashoffset", "width", "height", "--line", "--spine", "--body",
];

// Private mode can refuse storage. The choice then lasts until the site is loaded again.
const memory = new Map<string, string | null>();
function read(storage: "localStorage" | "sessionStorage", key: string) {
  try { return memory.get(key) ?? window[storage].getItem(key); } catch { return null; }
}
function write(storage: "localStorage" | "sessionStorage", key: string, value: string | null) {
  try {
    if (value === null) window[storage].removeItem(key);
    else window[storage].setItem(key, value);
    memory.delete(key);
  } catch { memory.set(key, value); }
}

/**
 * The window the page was last fitted to. Phones resize the window when the address bar hides or
 * returns. That alone must not restart the page or swap motion for the plain page, also not after Back.
 */
let fitted = { width: 0, height: 0 };
function refit() {
  const width = window.innerWidth, height = window.innerHeight;
  if (width === fitted.width && width <= SMALL_MAX && Math.abs(height - fitted.height) < 130) return false;
  fitted = { width, height };
  return true;
}

type Scene = SceneSpec & { el: HTMLElement; pin: HTMLElement; box: SceneBox; actor?: SceneActor; key: string };

/**
 * Turns scroll position into pictures. Owns everything between "the home page is on screen"
 * and "it is gone": motion or plain page, measuring, the frame loop, links, and focus.
 */
export function createEngine(root: HTMLElement, specs: SceneSpec[]): { destroy(): void } {
  const html = document.documentElement;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const listening = new AbortController(), { signal } = listening;
  const scenes: Scene[] = specs.flatMap((spec) => {
    const el = root.querySelector<HTMLElement>(`#${spec.id}`), pin = el?.querySelector<HTMLElement>(".pin");
    return el && pin ? [{ ...spec, el, pin, box: { top: 0, enterPx: 0, playPx: 1 }, key: "" }] : [];
  });
  const find = (id: string) => scenes.find((s) => s.id === id);

  // The boot script gave up waiting, and someone is already reading the plain page: leave it alone.
  const late = html.hasAttribute("data-home-late") && window.scrollY > 0;
  html.removeAttribute("data-home-late");

  let plain = late || read("localStorage", PLAIN_KEY) === "1", calm = false, motion = false, printing = false;
  let view: View = { W: 0, H: 0, C: 0, small: false };
  let life: Life | null = null;
  let current: Scene = scenes[0], moment = 0; // where the reader is, so a resize can keep them there
  let pos: number | null = null, frame = 0, lastY = window.scrollY, touched = false;
  let printedFrom: number | null = null;
  let leftOn: Element | null = null; // what had focus when the reader went to another window

  /* ---------- Drawing ---------- */
  const isEntered = (s: Scene, y: number) => y >= s.box.top + s.box.enterPx * 0.6;
  function setCurrent(next: Scene) {
    current = next;
    homeStore.set({ scene: next.id, isLast: next === scenes.at(-1) });
  }
  function draw(y: number) {
    for (const s of scenes) {
      const { e, t } = progress(y, s.box), key = `${e.toFixed(4)}|${t.toFixed(5)}`;
      s.pin.classList.toggle("here", isEntered(s, y));
      s.pin.classList.toggle("full", e === 1);
      if (key !== s.key) {
        s.key = key;
        s.actor?.draw(e, t);
      }
    }
    setCurrent(scenes.findLast((s) => isEntered(s, y)) ?? scenes[0]);
    moment = progress(y, current.box).t;
  }
  function tick() {
    frame = 0;
    const y = window.scrollY;
    if (!motion) { // the plain page only needs to know which section is being read
      setCurrent(scenes.findLast((s) => s.el.getBoundingClientRect().top < window.innerHeight * 0.4) ?? scenes[0]);
      moment = current.land;
      return;
    }
    const settled = pos === null || Math.abs(y - pos) > view.H * 1.2 || scroller.isSmoothing();
    pos = settled || pos === null ? y : mix(pos, y, 0.16);
    if (Math.abs(y - pos) < 0.6) pos = y;
    draw(pos);
    if (pos !== y) wake();
  }
  const wake = () => { frame ||= requestAnimationFrame(tick); };
  function jump(y: number) {
    scroller.jump(y);
    lastY = window.scrollY;
    pos = null;
    wake();
  }

  /* ---------- Motion on and off ---------- */
  function forgetFrame() {
    root.querySelectorAll<HTMLElement>("[style]").forEach((el) => {
      if (!el.closest(".slices")) WRITTEN.forEach((name) => el.style.removeProperty(name));
    });
    scenes.forEach((s) => { s.key = ""; });
  }
  function measure() {
    forgetFrame();
    const { clientWidth: W, clientHeight: H } = scenes[0].pin;
    const small = window.innerWidth <= SMALL_MAX;
    view = { W, H, C: Math.min(W, 1152), small };
    scenes.forEach((s, i) => {
      // Read one screen from the page: on phones 100vh differs from innerHeight.
      const play = small ? s.playSmall : s.play, next = scenes[i + 1]?.enter ?? 0;
      const screen = s.el.offsetHeight / (1 + s.enter + play + next);
      s.box = { top: s.el.getBoundingClientRect().top + window.scrollY, enterPx: s.enter * screen, playPx: play * screen };
    });
    life?.measure(view);
    scenes.forEach((s) => s.actor?.measure(view));
    pos = null;
    draw(window.scrollY);
  }
  function start() {
    motion = true;
    html.setAttribute("data-home-motion", "");
    const ownLife = life = createLife();
    const stage = {
      life: ownLife,
      go(id: SceneId, t: number) { const s = find(id); if (s) { touched = true; jump(yAt(s.box, t)); } },
    };
    scenes.forEach((s) => { s.actor = ACTORS[s.id]?.(s.el, stage); });
    measure();
    ownLife.setCalm(calm);
  }
  function stop() {
    motion = false;
    scenes.forEach((s) => {
      s.actor?.destroy();
      s.actor = undefined;
      s.pin.classList.remove("here", "full");
    });
    life?.destroy();
    life = null;
    forgetFrame();
    html.removeAttribute("data-home-motion");
  }
  const wantsMotion = () =>
    !printing && shouldMove({ ...fitted, reduce: reduce.matches, plain });
  const publish = () => {
    html.toggleAttribute("data-home-calm", calm && motion);
    homeStore.set({ motion, plain, calm, forced: !plain && !motion });
  };
  /** Applies the visitor's choice, the system's, and the window size. Keeps the section being read. */
  function update() {
    const scene = current, t = moment, was = motion;
    if (wantsMotion()) motion ? measure() : start();
    else if (motion) stop();
    publish();
    if (motion) jump(yAt(scene.box, was ? t : scene.land));
    else if (was) jump(scene.el.getBoundingClientRect().top + window.scrollY - BAR);
  }

  /* ---------- Links, buttons, focus ---------- */
  homeStore.handlers = {
    next() {
      const s = scenes[scenes.indexOf(current) + 1];
      touched = true;
      if (s) scroller.glide(yAt(s.box, s.land));
    },
    toggleCalm() {
      calm = !calm;
      life?.setCalm(calm);
      publish();
    },
    togglePlain() {
      plain = !plain;
      write("localStorage", PLAIN_KEY, plain ? "1" : null);
      update();
    },
  };
  // Links inside the page land on a finished picture, not halfway through a transition.
  document.addEventListener("click", (event) => {
    if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target instanceof Element && event.target.closest<HTMLAnchorElement>('a[href^="#"]');
    if (!link || !motion) return;
    const target = document.getElementById(link.hash.slice(1)), s = scenes.find(({ el }) => target && el.contains(target));
    if (!target || !s) return;
    event.preventDefault();
    touched = true;
    if (target !== s.el) { // a tool on the shelf
      const tools = [...s.el.querySelectorAll(".tool")];
      scroller.glide(yAt(s.box, (tools.indexOf(target) + 0.45) / tools.length));
      return;
    }
    history.pushState(null, "", link.hash);
    s.el.tabIndex = -1;
    s.el.focus({ preventScroll: true });
    jump(yAt(s.box, s.land));
  }, { signal });
  // Tabbing to something that is not on screen brings its moment on screen.
  window.addEventListener("blur", () => { leftOn = document.activeElement; }, { signal });
  root.addEventListener("focusin", ({ target }) => {
    const returning = target === leftOn; // the browser gives focus back; nobody pressed Tab
    leftOn = null;
    if (returning) return;
    const s = scenes.find(({ el }) => target instanceof Element && el.contains(target));
    if (!motion || !s || !(target instanceof Element) || target === s.el) return;
    const items = [...s.el.querySelectorAll(".project, .tool, .beat")], index = items.findIndex((el) => el.contains(target));
    const kind = index < 0 || target.matches(".spine") ? "control" : "item";
    const { from, to, go } = focusWindow(s.id, { index, count: items.length, kind });
    if (window.scrollY < yAt(s.box, from) - 2 || window.scrollY > yAt(s.box, to) + 2) jump(yAt(s.box, go));
  }, { signal });

  /* ---------- Window ---------- */
  window.addEventListener("scroll", () => {
    lastY = window.scrollY;
    wake();
  }, { passive: true, signal });
  // Lower pictures would otherwise start loading only once their moment has already arrived.
  window.addEventListener("scroll", () => {
    root.querySelectorAll<HTMLImageElement>('img[loading="lazy"]').forEach((img) => { img.loading = "eager"; });
  }, { once: true, passive: true, signal });
  window.addEventListener("resize", () => { if (refit()) update(); }, { signal });
  reduce.addEventListener("change", update, { signal });
  // On paper only the plain page makes sense: pinned scenes would print as empty sheets.
  for (const type of ["beforeprint", "afterprint"]) {
    window.addEventListener(type, () => {
      const { scrollY } = window, start = type === "beforeprint";
      if (start) printedFrom = motion ? scrollY : null;
      printing = start;
      update();
      if (!start && motion && printedFrom !== null) jump(printedFrom);
    }, { signal });
  }
  const remember = () => write("sessionStorage", Y_KEY, String(Math.round(lastY)));
  window.addEventListener("pagehide", remember, { signal });
  for (const type of ["wheel", "touchstart", "pointerdown", "keydown"]) {
    window.addEventListener(type, () => { touched = true; }, { once: true, passive: true, signal });
  }

  /* ---------- Start ---------- */
  scroller.setAnchors(false);
  refit();
  if (wantsMotion()) start();
  else html.removeAttribute("data-home-motion");
  publish();
  homeStore.set({ active: true });
  html.setAttribute("data-home-ready", "");

  // The place to open: where the reader was, or the scene in the address. The browser and the router
  // scroll by themselves a little later, so say it again until the reader takes over.
  const returned = scroller.cameBackTo === window.location.pathname;
  const back = returned ? Number(read("sessionStorage", Y_KEY)) : 0;
  const linked = returned ? undefined : find(window.location.hash.slice(1));
  function settle() {
    if (touched || signal.aborted) return;
    if (back) jump(back);
    else if (linked && motion) jump(yAt(linked.box, linked.land));
  }
  function remeasure() { // text in its real font changed the sizes inside a screen, not the scenes' own lengths
    if (signal.aborted) return;
    if (motion) measure();
    settle();
  }
  settle();
  requestAnimationFrame(() => requestAnimationFrame(settle));
  // Pictures have their sizes in the HTML, so only fonts still on their way are worth measuring again.
  if (document.readyState !== "complete") window.addEventListener("load", settle, { signal });
  if (document.fonts?.status === "loading") document.fonts.ready.then(remeasure);
  wake();

  return {
    destroy() {
      remember();
      listening.abort();
      cancelAnimationFrame(frame);
      stop();
      for (const name of ["ready", "calm", "late"]) html.removeAttribute(`data-home-${name}`);
      scenes.forEach((s) => s.el.removeAttribute("tabindex"));
      scroller.setAnchors(true);
      homeStore.reset();
    },
  };
}
