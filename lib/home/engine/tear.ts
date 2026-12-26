import { rnd } from "../timeline";

/** A picture or a line of text that can be torn into horizontal bands. `slices` is empty until the picture has loaded. */
export type Tearable = { el: HTMLElement; slices: HTMLElement[]; ghosts: HTMLElement[]; destroy(): void };

const make = (tag: string, className = "") => Object.assign(document.createElement(tag), { className });

/** Covers a picture with bands of itself. They reuse the file the browser already chose, so nothing is downloaded twice. */
export function sliceImage(el: HTMLElement, bands: number, ghosts: boolean): Tearable {
  const img = el.querySelector("img");
  const box = make("div", "slices");
  box.setAttribute("aria-hidden", "true");
  const target: Tearable = {
    el,
    slices: [],
    ghosts: [],
    destroy() {
      img?.removeEventListener("load", build);
      box.remove();
      target.ghosts.forEach((g) => g.remove());
      target.slices = [];
      target.ghosts = [];
      el.classList.remove("torn");
    },
  };
  function build() {
    if (!img?.naturalWidth || target.slices.length) return;
    const url = `url("${img.currentSrc}")`;
    target.slices = Array.from({ length: bands }, (_, i) => {
      const band = make("i");
      band.style.cssText = `top:${(i / bands) * 100}%;height:calc(${100 / bands}% + 1px);background-image:${url};`
        + `background-size:100% ${bands * 100}%;background-position:0 ${(i / (bands - 1)) * 100}%`;
      box.append(band);
      return band;
    });
    el.append(box);
    if (ghosts) {
      target.ghosts = ["red", "blue"].map((colour) => {
        const ghost = make("div", `ghost ${colour}`);
        ghost.style.backgroundImage = url;
        el.append(ghost);
        return ghost;
      });
    }
  }
  if (img?.complete) build();
  if (!target.slices.length) img?.addEventListener("load", build);
  return target;
}

/** The same for a line of text: copies of it, each cut down to one band. */
export function sliceText(el: HTMLElement, bands: number): Tearable {
  const text = el.textContent, box = make("span", "slices");
  box.setAttribute("aria-hidden", "true");
  const slices = Array.from({ length: bands }, (_, i) => {
    const band = make("i");
    band.textContent = text;
    band.style.clipPath = `inset(${(i / bands) * 100}% -5% ${100 - ((i + 1) / bands) * 100}% -5%)`;
    box.append(band);
    return band;
  });
  el.append(box);
  return { el, slices, ghosts: [], destroy() { box.remove(); el.classList.remove("torn"); } };
}

/**
 * amount: 0 whole, 1 fully torn. reach: how far a band can fly, in pixels.
 * visible(k): whether band k shows this picture right now, for two pictures that take turns in one place.
 */
export function tear(target: Tearable, amount: number, seed: number, reach: number, visible?: (band: number) => boolean) {
  const { el, slices, ghosts } = target;
  if (!slices.length) { // still loading, or it failed: the whole picture changes in one go
    el.style.visibility = !visible || visible(0) ? "" : "hidden";
    return;
  }
  el.style.visibility = "";
  const torn = amount > 0.004 || Boolean(visible);
  el.classList.toggle("torn", torn);
  if (torn) {
    slices.forEach((band, k) => {
      band.style.transform = `translate3d(${(rnd(seed + k * 3.7) - 0.5) * 2 * reach * amount}px,0,0)`;
      band.style.opacity = !visible || visible(k) ? "1" : "0";
    });
  }
  ghosts.forEach((ghost, i) => {
    ghost.style.opacity = String(torn ? Math.min(0.75, amount * 1.6) : 0);
    ghost.style.transform = `translate3d(${(i ? 1 : -1) * 36 * amount}px,0,0)`;
  });
}
