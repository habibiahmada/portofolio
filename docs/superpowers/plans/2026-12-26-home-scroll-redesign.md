# Home Scroll Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the card-based home page with nine pinned, scroll-driven scenes that still work as a complete plain page, in both themes.

**Architecture:** Every section is server-rendered and styled as the plain page. A tiny inline script decides before the first paint whether the visitor gets motion and sets `data-home-motion` on `<html>`; CSS then gives each section its tall height and sticky pin, so nothing shifts when JavaScript arrives. One client component mounts a plain-TypeScript engine that maps scroll position to `transform`, `opacity`, and `clip-path`. Navbar and page talk through a small store, because the navbar lives in the layout and the engine in the page.

**Tech Stack:** Next.js 16.3, React 19, Tailwind 4 plus one CSS file for the home, Lenis, next-themes, `bun test`, `playwright-core` (dev only) for browser checks.

**Spec:** `docs/superpowers/specs/2026-12-26-home-scroll-redesign-design.md`

**Prototype:** `/home/habibiahmada/projects/personal branding/prototype-beranda/` (not in git). "Port X" below means: same behaviour and numbers as X there, rewritten in the file named here. The spec wins where they differ.

## Global Constraints

- No new runtime dependency. `playwright-core` is a devDependency.
- No em dashes in any text. No underlined text as a control. No invented facts; copy comes from the spec or the prototype, word for word.
- Content max width 1152px; only backgrounds run edge to edge. "Let's talk" is as wide as that column.
- Radii: 20px pictures and panels, 12px buttons, full circle for icon buttons.
- Colours: exactly the table in the spec. No other whites or greys with a warm tint.
- Interactive targets at least 44x44px. Text contrast at least 4.5:1, large text 3:1, in both themes.
- "Small" means viewport width 820px or less, everywhere.
- Plain page when: reduced motion, the visitor chose it, height under 560px (under 600px when small), or width under 360px.
- No React state per frame. The engine writes styles inside one `requestAnimationFrame`.
- `/about` and `/services` change only in their navbar.
- Read the relevant guide in `node_modules/next/dist/docs/` before using a Next.js API. Load the `antislop` skills and `modern-web-guidance` before UI work.
- Commits: English, Conventional Commits, no AI attribution, account `habibiahmada`. Stage files by path; never stage `graphify-out/` or `public/data/certificates/`, which were already modified before this work.

## Review Focus

1. **The engine's JavaScript never arrives after the inline script chose motion** (failed chunk, blocked script): the page must fall back to the plain page, not stay as empty pinned screens. Test in Task 4.
2. **Back button from a case study:** the reader returns to the project they left, already drawn. Test in Task 4.
3. **A different number of items, or none** (seven projects, three tools, companies empty because Supabase failed): scenes adapt or are left out. Tests in Tasks 1 and 5.
4. **A project image is slow or fails:** its text stays usable, the tear never shows empty bands, and nothing throws. Test in Task 5.
5. **Storage is blocked** (private mode, strict settings): the plain/animated choice works for the visit and nothing throws. Test in Task 4.

## File Structure

| File | Responsibility |
|---|---|
| `lib/data/home.ts` | Short project copy by slug, chapters, press, process steps, team names; `homeProjects()`, `homeTools()`, `teamName()` |
| `lib/home/timeline.ts` | Pure maths: scene lengths, landing points, focus windows, easing |
| `lib/home/motion.ts` | `shouldMove()`, `BOOT_SCRIPT`, the storage key |
| `lib/home/store.ts` | State shared by navbar, rail, and engine |
| `lib/scroll.ts` | The one place that talks to Lenis: jump, glide, came-back flag |
| `lib/home/engine/index.ts` | Lifecycle, measuring, frame loop, links, focus |
| `lib/home/engine/tear.ts` | Slices, colour ghosts, text slices |
| `lib/home/engine/faces.ts` | Portrait and "Let's talk": pointer slip, glitch, node network |
| `lib/home/engine/scenes.ts` | One `draw(e, t)` per scene |
| `components/home/*.tsx` | One server component per scene, plus `drawings.tsx`, `scene.tsx` |
| `components/home/home-motion.tsx`, `rail.tsx`, `copy-button.tsx` | The only client components of the home |
| `components/home/home.css` | Plain page first, motion rules under `html[data-home-motion]` |
| `components/navigation.tsx` | Ruled navbar for every public page |
| `scripts/check-home.mjs` | Browser checks |

