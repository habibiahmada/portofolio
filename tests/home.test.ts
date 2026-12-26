import { describe, expect, it } from "bun:test";
import { CHAPTERS, PRESS, STEPS, homeProjects, homeTeams, homeTools, teamName } from "@/lib/data/home";
import { FEATURED_PROJECT_IDS } from "@/lib/data/featured-ids";
import { OPEN_SOURCE_PROJECTS } from "@/lib/data/open-source";
import { projects } from "@/lib/projects";
import type { ProjectRow } from "@/lib/supabase/types";
import { BOOT_SCRIPT, PLAIN_KEY, shouldMove } from "@/lib/home/motion";
import { homeStore } from "@/lib/home/store";
import { buildScenes, focusWindow, progress, ringSpot, sceneVars, shelf, yAt } from "@/lib/home/timeline";

const catalog = projects as unknown as ProjectRow[];
const featured = FEATURED_PROJECT_IDS.map((id) => catalog.find((p) => p.id === id)!);

describe("buildScenes", () => {
  const all = buildScenes({ companies: 5, projects: 6, tools: 4 });

  it("keeps the order", () => {
    expect(all.map((s) => s.id)).toEqual([
      "hero", "teams", "work", "open-source", "story", "press", "certified", "process", "contact",
    ]);
  });

  it("matches the prototype lengths", () => {
    expect(all.map((s) => s.enter)).toEqual([0, 0.45, 0, 0.7, 0.7, 0.7, 0.8, 0.7, 0.6]);
    const work = all[2];
    expect(work.play).toBeCloseTo(8.3 * 0.54);
    expect(work.playSmall).toBeCloseTo(8.3 * 0.42);
    expect(work.land).toBeCloseTo((2.3 * 0.58) / 8.3);
    expect(all[3].play).toBeCloseTo(1.9);
    expect(all[4].play).toBeCloseTo(2.5);
    expect([all[7].play, all[7].playSmall]).toEqual([1.7, 1.9]);
  });

  it("grows with the number of items", () => {
    const s = buildScenes({ companies: 5, projects: 7, tools: 3 });
    expect(s[2].play).toBeCloseTo(9.3 * 0.54);
    expect(s[3].play).toBeCloseTo(1.425);
  });

  it("leaves out empty scenes", () => {
    expect(buildScenes({ companies: 0, projects: 0, tools: 4 }).map((s) => s.id)).toEqual([
      "hero", "open-source", "story", "press", "certified", "process", "contact",
    ]);
  });

  it("gives CSS each scene's own numbers and the next scene's enter", () => {
    expect(sceneVars(all, 0)).toEqual({ "--enter": 0, "--play": 0.75, "--play-small": 0.75, "--next": 0.45 });
    expect(sceneVars(all, 7)).toEqual({ "--enter": 0.7, "--play": 1.7, "--play-small": 1.9, "--next": 0.6 });
    expect(sceneVars(all, 8)["--next"]).toBe(0);
  });
});

describe("progress", () => {
  const box = { top: 1000, enterPx: 500, playPx: 2000 };

  it("is clamped and depends on position only", () => {
    expect(progress(0, box)).toEqual({ e: 0, t: 0 });
    expect(progress(1250, box)).toEqual({ e: 0.5, t: 0 });
    expect(progress(2500, box)).toEqual({ e: 1, t: 0.5 });
    expect(progress(9999, box)).toEqual({ e: 1, t: 1 });
  });

  it("has an inverse", () => expect(yAt(box, 0.5)).toBe(2500));

  it("treats a scene without an entrance as entered", () => {
    expect(progress(0, { top: 0, enterPx: 0, playPx: 100 }).e).toBe(1);
  });
});

describe("focusWindow", () => {
  it("rests on the project that owns the control", () => {
    const w = focusWindow("work", { index: 3, count: 6, kind: "item" });
    expect(w.from).toBeCloseTo(5.3 / 8.3);
    expect(w.to).toBeCloseTo(5.9 / 8.3);
    expect(w.go).toBeCloseTo(5.6 / 8.3);
  });

  it("keeps the project index reachable during the whole scene", () => {
    expect(focusWindow("work", { index: 0, count: 6, kind: "control" })).toMatchObject({ from: 0.12, to: 1 });
  });

  it("opens the tool that owns the control, and leaves spines alone", () => {
    const w = focusWindow("open-source", { index: 2, count: 4, kind: "item" });
    expect([w.from, w.to, w.go].map((n) => +n.toFixed(4))).toEqual([0.55, 0.6875, 0.6125]);
    expect(focusWindow("open-source", { index: 2, count: 4, kind: "control" })).toMatchObject({ from: 0, to: 1 });
  });

  it("separates the two press items", () => {
    expect(focusWindow("press", { index: 0, count: 2, kind: "item" })).toEqual({ from: 0.38, to: 0.54, go: 0.46 });
    expect(focusWindow("press", { index: 1, count: 2, kind: "item" })).toEqual({ from: 0.82, to: 1, go: 0.92 });
  });
});

