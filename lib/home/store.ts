import { useSyncExternalStore } from "react";
import type { SceneId } from "./timeline";

/** What the navbar (in the layout) and the rail need to know about the home page's engine. */
export type HomeState = {
  /** The home page is mounted. */
  active: boolean;
  scene: SceneId | null;
  isLast: boolean;
  /** Scenes are pinned and moving. */
  motion: boolean;
  /** The system or the screen size asked for the plain page, not the visitor. */
  forced: boolean;
  /** The visitor paused everything that moves without scrolling. */
  calm: boolean;
  /** The visitor picked the plain page. */
  plain: boolean;
};
export type HomeHandlers = { next(): void; toggleCalm(): void; togglePlain(): void };

const INACTIVE: HomeState = {
  active: false, scene: null, isLast: false, motion: false, forced: false, calm: false, plain: false,
};
let state = INACTIVE;
const listeners = new Set<() => void>();

export const homeStore = {
  handlers: null as HomeHandlers | null,
  get: () => state,
  set(patch: Partial<HomeState>) {
    const next = { ...state, ...patch };
    if ((Object.keys(next) as (keyof HomeState)[]).every((k) => next[k] === state[k])) return;
    state = next;
    listeners.forEach((fn) => fn());
  },
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => void listeners.delete(fn);
  },
  reset() {
    homeStore.handlers = null;
    homeStore.set(INACTIVE);
  },
};

export const useHome = () => useSyncExternalStore(homeStore.subscribe, homeStore.get, () => INACTIVE);