---

### Task 1: Data and pure logic

**Files:**
- Create: `lib/data/home.ts`, `lib/home/timeline.ts`, `lib/home/motion.ts`
- Test: `tests/home.test.ts`
- Modify: `.github/workflows/test.yml` (run `bun test tests/api.test.ts tests/home.test.ts`)

**Interfaces (produces):**
```ts
// lib/data/home.ts
type HomeProject = { id: string; slug: string | null; name: string; result: string | null; story: string; role: string | null; image: string; liveUrl: string | null }
type HomeTool = { id: string; name: string; kind: string; text: string; facts: string; image: string; repoUrl: string; site: { url: string; label: string } | null; install: string | null }
type DrawingId = "code" | "tracks" | "classroom" | "clients" | "seat" | "scope" | "slice" | "harden" | "measure"
type Chapter = { year: string; when: string; title: string; text: string; drawing: DrawingId }
const CHAPTERS: Chapter[]; const STEPS: { title: string; text: string; drawing: DrawingId }[]
function homeProjects(rows: ProjectRow[]): HomeProject[]
function homeTools(list: OpenSourceProject[]): HomeTool[]
function teamName(companyName: string): string

// lib/home/timeline.ts
type SceneId = "hero" | "teams" | "work" | "open-source" | "story" | "press" | "certified" | "process" | "contact"
type SceneSpec = { id: SceneId; enter: number; play: number; playSmall: number; land: number } // screens; land is 0..1 of play
type SceneBox = { top: number; enterPx: number; playPx: number }
const INTRO = 2.3, TURN = 0.6
function buildScenes(counts: { companies: number; projects: number; tools: number }): SceneSpec[]
function sceneVars(specs: SceneSpec[], index: number): Record<"--enter" | "--play" | "--play-small" | "--next", number>
function progress(y: number, box: SceneBox): { e: number; t: number }
function yAt(box: SceneBox, t: number): number
function focusWindow(id: SceneId, item: { index: number; count: number; kind: "item" | "control" }): { from: number; to: number; go: number }
clamp, span, ease, mix, rnd // as in the prototype

// lib/home/motion.ts
const PLAIN_KEY = "home-plain"
function shouldMove(v: { width: number; height: number; reduce: boolean; plain: boolean }): boolean
const BOOT_SCRIPT: string
```

