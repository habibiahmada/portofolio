import type Lenis from "lenis";

const ANCHORS = { offset: -80 };
const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

let lenis: Lenis | null = null;
let anchors = true;

/** The one place that talks to Lenis. Everything also works without it (touch, reduced motion). */
export const scroller = {
  /** The page that the browser's back or forward button last led to, until another page opens. */
  cameBackTo: "",

  attach(instance: Lenis | null) {
    lenis = instance;
    if (lenis) lenis.options.anchors = anchors && ANCHORS;
  },
  /** Moves at once. Reads the page itself, because Lenis learns about a new page height too late. */
  jump(y: number) {
    window.scrollTo({ top: y, behavior: "instant" });
    lenis?.resize();
    lenis?.reset();
  },
  glide(y: number) {
    if (lenis) lenis.scrollTo(y, { duration: 1.1, easing: easeInOut });
    else window.scrollTo({ top: y, behavior: "smooth" });
  },
  /** True while Lenis is already easing the position, so nobody else should. */
  isSmoothing: () => lenis?.isScrolling === "smooth",
  /** Turns Lenis's own handling of #links on or off. */
  setAnchors(on: boolean) {
    anchors = on;
    if (lenis) lenis.options.anchors = on && ANCHORS;
  },
};
