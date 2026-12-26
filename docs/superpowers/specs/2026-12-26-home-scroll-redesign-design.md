# Home page redesign: a page that plays as you scroll

Status: approved by the owner on 2026-12-26. Issue: https://github.com/habibiahmada/portofolio/issues/27

Working reference: the prototype in `../prototype-beranda/` (next to this repo, not in git), files `index.html`, `style.css`, `script.js`, `art.js`. Open it with `python3 -m http.server 4178` in that folder. **Where this document and the prototype disagree, this document wins.** Where this document gives no number (a timing, an easing, a size), take it from the prototype. The prototype's code is throwaway: port the behaviour, not the files.

## Intent

The home page works but feels boring to its owner: "sangat boring, hanya card card doang". Every section is a card grid, and smooth scroll does not change that. The new home should leave an "amaze" impression on everyone who opens it, recruiters first, and still tell them within seconds who this is, what he has built, and how to reach him.

Two references from the owner: https://aossie.org/en (projects that change while the screen stays pinned, a tidy content width, a ruled navbar) and https://naufalfathir.my.id/ (a friend's portfolio with a strong first impression). Both are inspiration. The look stays the site's own: the glitch portrait, torn slices, white, near-black, and one red.

## Goals

- Scrolling drives the page. Each section is one pinned screen that takes over from the previous one, with its own kind of movement.
- One idea per screen, short text, generous space.
- Everything on the home page is a true fact already published on the site.
- The page is complete without motion: same content, same links, normal scrolling.
- Works by keyboard, on phones, and on small laptops.

## Non-goals

- Redesigning `/projects`, `/about`, `/services`, `/blog`, or the project detail pages. Two shared parts are touched, see "Shared parts".
- New data, new tables, or new content in Supabase.
- The Go terminal.

## Anti-goals

- Crowded text. The owner has rejected this three times, in the hero, the press section, and the prototype as a whole.
- Oversized, full-width text blocks. Content stays inside 1152px; only backgrounds run edge to edge. The one deliberate exception is "Let's talk".
- The portrait anywhere except the hero. The MIRU screenshot as an illustration of the work process.
- Underlined text used as a control.
- Item names parked at the bottom left of a section.
- Hard square boxes around controls, pictures, and panels.
- Invented numbers, claims, or testimonials. No em dashes.
- A scroll effect that hides content, traps the wheel, or changes the browser's scroll distance per wheel step.

## Constraints

- Next.js 16.3, React 19, Tailwind 4, Lenis, Supabase, `bun`. No new runtime dependency.
- `<main className="w-full overflow-x-hidden">` in `app/(public)/page.tsx` breaks `position: sticky`. It must become `overflow-x: clip`. Check that no other ancestor between a scene and the viewport creates a scroll container or a transform.
- Lenis (`components/smooth-scroll.tsx`) already smooths the wheel and handles `#anchor` links with an 80px offset.
- `Companies`, `Process`, and `CTA` are also used by `/about` or `/services`.
- The terminal widget sits at the bottom right on every public page.

## Approaches considered

| | Approach | Trade-off |
|---|---|---|
| **A (picked)** | Every section is a pinned scene, project images tear into the next project, glitch as the language of all transitions | Strongest impression and closest to the references. The most work, and needs a real plain version for reduced motion and small screens. |
| B | Same scroll idea, quieter: projects slide past like a film strip | Safer, less memorable. |
| C | Keep the current sections, animate their entrance | Cheapest. Does not fix the "only cards" complaint. |

The owner saw clickable prototypes and picked A ("versi 1 lebih op sih"), then asked for the same treatment in every section, not just projects.

## Design read

Portfolio home for recruiters, clients, and developers, in the owner's glitch language. Dial: ENERGY 3 / RHYTHM 3 / MOTION 3. Identity motif: horizontal slices that slip, tear, and close.

**Colour.** Whites and greys are neutral: no cream, no warm tint anywhere. Blue appears only inside the glitch and the node network. "Page" is the ground of most scenes; "sheet" is the surface that slides over it, always one step away from the page.