- [ ] **Step 1: Issue and branch.** `gh issue create` (goal, the spec's "Done when" as criteria, `--assignee @me`, an existing label), then `gh issue develop <N> --name feat/<N>-home-scroll-redesign --base main --checkout`. Commit the spec (status line changed to "approved") and this plan as `docs: add home scroll redesign spec and plan`.

- [ ] **Step 2: Write the failing tests.**

```ts
describe("buildScenes", () => {
  const all = buildScenes({ companies: 5, projects: 6, tools: 4 });
  it("keeps the order", () => expect(all.map((s) => s.id)).toEqual(
    ["hero", "teams", "work", "open-source", "story", "press", "certified", "process", "contact"]));
  it("matches the prototype lengths", () => {
    expect(all.map((s) => s.enter)).toEqual([0, 0.45, 0, 0.7, 0.7, 0.7, 0.8, 0.7, 0.6]);
    const work = all[2];
    expect(work.play).toBeCloseTo(8.3 * 0.54); expect(work.playSmall).toBeCloseTo(8.3 * 0.42);
    expect(work.land).toBeCloseTo((2.3 * 0.58) / 8.3);
    expect(all[3].play).toBeCloseTo(1.9);           // 0.475 per tool
    expect(all[4].play).toBeCloseTo(2.5);           // 0.5 per chapter
    expect([all[7].play, all[7].playSmall]).toEqual([1.7, 1.9]);
  });
  it("grows with the number of items", () => {
    const s = buildScenes({ companies: 5, projects: 7, tools: 3 });
    expect(s[2].play).toBeCloseTo(9.3 * 0.54); expect(s[3].play).toBeCloseTo(1.425);
  });
  it("leaves out empty scenes", () => expect(buildScenes({ companies: 0, projects: 0, tools: 4 }).map((s) => s.id))
    .toEqual(["hero", "open-source", "story", "press", "certified", "process", "contact"]));
});
it("sceneVars reads the next scene's enter, 0 on the last", () => { /* hero --next 0.45; contact --next 0 */ });
it("progress is clamped and reversible", () => {
  const box = { top: 1000, enterPx: 500, playPx: 2000 };
  expect(progress(0, box)).toEqual({ e: 0, t: 0 }); expect(progress(1250, box)).toEqual({ e: 0.5, t: 0 });
  expect(progress(2500, box)).toEqual({ e: 1, t: 0.5 }); expect(progress(9999, box)).toEqual({ e: 1, t: 1 });
  expect(yAt(box, 0.5)).toBe(2500);
  expect(progress(0, { top: 0, enterPx: 0, playPx: 100 }).e).toBe(1);
});
it("shouldMove", () => {
  const ok = { width: 1440, height: 900, reduce: false, plain: false };
  expect(shouldMove(ok)).toBe(true);
  for (const bad of [{ reduce: true }, { plain: true }, { height: 559 }, { width: 820, height: 599 }, { width: 359 }])
    expect(shouldMove({ ...ok, ...bad })).toBe(false);
  expect(shouldMove({ ...ok, width: 821, height: 560 })).toBe(true);
});
// Runs BOOT_SCRIPT with fake window, document, localStorage, matchMedia.
it("BOOT_SCRIPT agrees with shouldMove for every case above", () => {});
it("BOOT_SCRIPT survives a localStorage that throws", () => {});
describe("homeProjects", () => {
  it("uses the short copy when the slug is known", () => { /* MIRU row: name "MIRU", result "Web admin and mobile app on one API" */ });
  it("falls back to title before the colon and description", () => { /* unknown id: result null, story = description_en */ });
  it("hides an empty or # live url", () => { /* liveUrl null */ });
  it("covers all six featured ids", () => { /* rows from public/data/projects.json: every result is non-null */ });
});
it("teamName maps the five known companies and passes others through", () => {
  expect(teamName("Neskar")).toBe("SMKN 1 Karawang"); expect(teamName("Acme")).toBe("Acme");
});
it("has five chapters from 2023, no em dash anywhere in the copy", () => {});
```
The comments name the assertion to write; write each as code.

- [ ] **Step 3:** Run `bun test tests/home.test.ts`. Expected: fails, modules not found.

- [ ] **Step 4: Implement the three modules.**
  - Copy: `PROJECTS`, `CHAPTERS` in the prototype's `script.js`; steps, team names, and press text in its `index.html`. Short tool texts and facts from `OSS`, keyed by the ids in `lib/data/open-source.ts` (the CLI is `portofolio-terminal`), falling back to the existing description and facts joined with ". ".
  - Slug: `getCaseStudySlugByProjectId(id) ?? getProjectTaxonomy(id)?.slug ?? null`, as `FeaturedProjectCard` does today.
  - `focusWindow`: the numbers in the prototype's `focusin` handler. `kind: "control"` covers an always-visible control of that scene (project index, spines).
  - `BOOT_SCRIPT`: ES5, reads `PLAIN_KEY` inside `try`, sets `data-home-motion=""` on `<html>`, then after 4 seconds removes it again if `data-home-ready` is missing.

- [ ] **Step 5:** Run `bun test tests/home.test.ts`. Expected: all pass.
- [ ] **Step 6:** Commit `feat(home): add scene timeline and short home copy`.

---

### Task 2: Ruled navbar on every public page

**Files:**
- Create: `lib/home/store.ts`, `lib/scroll.ts`, `scripts/check-home.mjs`
- Modify: `components/navigation.tsx`, `components/ui/animated-theme-toggle.tsx`, `components/smooth-scroll.tsx`, `app/globals.css`, `package.json`
- Test: `tests/home.test.ts`, `scripts/check-home.mjs`

**Interfaces (produces):**
```ts
// lib/home/store.ts
type HomeState = { active: boolean; scene: SceneId | null; isLast: boolean; motion: boolean; forced: boolean; calm: boolean; plain: boolean }
type HomeHandlers = { next(): void; toggleCalm(): void; togglePlain(): void }
const homeStore: { get(): HomeState; set(patch: Partial<HomeState>): void; subscribe(fn: () => void): () => void; handlers: HomeHandlers | null; reset(): void }
function useHome(): HomeState          // useSyncExternalStore, server snapshot = inactive

// lib/scroll.ts
const scroller: { attach(l: Lenis | null): void; jump(y: number): void; glide(y: number): void; isSmoothing(): boolean; setAnchors(on: boolean): void; cameBack: boolean }
```
`forced` is true when the system or the screen size, not the visitor, asked for the plain page. `jump` is instant, `glide` animated; both work with and without Lenis.

CSS tokens for later tasks, in `:root` and `.dark` of `app/globals.css`, values from the spec's table: `--page`, `--sheet`, `--bar`, `--ink` (text), `--on-ink` (`#ffffff` / `#050506`), `--quiet` (secondary text), `--accent`, `--accent-solid`, `--rule` (`#cdcdd4` / `#3f3f49`), `--edge` (`#85858e` / `#6d6d78`). Existing tokens stay untouched.

- [ ] **Step 1: Write the browser harness and its first failing checks.** `bun add -d playwright-core`. `node scripts/check-home.mjs <suite...>` opens `BASE_URL` (default `http://localhost:3000`) in headless Chromium (`CHROMIUM_PATH`, else Playwright's own install), waits for `load` and not `networkidle`, runs at most four pages at once, prints one line per check, and exits 1 on any failure. Suite `navbar` asserts, on `/about` at 1440x900 and 375x740, in both colour schemes:
  - header height 64, bottom border visible, links in the order Work, About, Services, Blog, then theme, then Contact
  - Work goes to `/projects`, Contact to `/#contact`
  - at 820px and below: a "Menu" button with that visible label opens a list of pages; Escape closes it
  - the theme button is in the bar at 768px and only in the menu at 375px; its name is "Switch to dark mode" or "Switch to light mode"; clicking changes the theme and `scrollY` stays the same
  - every control at least 44x44, no horizontal overflow, no console errors
- [ ] **Step 2:** `bun run dev`, then `node scripts/check-home.mjs navbar`. Expected: FAIL on header height.
- [ ] **Step 3: Add store tests** to `tests/home.test.ts`: `set` notifies subscribers once per change and not when nothing changed; `reset()` returns to inactive and clears `handlers`. Run them, see them fail.
- [ ] **Step 4: Implement.**
  - Navbar look: port `.top`, `.bar`, `.logo`, `#menu` rules, using the tokens. The menu is a native `popover`. Fixed bar 64px high; the spacer below it becomes `h-16` and is not rendered on `/`.
  - On `/`: Work is `#work` and Contact `#contact`; the menu also lists Open source, My story, Press, Process, and CV (`/data/cv/cv-habibi.pdf`), then the pause and plain rows when `useHome().active && !forced`. "Work" gets `aria-current="true"` while `scene === "work"`; on other pages keep `aria-current="page"`. The red progress line is rendered on `/` only (`animation-timeline: scroll(root)` inside `@supports`).
  - Keep `role="banner"`, which the page transitions in `globals.css` select on. Remove the framer-motion entrance and the scroll-dependent blur.
  - `AnimatedThemeToggle` takes `variant: "cell" | "row"`; both keep the circle transition; `row` shows its label as text.
  - `SmoothScroll` attaches its Lenis to `scroller`, detaches on unmount, sets `scroller.cameBack = true` on `popstate`, and clears it in an effect on `pathname` change. That passive effect runs after the home's layout effect, which is what lets the home read the flag first.
- [ ] **Step 5:** `bun test tests/home.test.ts`, `node scripts/check-home.mjs navbar`, `bun run lint`, `bunx tsc --noEmit`. Expected: all pass.
- [ ] **Step 6:** Look at `/about`, `/services`, `/projects`, `/blog` in both themes: sticky sidebars (`top-28`) still clear the bar, content starts below it.
- [ ] **Step 7:** Commit `feat(nav): replace the header with a ruled bar on every page`.

---

### Task 3: The plain home page

**Files:**
- Create: `components/home/{scene,hero,teams,work,tools,story,press,certified,process,contact,drawings,copy-button}.tsx`, `components/home/home.css`
- Modify: `app/(public)/page.tsx`, `app/globals.css` (remove the `#projects, #companies` `content-visibility` rule)
- Delete, once `grep` shows no other user: `components/sections/{hero,projects,press,open-source,home-below-fold}.tsx`, `components/ui/{featured-project-card,cv-modal}.tsx`, and `CertificationBadge` in `certification-badge.tsx` (keep `AwsBadgeLink`)
- Test: `scripts/check-home.mjs` suite `plain`

**Interfaces:**
- Consumes: Task 1 data and `sceneVars`, Task 2 tokens.
- Produces the markup the engine relies on: `<main data-home>`; every section is `<Scene id vars>` rendering `<section id class="scene scene-<id>" style={vars}><div class="pin">`; tearable pictures are `[data-tear]` around one `<img>`; drawings are `<svg class="art">` whose strokes carry `pathLength="1"`; purely decorative motion elements carry `class="wipe"` and `aria-hidden`.

- [ ] **Step 1: Write suite `plain`** (reduced motion on, plus one run with JavaScript off):
  - section ids in the spec's order, one `h1`, the exact headings from the spec, 6 projects, 4 tools, 5 chapters, 4 steps, 9 finished drawings
  - every link in the prototype exists with the same destination, except that links to the site itself are relative
  - full Tab run: every stop visible, at least 44x44, not covered (use the hit test in the prototype's checks: `elementFromPoint` at the centre must be inside the control)
  - no horizontal overflow at 360x640, 375x740, 768x1024, 1024x600, 1366x768, 1440x900, 1920x1080, both themes, no console errors
  - computed text contrast of every visible text node against its section background, 4.5:1 or 3:1 when large
  - section padding 184px at 1440 and 96px at 375
  - JavaScript off: same headings and links, no dead "Copy" buttons, no rail
- [ ] **Step 2:** Run it. Expected: FAIL, old page.
- [ ] **Step 3: Implement.** Port the non-motion rules of `style.css` and the `html:not(.motion)` block into `home.css`, scoped under `[data-home]`, with Task 2's tokens instead of `light-dark()`. Port `art.js` to `drawings.tsx` as `<Drawing id={DrawingId} />`. Decisions:
  - `main` uses `overflow-x: clip`, not `hidden`.
  - `html:has([data-home])` sets `--background` to `var(--page)`, and `[data-home] + footer` has no top margin, so there is no seam before the footer.
  - Images use `next/image`. The portrait has `priority` and `fetchPriority="high"`; everything else is lazy. `sizes` must match the resting size of each picture.
  - "Read the case study" is a `Link` with `transitionTypes={["nav-forward"]}`; it is left out when `slug` is null.
  - Copy buttons render hidden and show themselves on mount. "Copied" is announced in a `role="status"` element. On failure the text itself is shown: "Copy failed: <text>".
  - Keep the page's `metadata`, `<Analytics />`, and `<PageTransition>`.
  - In-page links in the plain page work natively: `scroll-padding-top: 72px` on the home.
  - A scene with no items is not rendered; `buildScenes` gets the same counts.
- [ ] **Step 4:** `node scripts/check-home.mjs plain`, `bun run lint`, `bun run build`. Expected: all pass.
- [ ] **Step 5:** Compare screenshots with the prototype's plain page at 1440 and 375 in both themes. Compare `/about` and `/services` with `main`: only the navbar differs.
- [ ] **Step 6:** Commit `feat(home): rebuild the home page as nine full sections`.

---

### Task 4: Engine, rail, hero, teams, and contact

**Files:**
- Create: `lib/home/engine/{index,tear,faces,scenes}.ts`, `components/home/{home-motion,rail}.tsx`
- Modify: `app/(public)/page.tsx` (inline `BOOT_SCRIPT` as the first child of `main`, `<HomeMotion />`), `components/home/home.css`, `app/globals.css`
- Test: `scripts/check-home.mjs` suites `engine`, `leave`

**Interfaces (produces):**
```ts
function createEngine(root: HTMLElement, specs: SceneSpec[]): { destroy(): void }
// scenes.ts
type View = { W: number; H: number; C: number; small: boolean }   // C = min(W, 1152)
type SceneActor = { measure(view: View): void; draw(e: number, t: number): void; destroy(): void }
const ACTORS: Partial<Record<SceneId, (section: HTMLElement) => SceneActor>>   // a scene without an actor is simply pinned
// tear.ts
type Tearable = { el: HTMLElement; slices: HTMLElement[]; ghosts: HTMLElement[]; destroy(): void }
function sliceImage(el: HTMLElement, bands: number, ghosts: boolean): Tearable
function sliceText(el: HTMLElement, bands: number): Tearable
function tear(target: Tearable, amount: number, seed: number, reach: number, visible?: (band: number) => boolean): void
```

- [ ] **Step 1: Write suite `engine`:**
  - `data-home-ready` appears; layout shift between first paint and ready is 0 (`PerformanceObserver`, type `layout-shift`)
  - at each scene's landing point: `homeStore` scene is right (read it from `aria-current` and the rail), the heading is visible, and `elementFromPoint` on its main button hits that button
  - the rail's Next walks every scene in order and is disabled on the last
  - Pause: two screenshots of the hero 1 second apart are identical, and `.crt-overlay` has `animation-play-state: paused`
  - Plain page keeps the section, survives a reload, and switches back; Pause does not survive a reload
  - rail hidden at 820px and below, its rows present in the menu and working
  - `/#press` opened directly, and `/about` then Contact, land on the finished picture
  - resizing 1440x900 to 1024x600 and rotating 375x740 to 740x375 leave the right mode and section; a height change of 80px alone at 375 wide does not move `scrollY` or restart the scenes
  - switching the theme while paused on the contact scene repaints the canvas (sample a dot's pixel) and keeps `scrollY`
  - **chunk blocked** (abort every script request except the document): within 5 seconds `data-home-motion` is gone and all sections are readable
  - **storage blocked** (`localStorage` getter throws): the plain button works, no page errors
- [ ] **Step 2: Write suite `leave`:** open the home, scroll to the fourth project, open its case study, go back: same `scrollY` within 2px and the same project shown. Then go home → `/about` → home three times: the number of `.slices` elements is the same each time, no `data-home-*` attribute is left on `/about`, and no animation frame callback from the engine runs there (count `requestAnimationFrame` calls whose callback was created on the home).
- [ ] **Step 3:** Run both. Expected: FAIL, no `data-home-ready`.
- [ ] **Step 4: Implement.** Decisions the tests do not fix:
  - Heights are CSS: `height: calc((1 + var(--enter) + var(--play) + var(--next)) * 100vh)`, top margin `calc((1 + var(--enter)) * -100vh)` except on the first scene, `--play-small` at 820px and below, all under `html[data-home-motion]`. Before `data-home-ready`, scenes after the hero are `visibility: hidden`.
  - The inline script runs only on a full page load. On a client-side navigation `HomeMotion` sets `data-home-motion` itself. If the script already gave up after 4 seconds and the engine arrives late, it starts only when `scrollY` is 0; otherwise the page stays plain, so nothing jumps under a reader.
  - `HomeMotion` creates the engine in a layout effect, so heights exist before the browser restores a scroll position. On `scroller.cameBack` it jumps to the last position, kept in `sessionStorage` under `home-y`; otherwise, with a hash, it jumps to that scene's landing point, again after fonts load if the reader has not scrolled.
  - Position: use `scrollY` as is while `scroller.isSmoothing()`; otherwise ease towards it by 0.16 per frame, and snap when more than 1.2 screens away.
  - While the engine runs, `scroller.setAnchors(false)`; the engine handles `#` links, sets focus on the section, and pushes the hash.
  - `focusin` uses `focusWindow`.
  - Slices take `img.currentSrc` after the image has loaded, so nothing is downloaded twice. Until then, and if loading fails, `tear` leaves the plain image alone and does not throw.
  - Port `faces.ts` from "Life between scrolls". Network colours from the spec's theme section: red `192 24 24` and blue `31 84 214` in light, `255 90 90` and `77 134 255` in dark. A `MutationObserver` on the `class` of `<html>` repaints on theme change.
  - `destroy()` removes every listener, observer, frame, added element, and inline style, removes the `data-home-*` attributes, and calls `homeStore.reset()`. React's development double mount must work.
  - `[data-home-calm] .crt-overlay` pauses. On the home the terminal widget is hidden at 820px and below, and sits below the rail above that; check that it does not cover "All projects" or the contact buttons.
  - Hero (phone portrait 42% dark, 26% light), teams, and contact actors: port `draw` as is. Teams spreads any number of scraps around the middle one.
- [ ] **Step 5:** Run suites `engine`, `leave`, `plain`, `navbar`. Expected: all pass.
- [ ] **Step 6:** Commit `feat(home): add the scroll engine with hero, teams, and contact scenes`.

---

### Task 5: Work scene

**Files:** Modify `lib/home/engine/scenes.ts`, `components/home/home.css`, `lib/home/timeline.ts`. Test: `tests/home.test.ts`, `scripts/check-home.mjs` suite `work`.

**Interfaces:** Consumes `sliceImage`, `tear`, `INTRO`, `TURN`. Produces `ringSpot(i: number, n: number, view: View, join: number): { x: number; y: number }` in `timeline.ts` (move the `View` type there and re-export it).

- [ ] **Step 1: Unit tests for `ringSpot`:** for n of 1 to 9 at 1440x900 and 375x740 with `join = 1`, every centre lies inside the screen and no centre lies inside the title's box (middle 40% of the content width by 20% of the height). When small, items split into a top row of `ceil(n / 2)` and a bottom row with the rest.
- [ ] **Step 2: Suite `work`:** at each project's resting point its name, result, and both buttons are visible and clickable, and the other projects' links are not hit; jumping by index works for all six and marks `aria-current`; Tab reaches every project link in order and brings it on screen; **one image aborted**: its text and buttons still work and there are no page errors; in light mode the JepangKu picture has a visible `#c4c4cc` edge at rest and while torn.
- [ ] **Step 3:** Run both. Expected: FAIL.
- [ ] **Step 4:** Implement: port `ring`, `changeChannel`, `place`, `text`, `heading`, for any number of projects. Include `--line` (edge stays one pixel while scaled) and the multiply blend for ghosts in light mode.
- [ ] **Step 5:** Run `bun test tests/home.test.ts` and suites `work`, `engine`. Expected: pass.
- [ ] **Step 6:** Commit `feat(home): tear each project into the next`.

---

### Task 6: Open source and story scenes

**Files:** Create `lib/home/engine/art.ts`. Modify `lib/home/engine/scenes.ts`, `lib/home/timeline.ts`, `components/home/home.css`. Test: `tests/home.test.ts`, `scripts/check-home.mjs` suite `middle`.

**Interfaces:** Produces `shelf(length: number, count: number, small: boolean): { spine: number; body: number }` in `timeline.ts` (spine 48 when small, else 76), and `drawArt(svg: SVGSVGElement, p: number): void` in `lib/home/engine/art.ts`, used again in Task 7. Port from `art.js`.

- [ ] **Step 1: Unit test for `shelf`:** `shelf(1152, 4, false)` is `{ spine: 76, body: 848 }`, `shelf(1152, 3, false)` is `{ spine: 76, body: 924 }`, `shelf(500, 4, true)` is `{ spine: 48, body: 308 }`. **Suite `middle`:** clicking each spine opens that tool and only that one, with its buttons clickable; same at 375x740 with stacked bars and no card text cut off; at the middle of each of the five chapters the year, title, and drawing of that chapter are visible and its drawing is finished (`stroke-dashoffset` 0); scrolling back up gives the same picture as scrolling down at the same position (compare screenshots, paused).
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement the two actors.
- [ ] **Step 4:** Run `bun test tests/home.test.ts` and suites `middle`, `engine`. Expected: pass.
- [ ] **Step 5:** Commit `feat(home): add open source and story scenes`.

---

### Task 7: Press, certificate, and process scenes

**Files:** Modify `lib/home/engine/scenes.ts`, `components/home/home.css`. Test: `scripts/check-home.mjs` suite `end`.

- [ ] **Step 1: Suite `end`:** at the resting point of each press item only that item's button is clickable; press text is white on `#dc2626` in both themes; at the certificate's landing point badge, title, date, and "Verify on Credly" are visible; at each process step that step is lit, its drawing finished, and its text inside the viewport; screenshots at half of each scene's enter show both the old and the new scene (no blank screen) in both themes.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement the three actors.
- [ ] **Step 4:** Run suites `end`, `engine`. Expected: pass.
- [ ] **Step 5:** Commit `feat(home): add press, certificate, and process scenes`.

---

### Task 8: Prove it and hand it over

**Files:** Modify `docs/architecture.md`, `docs/performance.md`, `docs/images/homepage-screenshot.png`.

- [ ] **Step 1: Baseline.** In a separate worktree of `main`, `bun run build && bun run start -p 3100`, then Lighthouse mobile three times on `/`; keep the median of performance, accessibility, LCP, CLS, TBT.
- [ ] **Step 2: New numbers.** The same on this branch. Performance and accessibility must not be lower. If performance is, cut in the spec's order (network on phones, colour ghosts, network everywhere), measuring after each cut. Still lower: stop and bring the numbers to the owner.
- [ ] **Step 3:** Run every suite against the production build at all seven sizes in both themes, plus `bun test`, `bun run lint`, `bun run build`.
- [ ] **Step 4:** Compare with the prototype side by side at 1440x900 and 375x740 in both themes, every scene at its landing point and halfway through each transition. List any difference and fix it, unless the spec asks for it.
- [ ] **Step 5:** Run the antislop Delivery Gate and fix what fails.
- [ ] **Step 6:** Update the two docs (new home structure, measured before and after with the date) and the README screenshot. Commit `docs: describe the new home page and its measurements`.
- [ ] **Step 7:** Push and open the PR once the owner has asked for it: summary, how to test, `Closes #<N>`. Ask the owner to try the Vercel preview on their Android phone. The spec requires that check, and no automated check replaces it. Merge only on the owner's word.

## Calls made here, for the owner to check

- One pull request with one commit per task, so `main` never shows a half-built home.
- `playwright-core` becomes a development-only dependency. Visitors never download it.
- The CV opens as a PDF; the old CV pop-up on the home page is removed.
- The terminal widget is hidden on phones on the home page only.
- "Let's talk" in the navbar becomes "Contact" and leads to the contact scene instead of opening the mail app.