const roomy = { width: 1440, height: 900, reduce: false, plain: false };
const refused = [{ reduce: true }, { plain: true }, { height: 559 }, { width: 820, height: 599 }, { width: 359 }];

describe("shouldMove", () => {
  it("accepts a normal desktop, also right on the limits", () => {
    expect(shouldMove(roomy)).toBe(true);
    expect(shouldMove({ ...roomy, width: 821, height: 560 })).toBe(true);
    expect(shouldMove({ ...roomy, width: 360, height: 600 })).toBe(true);
  });

  it("refuses reduced motion, a plain choice, and screens without room", () => {
    for (const bad of refused) expect(shouldMove({ ...roomy, ...bad })).toBe(false);
  });
});

/** Runs the inline script against a fake browser and returns the attributes of <html> after `wait` ms. */
function boot(v: typeof roomy, options: { blocked?: boolean; ready?: boolean; wait?: number } = {}) {
  const attributes = new Map<string, string>();
  const root = {
    setAttribute: (k: string, value: string) => void attributes.set(k, value),
    removeAttribute: (k: string) => void attributes.delete(k),
    hasAttribute: (k: string) => attributes.has(k),
  };
  const fakeWindow = {
    innerWidth: v.width,
    innerHeight: v.height,
    matchMedia: () => ({ matches: v.reduce }),
    get localStorage() {
      if (options.blocked) throw new Error("SecurityError");
      return { getItem: (k: string) => (k === PLAIN_KEY && v.plain ? "1" : null) };
    },
  };
  let late: { run: () => void; ms: number } | null = null;
  new Function("window", "document", "setTimeout", BOOT_SCRIPT)(
    fakeWindow,
    { documentElement: root },
    (run: () => void, ms: number) => { late = { run, ms }; },
  );
  if (options.ready) attributes.set("data-home-ready", "");
  const timer = late as { run: () => void; ms: number } | null;
  if (timer && (options.wait ?? 0) >= timer.ms) timer.run();
  return attributes;
}

describe("BOOT_SCRIPT", () => {
  it("agrees with shouldMove", () => {
    const cases = [roomy, { ...roomy, width: 821, height: 560 }, ...refused.map((bad) => ({ ...roomy, ...bad }))];
    for (const v of cases) expect(boot(v).has("data-home-motion")).toBe(shouldMove(v));
  });

  it("survives a localStorage that throws", () => {
    expect(boot(roomy, { blocked: true }).has("data-home-motion")).toBe(true);
  });

  it("gives up after four seconds when the engine never reports ready", () => {
    expect(boot(roomy, { wait: 3999 }).has("data-home-motion")).toBe(true);
    expect(boot(roomy, { wait: 4000 }).has("data-home-motion")).toBe(false);
    expect(boot(roomy, { wait: 4000, ready: true }).has("data-home-motion")).toBe(true);
    expect(boot(roomy, { wait: 4000 }).has("data-home-late")).toBe(true);
    expect(boot(roomy, { wait: 4000, ready: true }).has("data-home-late")).toBe(false);
  });
});

describe("homeProjects", () => {
  it("uses the short copy when the slug is known", () => {
    const [miru] = homeProjects([featured[0]]);
    expect(miru).toMatchObject({
      slug: "miru",
      name: "MIRU",
      result: "Web admin and mobile app on one API",
      role: "Web Developer, Webekspres team, 2026",
      liveUrl: "https://mirubanksampah.id",
    });
  });

  it("falls back to the title before the colon and the description", () => {
    const row = { ...featured[0], id: "unknown", title_en: "New thing: does a lot", description_en: "It does a lot." };
    expect(homeProjects([row])[0]).toMatchObject({
      slug: null, name: "New thing", result: null, role: null, story: "It does a lot.",
    });
  });

  it("hides an empty or placeholder live url", () => {
    const urls = homeProjects(["", "#", " "].map((live_url) => ({ ...featured[0], live_url }))).map((p) => p.liveUrl);
    expect(urls).toEqual([null, null, null]);
  });

  it("covers every featured project", () => {
    const list = homeProjects(featured);
    expect(list).toHaveLength(6);
    for (const p of list) expect([p.name, p.result, p.role, p.slug].every(Boolean)).toBe(true);
  });
});

