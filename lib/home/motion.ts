import { SMALL_MAX } from "./timeline";

/** localStorage key: "1" when the visitor picked the plain page. */
export const PLAIN_KEY = "home-plain";

/** A pinned scene needs this much room; anything smaller gets the plain page. */
const MIN_WIDTH = 360;
const MIN_HEIGHT = 560;
const MIN_HEIGHT_SMALL = 600;
const PATIENCE_MS = 4000;

export function shouldMove(v: { width: number; height: number; reduce: boolean; plain: boolean }): boolean {
  return !v.reduce && !v.plain && v.width >= MIN_WIDTH
    && v.height >= (v.width <= SMALL_MAX ? MIN_HEIGHT_SMALL : MIN_HEIGHT);
}

/**
 * `shouldMove` as an inline script, run before the first paint so the scenes have
 * their final height from the start. If the engine never arrives, it takes the
 * motion layout away again: a plain page beats empty pinned screens. `data-home-late`
 * then tells an engine that arrives after all that someone may already be reading.
 */
export const BOOT_SCRIPT = `(function(){
var r=document.documentElement,w=window.innerWidth,h=window.innerHeight,p=false;
try{p=window.localStorage.getItem("${PLAIN_KEY}")==="1"}catch(e){}
if(p||w<${MIN_WIDTH}||h<(w<=${SMALL_MAX}?${MIN_HEIGHT_SMALL}:${MIN_HEIGHT})||window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;
r.setAttribute("data-home-motion","");
setTimeout(function(){if(r.hasAttribute("data-home-motion")&&!r.hasAttribute("data-home-ready")){r.removeAttribute("data-home-motion");r.setAttribute("data-home-late","")}},${PATIENCE_MS});
})()`;