| Role | Dark | Light |
|---|---|---|
| Page | `#050506` | `#ffffff` |
| Sheet | `#f7f7f8` | `#ededf0` |
| Navbar and side buttons | `#0e0e12` | `#ffffff` |
| Text | `#fafafa` | `#111114` |
| Secondary text | `#b9b9c2` | `#4a4a52` |
| Red as text or accent | `#ff5a5a` | `#c01818` |
| Red as a surface | `#dc2626`, white text | the same |
| On a sheet | text `#111111`, red `#c01818` | the same |

**Type.** Space Grotesk for headings, Geist for text, both already loaded by the site.

**Shape.** Rounded, in three steps: 20px for pictures and panels, 12px for buttons, full circles for icon buttons. The torn paper scraps keep their torn edges and the navbar keeps its straight lines. A picture keeps its round corners while it tears.

**Section backgrounds in order:** page (hero, teams, work), sheet (open source), page (story), red (press), page (certificate), sheet (process), page (contact). The order is the same in both themes.

## Page frame

**Navbar.** A ruled bar 64px high, with a visible bottom line and vertical lines between its cells: logo, Work, About, Services, Blog, theme (sun or moon icon), Contact. Contact is a filled, rounded button inside its cell. The bottom line fills with red as the page is read (CSS scroll-driven animation; browsers without it simply show the line). "Work" is marked while the projects scene is on screen. At 820px and below, the links move into a "Menu" cell with a text label.

**Icon rail.** Three separate round 44px icon buttons floating near the right edge, vertically centred. Each has a name that slides out on hover and focus, and is a real text label for screen readers.
1. Next section. Glides to the next scene's finished picture. Disabled on the last one.
2. Pause or play motion. Stops everything that moves without scrolling.
3. Plain page or animation. Keeps the reader in the section they were in. The choice is remembered on the next visit; a pause is not.

At 820px and below the rail is hidden, because it would cover content. Buttons 2 and 3 move to the bottom of the menu with their labels visible.

## Scenes

How it works: each section is a tall block with a one-screen sticky element inside. Its height decides how long it stays. Each scene overlaps the end of the previous one, so it covers a screen that is still pinned and there is never an empty gap. Scroll position maps to two numbers, "enter" (covering the previous scene) and "play" (its own movement). The same position always gives the same picture, so scrolling up plays everything backwards.

1. **Hero.** Portrait on the right, over the node network. Left: "Building software that solves real problems.", one line ("Full-stack developer in Karawang, strongest on the frontend. Open to freelance and full-time."), and two buttons, "See my projects" and "Email me". Nothing else. The portrait assembles on load, slips in bands where the pointer crosses it, and glitches for a moment every five seconds. Scrolling tears it apart.
2. **Teams.** "Teams and schools I have built with". Five torn paper scraps with logos fly in, form one strip, then scatter.
3. **Work.** The six featured projects first float in a ring around the title "Featured projects". The first one flies to its place, then each project's image tears slice by slice into the next. Left: name, result, two or three sentences, role, and buttons "Read the case study" and "Visit the site". Bottom: an index to jump to any project, and "All projects".
4. **Open source.** Sheet-coloured strips close from both sides. Title top left, one line top right. Below it, four tools stand like book spines with their names running down from the top. One is open, showing its image, kind, one sentence, facts, and buttons. Scrolling opens the next; clicking a spine opens that one. On phones the same thing is stacked: four horizontal bars, one open.
5. **Story, "How I got here".** The page colour closes like a shutter. Two reels turn against each other: years go up, drawings come down, the text changes between them. Five chapters, starting in 2023 (table below). The Arabic literature chapter is not included.
6. **Press.** Red columns rise. One piece of news at a time. First the Dicoding photo, large, then settling left beside "Dicoding told my story", one sentence, and a button. It tears away and the Intel certificate takes the right side with "Intel picked Agrify for Indonesia", one sentence, and a button.
7. **Certificate.** A hexagon in the page colour, the shape of the badge, opens through the red. The AWS badge assembles from slices in the centre, then moves up to make room for "AWS Certified AI Practitioner", "Exam AIF-C01, issued 28 November 2026.", and "Verify on Credly".
8. **Process, "How I work, from brief to launch".** The page turns sideways: scrolling walks along a red line past four steps. Each step's drawing draws itself as the step arrives. The step texts are the short ones in the prototype, not the longer ones on the site today.
9. **Contact.** No picture. "Let's talk" as wide as the content column, over the node network, slipping under the pointer like the portrait does. Below: one sentence with the email address, "Copy email address", and "Open my CV". The footer follows.