describe("homeTools", () => {
  it("uses the short copy, keyed by repository id", () => {
    const cli = homeTools(OPEN_SOURCE_PROJECTS).find((t) => t.id === "portofolio-terminal")!;
    expect(cli.text).toBe("This portfolio as a terminal app, written in Go with Bubble Tea.");
    expect(cli.install).toBe("npx habibiahmada");
    expect(cli.site).toEqual({ url: "https://www.npmjs.com/package/habibiahmada", label: "npm" });
  });

  it("falls back to the full description and facts", () => {
    const [tool] = homeTools([{ ...OPEN_SOURCE_PROJECTS[3], id: "new-tool" }]);
    expect(tool.text).toBe(OPEN_SOURCE_PROJECTS[3].description);
    expect(tool.facts).toBe("~225 KB binary. ~30 MB idle. 1,914 emoji.");
    expect(tool.site).toBeNull();
  });
});

it("teamName maps the known companies and passes others through", () => {
  expect(["Neskar", "Webekspres", "Sagasitas", "Smartplus", "PPLG"].map(teamName)).toEqual([
    "SMKN 1 Karawang", "Webekspres", "Yayasan Sagasitas Indonesia", "Smartplus Indonesia",
    "PPLG, software and game development",
  ]);
  expect(teamName("Acme")).toBe("Acme");
});

it("tells five chapters from 2023 and four steps, without an em dash", () => {
  expect(CHAPTERS.map((c) => c.year)).toEqual(["2023", "2025", "2025", "2026", "Now"]);
  expect(STEPS).toHaveLength(4);
  const copy = JSON.stringify([CHAPTERS, STEPS, PRESS, homeProjects(featured), homeTools(OPEN_SOURCE_PROJECTS)]);
  expect(copy).not.toContain("\u2014");
});

describe("homeStore", () => {
  it("tells subscribers once per change, and not when nothing changed", () => {
    homeStore.reset();
    let calls = 0;
    const stop = homeStore.subscribe(() => calls++);
    homeStore.set({ active: true, scene: "work" });
    homeStore.set({ scene: "work" });
    expect(calls).toBe(1);
    stop();
    homeStore.set({ scene: "story" });
    expect(calls).toBe(1);
  });

  it("returns to inactive on reset", () => {
    homeStore.set({ active: true, calm: true });
    homeStore.handlers = { next() {}, toggleCalm() {}, togglePlain() {} };
    homeStore.reset();
    expect(homeStore.get()).toMatchObject({ active: false, scene: null, calm: false });
    expect(homeStore.handlers).toBeNull();
  });
});

it("homeTeams shows full names in a fixed order, new companies last", () => {
  const rows = ["Acme", "Neskar", "PPLG", "Webekspres"].map((name) => ({ id: name, name, logo: `/${name}.webp` }));
  expect(homeTeams(rows).map((t) => t.name)).toEqual([
    "SMKN 1 Karawang", "Webekspres", "PPLG, software and game development", "Acme",
  ]);
});

describe("ringSpot", () => {
  const views = [
    { W: 1440, H: 900, C: 1152, small: false },
    { W: 375, H: 740, C: 375, small: true },
  ];

  it("keeps every fragment on screen and off the title, for one to nine projects", () => {
    for (const view of views) {
      for (let n = 1; n <= 9; n++) {
        for (let i = 0; i < n; i++) {
          const { x, y } = ringSpot(i, n, view, 1);
          const label = `${view.W} wide, ${i + 1} of ${n}: ${Math.round(x)},${Math.round(y)}`;
          expect(x > 0 && x < view.W && y > 0 && y < view.H, label).toBe(true);
          const onTitle = Math.abs(x - view.W / 2) < view.C * 0.2 && Math.abs(y - view.H / 2) < view.H * 0.1;
          expect(onTitle, label).toBe(false);
        }
      }
    }
  });

  it("splits a phone's fragments into a row above the title and one below", () => {
    for (let n = 1; n <= 9; n++) {
      const above = Array.from({ length: n }, (_, i) => ringSpot(i, n, views[1], 1).y < 370);
      expect(above).toEqual(Array.from({ length: n }, (_, i) => i < Math.ceil(n / 2)));
    }
  });
});

describe("shelf", () => {
  it("gives the open tool whatever the closed ones leave", () => {
    expect(shelf(1152, 4, false)).toEqual({ spine: 76, body: 848 });
    expect(shelf(1152, 3, false)).toEqual({ spine: 76, body: 924 });
    expect(shelf(500, 4, true)).toEqual({ spine: 48, body: 308 });
  });
});