### Drawings

Nine line drawings in one hand: black outline on the sheet colour, one red element each, inline SVG. Each shows what its text says.

| Where | Drawing |
|---|---|
| Story 2023, "I learned to build software." | A laptop: code on the left, the page it becomes on the right. The red line of code writes the red button |
| Story 2025, January to May, "I trained and interned at the same time." | Two parallel tracks, Coding Camp and Internship, meet at a "Top 15" flag |
| Story 2025, June to August, "I stood in front of the class." | A class facing a board with a cloud |
| Story 2026, "I shipped for real clients." | 28 small windows, three in red for the three named projects |
| Story Now, "I am looking for a full-time team." | A table from above, one free chair in red |
| Process 1, scope | A brief with wishes crossed out and one circled |
| Process 2, thin slice | A layer cake labelled UI, API, and Data, with one thin red slice pulled out that contains every layer |
| Process 3, harden | Bad input bounces off a wall, good input goes through |
| Process 4, measure | A stopwatch, then a phone screen whose finish is filled in red |

## Motion and access rules

- **Plain page.** Shown when the visitor asks for reduced motion, picks it with the rail button, or has a screen too short or narrow for a pinned scene (height under 560px on desktop or 600px at 820px wide and below, width under 360px). It is the server-rendered page itself, so it is also what visitors without JavaScript and search engines get. Drawings are shown finished.
- **The plain page gets its own spacing.** Without pinned screens, only space separates one thought from the next: about 184px above and below each section and 104 to 128px between items on a desktop, about 96px and 72 to 80px on a phone. Section titles share one size. It must read as a designed page, not as a fallback.
- **Keyboard.** Tab reaches every link and button in reading order, and focusing something brings its moment on screen. No invisible scene may catch clicks meant for a visible one.
- **In-page links** land on a scene's finished picture, never halfway through a transition.
- **Targets** are at least 44px. Text contrast is at least 4.5:1, or 3:1 for large text.
- **Phones.** A resize caused only by the address bar hiding must not restart the page.
- **Life between scrolls** (node network, glitch) runs only while the hero or contact is visible and the tab is active.

## How it maps to this repo

These are the author's calls, chosen to fit what is already here.

- **Server first.** Sections stay server-rendered with all their content and are styled as the plain page. One client component adds the scroll engine on top. This keeps the content visible before JavaScript and makes the plain page free.
- **Engine.** Plain JavaScript that writes `transform`, `opacity`, and `clip-path` straight to elements inside one `requestAnimationFrame`, without React state per frame. The open source panels also change width or height; that is four small elements. Framer Motion is not needed here.
- **Lenis stays.** On the home page the engine reads the already smoothed scroll and adds no smoothing of its own. Where Lenis does not smooth (touch), it uses the prototype's light easing. The engine handles `#` links on the home page, so Lenis's `anchors` option must not also act on them.
- **Leaving the page** through a client-side navigation removes every listener, observer, and frame loop. Coming back or using the browser's back button restores the scroll position and draws the right moment.
- **Data.** Projects keep coming from `getFeaturedProjects(FEATURED_PROJECT_IDS)` and companies from `getCompanies()`. Open source keeps `lib/data/open-source.ts`. The prototype's short result, role, and story per project, and the five chapters, become typed data in `lib/data/`. Projects are matched by slug. If a featured project has no short text yet, show its existing title and description instead of failing.
- **Six is not fixed.** Work and open source must handle a different number of items. If companies or projects come back empty, that scene is left out.
- **Images** go through `next/image`. The portrait is the priority image; everything below the first screen loads lazily but before its scene arrives. The torn slices must reuse the file the visible image already loaded, not download the original again.

### Shared parts

- **Navbar:** the ruled bar replaces the current one on every public page, so the site does not change its frame between pages. It follows light and dark mode. The progress line and the rail exist on the home page only.
- **`Companies`, `Process`, `CTA`:** `/about` and `/services` keep the current versions. The home page gets its own.
- **Destinations.** On the home page, Work and Contact go to their scenes, and the menu also lists the other scenes and the CV. On other pages, Work goes to `/projects` and Contact to `/#contact`, and the menu lists pages only. The home page must open on the right scene when it is reached with a `#` address.
- **Theme toggle:** its own cell before Contact on every page, home included. At 520px and below it is a row in the menu instead. It says what it will do ("Switch to light mode") and opens the other theme as a circle from the button, as the current toggle does.
- **Footer:** the shared footer stays as it is, with all its links. On the home page it follows the theme and comes after the contact scene without a gap.
- **Team names:** the prototype's full names live in a small map in code, next to the other home data. A company that is not in the map shows the name from Supabase.
- **Terminal widget:** stays, and must not overlap the rail or a scene's buttons. On the home page it may be hidden on phones if it covers buttons.
- **CRT overlay** in the public layout: must pause together with the rail's pause button.

### Theme

The home page keeps both themes, like every other page. Both are in the prototype. The system decides until the visitor chooses, through the site's existing `next-themes` setup. Four things need more than swapped colours in light mode:

- **White project previews** need a one-pixel `#c4c4cc` edge, also on each torn band, or they vanish into the page. The line stays one pixel wide while a picture is scaled down.
- **Colour ghosts** on tearing project images multiply instead of screen, because light added to white shows nothing. On the red press scene they stay as they are.
- **The portrait** keeps its colours; the file is transparent. Behind the text on phones it drops from 42% to 26% opacity so the text stays readable.
- **The node network** is drawn on a canvas, so it takes its two colours from the theme in code and repaints when the theme changes, also while motion is paused.

## Done when

- Every scene, every transition, and the plain page work in both themes, and switching the theme halfway down keeps the reader where they were. Text meets 4.5:1 (large text 3:1) in each.
- Every scene matches the prototype, except where this document differs, at 360x640, 375x740, 768x1024, 1024x600, 1366x768, 1440x900, and 1920x1080, with no horizontal scrolling and no console errors.
- A full Tab run reaches every control, each one visible when focused.
- Reduced motion, the plain page button, and JavaScript turned off all give a complete, readable page.
- Scroll up and down, resize, rotate, navigate away and back: no stuck scene, no leaked loop.
- Checked on one real mid-range Android phone. The prototype has only been tested at phone sizes on a computer.
- Lighthouse mobile is measured fresh, before and after, on a production build. The old results in `docs/lighthouse/` and `docs/performance.md` disagree with each other and are not a baseline. The new home does not score lower in performance or accessibility than the current one. The prototype has not been measured. If performance falls short, cut effects in this order and measure again: node network on phones, colour ghosts on tearing images, node network everywhere. If it still falls short, bring the numbers to the owner.
- `/about` and `/services` look the same as before apart from the navbar.

## Decided by the owner

Direction A for all sections; max content width; no portrait in contact; new process drawings; press and open source redesigned; the certificate gets its own scene; story kept, but with new pictures and without the MTSS chapter; short hero; controls as round icon buttons on the side; rounded shapes; ruled navbar; a roomier plain page; no E-Vote drawing in the 2023 chapter; light mode stays on the home page; neutral whites, no cream.

## Left to the builder

- File and component names, how the engine is split into modules, and what is unit-tested.
- Whether styles live in Tailwind classes, a CSS module, or both.
- Exact timings, as long as the feel matches the prototype.
- Whether the work ships as one pull request or several, as long as `main` never shows a half-converted home page.
