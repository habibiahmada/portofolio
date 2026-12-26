/**
 * Browser checks for the navbar and the scroll-driven home page.
 *
 *   node scripts/check-home.mjs navbar plain engine ...
 *
 * BASE_URL       page to test, default http://localhost:3000
 * CHROMIUM_PATH  browser to use, default Playwright's own install
 */
import { chromium } from "playwright-core";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const SCHEMES = ["dark", "light"];
const DESKTOP = [1440, 900];
const PHONE = [375, 740];

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
let passed = 0, failures = 0;
const opened = []; // to say where a page was when a suite broke off
function check(label, ok, detail) {
  if (ok) passed++;
  else {
    failures++;
    console.log(`FAIL ${label}${detail === undefined ? "" : `  ${JSON.stringify(detail)}`}`);
  }
}

/** Runs fn over a list, at most four at once: more pages than that starve each other. */
async function each(list, fn) {
  const queue = [...list];
  await Promise.all(Array.from({ length: 4 }, async () => {
    while (queue.length) await fn(queue.shift());
  }));
}
async function open(path, { size = DESKTOP, scheme = "dark", reduce = false, js = true, touch = false, before } = {}) {
  const context = await browser.newContext({
    viewport: { width: size[0], height: size[1] },
    colorScheme: scheme,
    reducedMotion: reduce ? "reduce" : "no-preference",
    javaScriptEnabled: js,
    hasTouch: touch,
  });
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  page.errors = [];
  page.on("pageerror", (e) => page.errors.push(e.message));
  page.on("console", (m) => {
    // Vercel serves the analytics script; a local server does not have it.
    if (m.type() === "error" && !(m.location().url + m.text()).includes("/_vercel/")) page.errors.push(m.text());
  });
  await before?.(page);
  await page.goto(BASE + path, { waitUntil: "load", timeout: 30000 });
  page.done = () => context.close();
  opened.push(page);
  return page;
}
const tag = (size, scheme) => `${size.join("x")} ${scheme}`;
const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const settle = (page, ms = 350) => page.waitForTimeout(ms);
/** Controls smaller than 44x44 inside a container, visible ones only. */
const tooSmall = (page, selector) => page.evaluate((s) => [...document.querySelectorAll(s)].flatMap((el) => {
  const r = el.getBoundingClientRect();
  return r.width && getComputedStyle(el).visibility === "visible" && (r.width < 43.5 || r.height < 43.5)
    ? [`${el.textContent.trim()} ${Math.round(r.width)}x${Math.round(r.height)}`] : [];
}), selector);

const SCENES = ["hero", "teams", "work", "open-source", "story", "press", "certified", "process", "contact"];
const HEADINGS = [
  "Building software that solves real problems.", "Where I have learned and worked", "Featured projects",
  "Built in public, free to fork", "How I got here", "Dicoding told my story", "Intel picked Agrify for Indonesia",
  "AWS Certified AI Practitioner", "How I work, from brief to launch", "Got something to build?",
];
const LINKS = [
  "#work", "mailto:contact@habibiahmada.dev", "#contact", "/projects", "/about", "/data/cv/cv-habibi.pdf",
  ...["miru", "hk-gold-vip", "e-vote", "jepangku", "culture-connect", "agrify"].map((slug) => `/projects/${slug}`),
  "https://mirubanksampah.id", "https://hkgoldvip.com", "https://vote.smkn1karawang.sch.id/", "https://jepangku.com",
  "https://culture-connect-iota.vercel.app/",
  ...["wrapyourgit", "autumnnote-plus", "portofolio-terminal", "emoji-picker"].map((id) => `https://github.com/habibiahmada/${id}`),
  "https://wrapyourgit.habibiahmada.dev", "https://autumnnote.habibiahmada.dev", "https://www.npmjs.com/package/habibiahmada",
  "https://www.dicoding.com/blog/lulus-coding-camp-bentuk-keyakinan-habibi-untuk-melangkah-di-dunia-teknologi/",
  "https://www.intel.com/content/www/us/en/corporate/artificial-intelligence/winner2025.html",
  "https://www.credly.com/badges/59028078-e38e-46c2-972c-cc07b3488267",
];
const SIZES = [[360, 640], PHONE, [768, 1024], [1024, 600], [1366, 768], DESKTOP, [1920, 1080]];

/** Presses Tab through the whole page. Returns every stop that is hidden, covered, or too small. */
async function tabRun(page, wait) {
  const bad = [];
  let stops = 0;
  for (; stops < 120; stops++) {
    await page.keyboard.press("Tab");
    await settle(page, wait);
    const look = () => page.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body || el.localName === "nextjs-portal") return null;
      el.dataset.tabbed = "";
      const r = el.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2;
      const hit = document.elementFromPoint(x, y);
      const seen = hit && (el.contains(hit) || hit.localName === "nextjs-portal");
      let opacity = 1;
      for (let n = el; n; n = n.parentElement) opacity *= +getComputedStyle(n).opacity;
      return {
        name: (el.getAttribute("aria-label") || el.textContent).trim().slice(0, 40),
        fine: Boolean(seen) && opacity > 0.55 && r.width >= 43.5 && r.height >= 43.5,
        size: `${Math.round(r.width)}x${Math.round(r.height)}`, opacity, y: Math.round(y), hit: hit?.className?.toString?.().slice(0, 40),
      };
    });
    let stop = await look();
    if (!stop) break;
    if (!stop.fine) { // a busy machine may need longer to scroll or to hide what had focus before
      await settle(page, 400);
      stop = await look();
    }
    if (!stop.fine) bad.push(stop);
  }
  const missed = await page.evaluate(() => [...document.querySelectorAll("[data-home] :is(a[href], button:enabled)")]
    .filter((el) => el.offsetParent && !("tabbed" in el.dataset)).map((el) => el.textContent.trim().slice(0, 40)));
  return { stops, bad, missed };
}

/** Text whose contrast with the nearest painted background is too low. Text over pictures is checked by eye. */
const lowContrast = (page) => page.evaluate(() => {
  const ctx = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true });
  const rgba = (colour) => {
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = colour;
    ctx.fillRect(0, 0, 1, 1);
    return [...ctx.getImageData(0, 0, 1, 1).data];
  };
  const light = ([r, g, b]) => [r, g, b].map((v) => (v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
    .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
  const bad = [], walk = document.createTreeWalker(document.querySelector("[data-home]"), NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const el = walk.currentNode.parentElement, css = getComputedStyle(el);
    if (!walk.currentNode.data.trim() || !el.offsetParent || el.closest("script, svg, .sr-only") || css.visibility !== "visible") continue;
    let back = el;
    while (back && rgba(getComputedStyle(back).backgroundColor)[3] < 255) back = back.parentElement;
    const [a, b] = [light(rgba(css.color)), light(rgba(getComputedStyle(back ?? document.body).backgroundColor))].sort((x, y) => y - x);
    const ratio = (a + 0.05) / (b + 0.05), size = parseFloat(css.fontSize), large = size >= 24 || (size >= 18.66 && +css.fontWeight >= 700);
    if (ratio < (large ? 3 : 4.5)) bad.push(`${ratio.toFixed(2)} ${walk.currentNode.data.trim().slice(0, 30)}`);
  }
  return bad;
});
const contents = (page) => page.evaluate(() => {
  const home = document.querySelector("[data-home]"), count = (s) => home?.querySelectorAll(s).length;
  return home && {
    scenes: [...home.querySelectorAll("section")].map((el) => el.id),
    headings: [...home.querySelectorAll("h1, h2")].map((el) => el.textContent.trim()),
    links: [...home.querySelectorAll("a")].map((el) => el.getAttribute("href")),
    counts: [count("h1"), count(".project"), count(".tool"), count(".chapter"), count(".step"), count("svg.art")],
  };
});

/** Opens the home with motion and waits for the engine. */
async function openHome(options, path = "/") {
  const page = await open(path, options);
  await page.waitForFunction(() => document.documentElement.hasAttribute("data-home-ready"));
  return page;
}
/** Goes to moment t of a scene. Reads the scene's length from the same CSS variables the page uses. */
async function goTo(page, id, t, phase = "play") {
  await page.evaluate(([id, t, phase]) => {
    const el = document.getElementById(id), css = getComputedStyle(el), v = (name) => +css.getPropertyValue(name);
    const play = innerWidth <= 820 ? v("--play-small") : v("--play");
    const screen = el.offsetHeight / (1 + v("--enter") + play + v("--next")), top = el.getBoundingClientRect().top + scrollY;
    scrollTo({ top: top + (phase === "enter" ? v("--enter") * t : v("--enter") + play * t) * screen, behavior: "instant" });
  }, [id, t, phase]);
  await page.evaluate(() => { window.lastPicture = null; window.sameFor = 0; });
  await page.waitForFunction(() => { // the picture eases after the scroll position
    const now = [...document.querySelectorAll("[data-home] [style]")].map((el) => el.style.transform + el.style.opacity).join();
    window.sameFor = window.lastPicture === now ? window.sameFor + 1 : 0;
    window.lastPicture = now;
    return window.sameFor >= 6;
  }, null, { polling: "raf", timeout: 1800 }).catch(() => {}); // hero and contact never stand still
}
/** A visitor's view of a control: is it on screen, opaque, and the thing a click would hit? */
const reachable = (locator) => locator.evaluate((el) => {
  const r = el.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2;
  let opacity = 1;
  for (let n = el; n; n = n.parentElement) opacity *= +getComputedStyle(n).opacity;
  return r.width > 0 && r.x >= -1 && r.right <= innerWidth + 1 && r.y >= 0 && r.bottom <= innerHeight + 1
    && opacity > 0.9 && el.contains(document.elementFromPoint(x, y));
});
const where = (page) => page.evaluate(() => ({
  y: Math.round(scrollY),
  scene: [...document.querySelectorAll("[data-home] .pin.here")].at(-1)?.parentElement.id,
  motion: document.documentElement.hasAttribute("data-home-motion"),
}));
/** Share of pixels that differ between two screenshots, 0 to 1. */
const difference = async (page, a, b) => page.evaluate(async ([a, b]) => {
  const pixels = async (data) => {
    const img = await createImageBitmap(await (await fetch(`data:image/png;base64,${data}`)).blob());
    const ctx = Object.assign(document.createElement("canvas"), { width: img.width, height: img.height }).getContext("2d");
    ctx.drawImage(img, 0, 0);
    return ctx.getImageData(0, 0, img.width, img.height).data;
  };
  const [p, q] = await Promise.all([pixels(a), pixels(b)]);
  let count = 0;
  for (let i = 0; i < p.length; i += 4) if (Math.abs(p[i] - q[i]) + Math.abs(p[i + 1] - q[i + 1]) + Math.abs(p[i + 2] - q[i + 2]) > 30) count++;
  return count / (p.length / 4);
}, [a.toString("base64"), b.toString("base64")]);

const LANDINGS = { hero: 0, teams: 0.3, work: (2.3 * 0.58) / 8.3, "open-source": 0.04, story: 0.07, press: 0.45, certified: 0.95, process: 0.1, contact: 1 };
const MAIN_BUTTON = {
  hero: ".actions .btn", work: ".jump button", "open-source": ".tool:first-child .btn", press: ".beat .btn",
  certified: ".btn", contact: ".reach a",
};

const suites = {
  async navbar() {
    await each([DESKTOP, [768, 1024], PHONE].flatMap((size) => SCHEMES.map((scheme) => [size, scheme])), async ([size, scheme]) => {
      const page = await open("/about", { size, scheme });
      const at = `navbar ${tag(size, scheme)}`;
      await page.waitForFunction(() => getComputedStyle(document.querySelector(".theme-cell")).visibility === "visible");
      const bar = await page.evaluate(() => {
        const header = document.querySelector('header[role="banner"]'), css = getComputedStyle(header);
        return { height: header.getBoundingClientRect().height, line: css.borderBottomWidth, colour: css.borderBottomColor };
      });
      check(`${at} is 64px high plus its line`, Math.abs(bar.height - 65) < 1.1, bar);
      check(`${at} has a visible bottom line`, bar.line === "1px" && !/, 0\)$/.test(bar.colour), bar);

      const cells = await page.evaluate(() => [...document.querySelectorAll('header[role="banner"] nav > :is(a, button)')]
        .filter((el) => el.offsetWidth).map((el) => [el.textContent.trim() || el.getAttribute("aria-label"), el.getAttribute("href")]));
      const themeName = scheme === "dark" ? "Switch to light mode" : "Switch to dark mode";
      const wide = size[0] > 820;
      check(`${at} cells`, JSON.stringify(cells) === JSON.stringify([
        ...(wide ? [["Work", "/projects"], ["About", "/about"], ["Services", "/services"], ["Blog", "/blog"]] : []),
        [themeName, null],
        ["Contact", "/#contact"],
        ...(wide ? [] : [["Menu", null]]),
      ]), cells);
      if (wide) {
        check(`${at} marks the current page`, await page.locator('header nav > a[aria-current="page"]').textContent() === "About");
      } else {
        const words = await page.evaluate(() => [...document.querySelectorAll('header[role="banner"] nav > :is(a, button)')]
          .filter((el) => el.offsetWidth && [...el.querySelectorAll("span")].some((n) => n.textContent.trim() && n.offsetWidth > 2)).map((el) => el.textContent));
        check(`${at} uses icons, not words`, !words.length, words);
        await page.getByRole("button", { name: "Menu", exact: true }).click();
        await settle(page, 600);
        const sheet = await page.evaluate(() => {
          const el = document.querySelector("#site-menu"), r = el.getBoundingClientRect();
          return { left: r.left, right: innerWidth - r.right, bottom: innerHeight - r.bottom, radius: getComputedStyle(el).borderRadius, scrolls: el.scrollHeight > el.clientHeight };
        });
        check(`${at} menu fills the screen with square corners`, [sheet.left, sheet.right, sheet.bottom].every((n) => Math.abs(n) < 1) && sheet.radius === "0px" && !sheet.scrolls, sheet);
        const links = await page.locator("#site-menu a:visible").evaluateAll((all) => all.map((a) => a.getAttribute("href")));
        check(`${at} menu lists pages`, links.join() === "/,/projects,/about,/services,/blog", links);
        check(`${at} menu targets`, !(await tooSmall(page, "#site-menu :is(a, button)")).length, await tooSmall(page, "#site-menu :is(a, button)"));
        await page.keyboard.press("Escape");
        check(`${at} Escape closes the menu`, !(await page.locator("#site-menu").isVisible()));
      }
      check(`${at} targets`, !(await tooSmall(page, 'header[role="banner"] :is(a, button)')).length, await tooSmall(page, 'header[role="banner"] :is(a, button)'));

      await page.evaluate(() => window.scrollTo({ top: 500, behavior: "instant" }));
      await settle(page);
      await page.getByRole("button", { name: themeName }).click();
      await settle(page, 900);
      const after = await page.evaluate(() => [document.documentElement.classList.contains("dark"), scrollY]);
      check(`${at} theme switches in place`, after[0] === (scheme === "light") && Math.abs(after[1] - 500) < 2, after);
      check(`${at} no overflow`, (await overflow(page)) <= 0, await overflow(page));
      check(`${at} no errors`, !page.errors.length, page.errors);
      await page.done();
    });
  },

  async plain() {
    await each([
      ...SIZES.flatMap((size) => SCHEMES.map((scheme) => ({ size, scheme, reduce: true }))),
      { size: DESKTOP, scheme: "light", js: false }, { size: PHONE, scheme: "dark", js: false },
    ], async (options) => {
      const { size, scheme, js = true } = options;
      const page = await open("/", options), at = `plain ${tag(size, scheme)}${js ? "" : " without JavaScript"}`;
      const all = await contents(page);
      check(`${at} scenes in order`, all?.scenes.join() === SCENES.join(), all?.scenes);
      if (!all) return page.done();
      check(`${at} headings`, all.headings.join("|") === HEADINGS.join("|"), all.headings);
      check(`${at} counts`, all.counts.join() === "1,6,4,5,4,9", all.counts);
      const missing = LINKS.filter((href) => !all.links.includes(href));
      check(`${at} links`, !missing.length, missing);
      check(`${at} no overflow`, (await overflow(page)) <= 0, await overflow(page));
      const dull = await lowContrast(page);
      check(`${at} contrast`, !dull.length, dull);
      const space = await page.evaluate(() => getComputedStyle(document.querySelector("#story .pin")).paddingTop);
      if (size === DESKTOP) check(`${at} spacing`, Math.abs(parseFloat(space) - 184) < 4, space);
      if (size === PHONE) check(`${at} spacing`, space === "96px", space);
      // On a phone the portrait sits dimmed behind the text, so it must not cost a desktop-sized download.
      const portrait = await page.evaluate(() => +new URL(document.querySelector(".portrait img").currentSrc).searchParams.get("w"));
      check(`${at} portrait download`, size[0] <= 820 ? portrait <= (size[1] > 900 ? 640 : 384) : portrait >= 0.5 * size[1], portrait);
      if (js) await page.locator("#contact [data-copy]:visible").waitFor().catch(() => {}); // appears once React runs
      const copyButtons = await page.locator("[data-home] [data-copy]:visible").count();
      check(`${at} copy buttons`, copyButtons === (!js ? 0 : size[0] <= 520 ? 1 : 3), copyButtons);
      check(`${at} rail`, (await page.locator(".rail:visible").count()) === 0);
      if (js) {
        const { stops, bad, missed } = await tabRun(page, 25);
        check(`${at} every Tab stop is visible`, stops > 35 && !bad.length, { stops, bad });
        check(`${at} Tab reaches every control`, !missed.length, missed);
      }
      check(`${at} no errors`, !page.errors.length, page.errors);
      await page.done();
    });
    const page = await open("/", { reduce: true });
    await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
    const copy = page.getByRole("button", { name: "Copy email address" });
    await copy.click();
    check("plain copy puts the address on the clipboard", await page.evaluate(() => navigator.clipboard.readText()) === "contact@habibiahmada.dev");
    check("plain copy says so", (await page.locator("#contact [role=status]").textContent()) === "Copied");
    await page.evaluate(() => { navigator.clipboard.writeText = () => Promise.reject(new Error("denied")); });
    await page.locator("#contact [data-copy]").click();
    await settle(page, 100);
    check("plain copy shows the text when it fails", (await page.locator("#contact [data-copy]").textContent())?.includes("Copy failed: contact@habibiahmada.dev"));
    await page.done();
  },

  async footer() {
    await each([DESKTOP, [768, 1024], PHONE, [360, 640]].flatMap((size) => SCHEMES.map((scheme) => [size, scheme])), async ([size, scheme]) => {
      const page = await open("/about", { size, scheme }), at = `footer ${tag(size, scheme)}`;
      const bands = () => page.evaluate(() => [...document.querySelectorAll(".foot-name .band")].map((el) => Math.round(new DOMMatrix(getComputedStyle(el).transform).e + (parseFloat(getComputedStyle(el).translate) || 0))));
      await page.evaluate(() => { const f = document.querySelector("footer"); scrollTo({ top: f.getBoundingClientRect().top + scrollY - innerHeight * 0.75, behavior: "instant" }); });
      await settle(page);
      const torn = await bands();
      check(`${at} the name arrives in slices`, torn.length > 5 && torn.some((x) => Math.abs(x) > 8), torn);
      await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
      await settle(page, 700);
      const whole = await bands();
      check(`${at} the name closes at the end`, whole.length > 5 && whole.every((x) => x === 0), whole);
      const name = await page.evaluate(() => {
        const text = document.createRange();
        text.selectNodeContents(document.querySelector(".foot-name .band"));
        const all = [...text.getClientRects()], left = Math.min(...all.map((r) => r.left)), right = Math.max(...all.map((r) => r.right));
        return { left, right: document.documentElement.clientWidth - right, share: (right - left) / document.documentElement.clientWidth };
      });
      check(`${at} the name is big and centred`, name.left >= 0 && name.right >= 0 && Math.abs(name.left - name.right) < 12 && name.share > 0.7, name);
      check(`${at} targets`, !(await tooSmall(page, "footer a, .reach :is(a, button)")).length, await tooSmall(page, "footer a, .reach :is(a, button)"));
      const lines = await page.evaluate(() => { const r = document.createRange(); r.selectNodeContents(document.querySelector(".reach .value")); return r.getClientRects().length; });
      check(`${at} the address stays on one line`, lines === 1, lines);
      const small = await page.evaluate(() => [...document.querySelectorAll("footer *")].filter((el) => el.offsetWidth > 2 && [...el.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) && parseFloat(getComputedStyle(el).fontSize) < 15).map((el) => el.textContent.slice(0, 30)));
      check(`${at} no tiny text`, !small.length, small);
      check(`${at} no overflow`, (await overflow(page)) <= 0, await overflow(page));
      if (size === DESKTOP) {
        const box = await page.locator(".foot-name").boundingBox();
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
        await settle(page, 300);
        const under = await bands();
        check(`${at} the name tears under the pointer`, under.some((x) => Math.abs(x) > 8) && under.some((x) => x === 0), under);
      }
      check(`${at} no errors`, !page.errors.length, page.errors);
      await page.done();
    });
    const page = await open("/about", { reduce: true });
    await page.evaluate(() => { const f = document.querySelector("footer"); scrollTo({ top: f.getBoundingClientRect().top + scrollY - innerHeight * 0.75, behavior: "instant" }); });
    const still = await page.evaluate(() => [...document.querySelectorAll(".foot-name .band")].every((el) => !el.getAnimations().length));
    check("footer reduced motion keeps the name whole", still);
    await page.done();
  },

  async engine() {
    await each([DESKTOP, [1024, 600], [768, 1024], PHONE].map((size, i) => [size, SCHEMES[i % 2]]), async ([size, scheme]) => {
      const page = await openHome({
        size, scheme, touch: size[0] <= 820,
        before: (p) => p.addInitScript(() => {
          window.shift = 0;
          new PerformanceObserver((list) => list.getEntries().forEach((e) => { window.shift += e.value; })).observe({ type: "layout-shift", buffered: true });
        }),
      });
      const at = `engine ${tag(size, scheme)}`;
      await settle(page, 600);
      check(`${at} nothing shifts`, (await page.evaluate(() => window.shift)) === 0, await page.evaluate(() => window.shift));
      check(`${at} no overflow`, (await overflow(page)) <= 0, await overflow(page));
      for (const [id, land] of Object.entries(LANDINGS)) {
        await goTo(page, id, land);
        const now = await where(page);
        check(`${at} ${id} is the current scene`, now.scene === id, now);
        const title = page.locator(`#${id} :is(h1, h2)`).first();
        const seen = await title.evaluate((el) => {
          const text = document.createRange(); // the words, not their box
          text.selectNodeContents(el.querySelector("span") ?? el); // the last title also holds its torn copies
          const r = text.getBoundingClientRect();
          let opacity = 1;
          for (let n = el; n; n = n.parentElement) opacity *= +getComputedStyle(n).opacity;
          return { ok: r.top >= 60 && r.bottom <= innerHeight && r.left >= -1 && r.right <= innerWidth + 1 && opacity > 0.9, top: r.top, opacity };
        });
        check(`${at} ${id} shows its title`, seen.ok, seen);
        if (MAIN_BUTTON[id]) check(`${at} ${id} button can be clicked`, await reachable(page.locator(`#${id} ${MAIN_BUTTON[id]}`).first()));
      }
      check(`${at} no errors`, !page.errors.length, page.errors);
      await page.done();
    });

    const jobs = {
      async "rail walks every scene"() {
        const page = await openHome();
        const next = page.locator(".rail").getByRole("button", { name: "Next section" });
        const seen = ["hero"];
        for (let i = 0; i < 8; i++) {
          await next.click();
          await page.waitForFunction((last) => [...document.querySelectorAll("[data-home] .pin.here")].at(-1).parentElement.id !== last, seen.at(-1)).catch(() => {});
          await settle(page, 700);
          seen.push((await where(page)).scene);
        }
        check("engine rail visits the scenes in order", seen.join() === SCENES.join(), seen);
        check("engine rail stops at the last scene", await next.isDisabled());
        check("engine rail targets", !(await tooSmall(page, ".rail button")).length, await tooSmall(page, ".rail button"));
        await page.done();
      },
      async "pause"() {
        const page = await openHome({ reduce: false });
        await settle(page, 1300);
        const shot = () => page.screenshot({ clip: { x: 0, y: 0, width: 1340, height: 900 } });
        const [a, b] = [await shot(), (await settle(page, 1000), await shot())];
        check("engine the hero moves by itself", (await difference(page, a, b)) > 0, await difference(page, a, b));
        await page.locator(".rail").getByRole("button", { name: "Pause motion" }).click();
        await page.mouse.move(700, 500);
        await settle(page, 500);
        const c = await shot();
        await settle(page, 1000);
        const d = await shot();
        check("engine pause stops everything", c.equals(d), await difference(page, c, d));
        const running = await page.evaluate(() => document.getAnimations().filter((x) => x.playState === "running" && !(/^(Scroll|View)Timeline$/.test(x.timeline?.constructor.name))).map((x) => x.animationName));
        check("engine pause stops the site's own effects", !running.length, running);
        await page.reload({ timeout: 20000 });
        await page.waitForFunction(() => document.documentElement.hasAttribute("data-home-ready"));
        check("engine pause does not survive a reload", await page.locator(".rail").getByRole("button", { name: "Pause motion" }).isVisible());
        await page.done();
      },
      async "plain page button"() {
        const page = await openHome();
        await goTo(page, "press", 0.46);
        await page.locator(".rail").getByRole("button", { name: "Show as a plain page" }).click();
        await settle(page);
        const top = () => page.evaluate(() => document.getElementById("press").getBoundingClientRect().top);
        check("engine plain page keeps the section", Math.abs((await top()) - 64) < 3, await top());
        check("engine plain page has no pinned scenes", !(await where(page)).motion);
        check("engine plain page has no slices", (await page.locator(".slices").count()) === 0);
        const left = await page.evaluate(() => [...document.querySelectorAll("[data-home] [style]")].filter((el) => /transform|opacity|clip|visibility/.test(el.getAttribute("style"))).length);
        check("engine plain page has no leftover styles", left === 0, left);
        await page.reload({ timeout: 20000 });
        await settle(page, 800);
        check("engine plain page survives a reload", !(await where(page)).motion && (await page.locator(".slices").count()) === 0);
        await page.evaluate(() => document.getElementById("story").scrollIntoView());
        await settle(page);
        await page.locator(".rail").getByRole("button", { name: "Turn animation on" }).click();
        await settle(page, 600);
        const back = await where(page);
        check("engine animation returns in the same section", back.motion && back.scene === "story", back);
        await page.done();
      },
      async "small screens"() {
        const page = await openHome({ size: PHONE, touch: true });
        check("engine phone has no rail", !(await page.locator(".rail").isVisible()));
        check("engine phone hides the terminal button", !(await page.getByRole("button", { name: /Check in your shell/ }).isVisible()));
        const menu = page.getByRole("button", { name: "Menu", exact: true });
        await menu.click();
        await page.locator("#site-menu").getByRole("button", { name: "Pause motion" }).click();
        check("engine phone menu pauses", await page.evaluate(() => document.documentElement.hasAttribute("data-home-calm")));
        await menu.click();
        await page.locator("#site-menu").getByRole("link", { name: "Process" }).click();
        await settle(page, 600);
        check("engine phone menu goes to a scene", (await where(page)).scene === "process", await where(page));
        const y = (await where(page)).y;
        await page.evaluate(() => { window.mark = document.querySelector(".slices"); });
        await page.setViewportSize({ width: 375, height: 660 });
        await settle(page, 500);
        check("engine phone ignores the address bar", (await where(page)).y === y && await page.evaluate(() => window.mark.isConnected), await where(page));
        await page.setViewportSize({ width: 375, height: 740 });
        await menu.click();
        await page.locator("#site-menu").getByRole("button", { name: "Show as a plain page" }).click();
        await settle(page);
        check("engine phone menu shows the plain page", !(await where(page)).motion);
        await page.done();
      },
      async "address bar of a small phone"() {
        const page = await openHome({ size: [375, 553], touch: true });
        const project = page.locator(".project").nth(3);
        await project.evaluate((el) => scrollTo({ top: el.getBoundingClientRect().top + scrollY - 80, behavior: "instant" }));
        await settle(page);
        const look = async () => ({ ...await where(page), top: await project.evaluate((el) => Math.round(el.getBoundingClientRect().top)) });
        const before = await look();
        await page.setViewportSize({ width: 375, height: 628 });
        await settle(page, 500);
        const after = await look(); // the hero above may grow with the window, so compare what the reader sees
        check("engine small phone keeps the plain page when the address bar hides", !before.motion && !after.motion && Math.abs(after.top - before.top) <= 1, [before, after]);
        await project.getByRole("link", { name: /Read the case study/ }).click();
        await page.waitForURL("**/projects/**");
        await page.waitForFunction(() => !document.querySelector("[data-home]"));
        await settle(page, 900);
        await page.goBack();
        await page.waitForFunction(() => document.documentElement.hasAttribute("data-home-ready"));
        await settle(page, 1200);
        const back = await where(page);
        check("engine small phone comes Back to the same place", !back.motion && Math.abs(back.y - after.y) <= 2, [after, back]);
        await page.setViewportSize({ width: 390, height: 664 });
        await settle(page, 500);
        check("engine another width decides again", (await where(page)).motion, await where(page));
        await page.done();
      },
      async "returning to the tab"() {
        const page = await openHome();
        await goTo(page, "work", (2.3 + 3 + 0.3) / 8.3);
        await page.locator(".project").nth(3).locator("a").first().focus();
        await settle(page);
        await goTo(page, "process", 0.5);
        const { y } = await where(page);
        // Playwright keeps every page focused, so send what a browser sends when the window is left and comes back.
        await page.evaluate(() => {
          window.dispatchEvent(new FocusEvent("blur"));
          document.activeElement.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
        });
        await settle(page);
        check("engine returning to the tab keeps the place", (await where(page)).y === y, [y, await where(page)]);
        await page.keyboard.press("Tab");
        await settle(page);
        check("engine Tab still follows the focus afterwards", (await where(page)).scene === "work", await where(page));
        await page.done();
      },
      async "printing"() {
        const page = await openHome();
        await goTo(page, "press", 0.46);
        const before = await where(page);
        await page.evaluate(() => window.addEventListener("beforeprint", () => {
          window.printed = document.documentElement.hasAttribute("data-home-motion") ? "pinned scenes" : "plain page";
        }));
        await page.pdf({ format: "A4" });
        await settle(page, 500);
        check("engine prints the plain page", await page.evaluate(() => window.printed) === "plain page", await page.evaluate(() => window.printed));
        const after = await where(page);
        check("engine printing changes nothing on screen", after.motion && Math.abs(after.y - before.y) <= 2, [before, after]);
        await page.done();
      },
      async "Tab through everything"() {
        for (const size of [DESKTOP, PHONE]) {
          const page = await openHome({ size });
          const { stops, bad, missed } = await tabRun(page, 60);
          check(`engine ${size.join("x")} every Tab stop is visible`, stops > 35 && !bad.length, { stops, bad });
          check(`engine ${size.join("x")} Tab reaches every control`, !missed.length, missed);
          await page.done();
        }
      },
      async "resizing"() {
        const page = await openHome();
        await goTo(page, "story", 0.5);
        await page.setViewportSize({ width: 1024, height: 600 });
        await settle(page, 700);
        const after = await where(page);
        check("engine resize keeps the scene", after.motion && after.scene === "story", after);
        await page.setViewportSize({ width: 1024, height: 500 });
        await settle(page, 700);
        const top = await page.evaluate(() => document.getElementById("story").getBoundingClientRect().top);
        check("engine a short window gets the plain page", !(await where(page)).motion && Math.abs(top - 64) < 3, top);
        check("engine a short window has no rail", !(await page.locator(".rail").isVisible()));
        await page.done();
        const phone = await openHome({ size: PHONE });
        await goTo(phone, "press", 0.5);
        await phone.setViewportSize({ width: 740, height: 375 });
        await settle(phone, 700);
        const turned = await phone.evaluate(() => document.getElementById("press").getBoundingClientRect().top);
        check("engine turning the phone keeps the section", !(await where(phone)).motion && Math.abs(turned - 64) < 3, turned);
        await phone.done();
      },
      async "deep links"() {
        const direct = await openHome({}, "/#press");
        await settle(direct, 1200);
        const now = await where(direct);
        check("engine /#press opens the finished picture", now.scene === "press" && await reachable(direct.locator("#press .btn").first()), now);
        await direct.done();
        const page = await open("/about");
        await page.locator("header").getByRole("link", { name: "Contact" }).click();
        await page.waitForFunction(() => document.documentElement.hasAttribute("data-home-ready"));
        await settle(page, 1200);
        check("engine Contact on another page opens the last scene", (await where(page)).scene === "contact" && await reachable(page.locator("#contact .reach a").first()), await where(page));
        check("engine no errors after a client-side visit", !page.errors.length, page.errors);
        await page.locator("header").getByRole("link", { name: "Work" }).click();
        await settle(page, 600);
        const work = await page.evaluate(() => [location.hash, document.activeElement.id, document.querySelector('.site-cell[href="#work"]').getAttribute("aria-current")]);
        check("engine Work in the bar goes to the projects", work.join() === "#work,work,true", work);
        await page.done();
      },
      async "theme while paused"() {
        const page = await openHome();
        await goTo(page, "contact", 1);
        await page.locator(".rail").getByRole("button", { name: "Pause motion" }).click();
        await settle(page);
        const colours = () => page.evaluate(() => {
          const c = document.querySelector("#contact .net"), d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
          const seen = {};
          for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 190) { const k = `${d[i] > d[i + 2] ? "red" : "blue"} ${d[i] > 200 || d[i + 2] > 230 ? "bright" : "deep"}`; seen[k] = (seen[k] ?? 0) + 1; }
          return Object.keys(seen).sort().join();
        });
        const y = (await where(page)).y, before = await colours();
        await page.locator("header").getByRole("button", { name: "Switch to light mode" }).click();
        await settle(page, 900);
        const after = await colours();
        check("engine paused network follows the theme", before.includes("bright") && after.includes("deep") && !after.includes("bright"), [before, after]);
        check("engine theme keeps the place", (await where(page)).y === y);
        await page.done();
      },
      async "network follows the pointer only inside the last scene"() {
        const page = await openHome();
        await goTo(page, "contact", 1);
        // Dots drift, lines to the pointer are the only long blue strokes.
        const blue = () => page.evaluate(() => {
          const c = document.querySelector("#contact .net"), d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
          let n = 0;
          for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 12 && d[i + 2] > d[i] + 60) n++;
          return n;
        });
        const at = async (x, y) => { await page.mouse.move(x - 5, y); await page.mouse.move(x, y); await settle(page, 400); return blue(); };
        const inside = await at(720, 600), bar = await at(600, 30);
        await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
        await settle(page, 500);
        const footer = await at(720, 840);
        check("engine network reaches for the pointer inside", inside > bar * 1.5, { inside, bar, footer });
        check("engine network ignores the pointer over the footer", footer < bar * 1.25, { inside, bar, footer });
        await page.done();
      },
      async "blocked scripts"() {
        const page = await open("/", { before: (p) => p.route("**/*", (r) => (r.request().resourceType() === "script" ? r.abort() : r.continue())) });
        check("engine blocked scripts start with motion", (await where(page)).motion);
        await settle(page, 4600);
        const all = await page.evaluate(() => [...document.querySelectorAll("[data-home] section")].every((el) => getComputedStyle(el).visibility === "visible"));
        check("engine blocked scripts end as the plain page", !(await where(page)).motion && all);
        await page.done();
      },
      async "blocked storage"() {
        const page = await openHome({ before: (p) => p.addInitScript(() => {
          for (const name of ["localStorage", "sessionStorage"]) Object.defineProperty(window, name, { get() { throw new DOMException("denied", "SecurityError"); } });
        }) });
        await page.locator(".rail").getByRole("button", { name: "Show as a plain page" }).click();
        await settle(page);
        check("engine blocked storage still allows the plain page", !(await where(page)).motion);
        await page.locator("header").getByRole("link", { name: "About" }).click();
        await page.waitForURL("**/about");
        await page.waitForFunction(() => !document.querySelector("[data-home]"));
        await settle(page, 900);
        await page.getByRole("link", { name: "habibiahmada, home" }).click();
        await page.waitForFunction(() => document.documentElement.hasAttribute("data-home-ready"));
        await settle(page);
        check("engine blocked storage remembers the plain page during the visit", !(await where(page)).motion);
        const mine = page.errors.filter((e) => !/theme|next-themes/i.test(e));
        check("engine blocked storage throws nothing", !mine.length, mine);
        await page.done();
      },
    };
    await each(Object.entries(jobs), async ([name, job]) => {
      try { await job(); } catch (error) { check(`engine ${name} ran to the end`, false, String(error).slice(0, 300)); }
    });
  },

  async leave() {
    const project = (n) => (2.3 + n + 0.3) / 8.3;
    const page = await openHome();
    await goTo(page, "work", project(3));
    const before = await where(page);
    const shown = () => page.evaluate(() => [...document.querySelectorAll(".project")].findIndex((el) => el.classList.contains("on")));
    check("leave the fourth project is open", (await shown()) === 3, await shown());
    await page.locator(".project").nth(3).getByRole("link", { name: /Read the case study/ }).click();
    await page.waitForURL("**/projects/**");
    await page.waitForFunction(() => !document.querySelector("[data-home]")); // the address changes before the page does
    await settle(page, 900);
    await page.goBack();
    await page.waitForFunction(() => document.documentElement.hasAttribute("data-home-ready"));
    await settle(page, 1200);
    const after = await where(page);
    check("leave Back returns to the same place", Math.abs(after.y - before.y) <= 2, [before.y, after.y]);
    check("leave Back shows the same project", (await shown()) === 3, await shown());

    const counts = [];
    for (let i = 0; i < 3; i++) {
      await goTo(page, "press", 0.5); // by then every picture has loaded and been sliced
      await settle(page, 900);
      counts.push(await page.locator(".slices").count());
      await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
      await page.locator("header").getByRole("link", { name: "About" }).click();
      await page.waitForURL("**/about");
      await page.waitForFunction(() => !document.querySelector("[data-home]"));
      await settle(page, 900);
      const left = await page.evaluate(() => document.documentElement.getAttributeNames().filter((n) => n.startsWith("data-home")));
      check(`leave visit ${i + 1} leaves no attributes`, !left.length, left);
      const drawing = await page.evaluate(async () => {
        let calls = 0;
        const real = CanvasRenderingContext2D.prototype.clearRect;
        CanvasRenderingContext2D.prototype.clearRect = function (...a) { if (this.canvas.className === "net") calls++; return real.apply(this, a); };
        await new Promise((r) => setTimeout(r, 400));
        CanvasRenderingContext2D.prototype.clearRect = real;
        return calls;
      });
      check(`leave visit ${i + 1} stops drawing`, drawing === 0, drawing);
      check(`leave visit ${i + 1} shows the rail nowhere`, (await page.locator(".rail").count()) === 0);
      await page.getByRole("link", { name: "habibiahmada, home" }).click();
      await page.waitForFunction(() => document.documentElement.hasAttribute("data-home-ready"));
      await settle(page, 900);
      check(`leave visit ${i + 1} returns to the top`, (await where(page)).y === 0, await where(page));
    }
    check("leave slices do not pile up", new Set(counts).size === 1 && counts[0] > 0, counts);
    check("leave no errors", !page.errors.length, page.errors);
    await page.done();
  },

  async work() {
    const project = (n) => (2.3 + n + 0.3) / 8.3;
    await each([[DESKTOP, "dark"], [[1024, 600], "light"], [PHONE, "light"], [[768, 1024], "dark"], [[360, 640], "dark"], [[360, 600], "light"]], async ([size, scheme]) => {
      const page = await openHome({ size, scheme }), at = `work ${tag(size, scheme)}`;
      for (let i = 0; i < 6; i++) {
        const card = page.locator(".project").nth(i);
        if (i % 2) await goTo(page, "work", project(i));
        else {
          if (!i) await goTo(page, "work", project(2));
          await page.locator(".jump button").nth(i).click();
          await settle(page, 700);
        }
        const text = await card.evaluate((el) => {
          const nav = document.querySelector(".stage-nav").getBoundingClientRect().top;
          return [...el.querySelectorAll(".media, h3, .result, .story-text, .links")].every((n) => { const r = n.getBoundingClientRect(); return r.top >= 64 && r.bottom <= nav + 1; })
            && +getComputedStyle(el.querySelector(".info")).opacity > 0.98;
        });
        check(`${at} project ${i + 1} text fits`, text);
        for (const link of await card.locator(".links a:visible").all()) {
          check(`${at} project ${i + 1} ${(await link.textContent()).slice(0, 14)}`, await reachable(link));
        }
        const current = await page.evaluate(() => [...document.querySelectorAll(".jump button")].findIndex((b) => b.getAttribute("aria-current") === "true"));
        check(`${at} project ${i + 1} is marked`, current === i, current);
      }
      await page.done();
    });
    const jobs = [
      async () => {
        const page = await openHome();
        await goTo(page, "work", project(0));
        await page.locator(".project a").first().focus();
        const seen = [];
        for (let i = 0; i < 11; i++) {
          await settle(page, 260);
          seen.push(await page.evaluate(() => [...document.querySelectorAll(".project")].findIndex((el) => el.contains(document.activeElement))));
          check(`work Tab stop ${i + 1} is on screen`, await page.evaluate(() => {
            const el = document.activeElement, r = el.getBoundingClientRect();
            return el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
          }));
          await page.keyboard.press("Tab");
        }
        check("work Tab follows the projects", seen.join() === "0,0,1,1,2,2,3,3,4,4,5", seen);
        await page.done();
      },
      async () => {
        const page = await openHome({ before: (p) => p.route(/hkgold|hk-gold|hk_gold/i, (r) => (r.request().resourceType() === "image" ? r.abort() : r.continue())) });
        await goTo(page, "work", project(1));
        const card = page.locator(".project").nth(1);
        const broken = await card.locator("img").first().evaluate((el) => el.complete && !el.naturalWidth);
        check("work the test really broke one picture", broken, await card.locator("img").first().evaluate((el) => el.currentSrc));
        check("work a broken picture leaves its text", await card.locator(".info").evaluate((el) => +getComputedStyle(el).opacity > 0.98) && await reachable(card.locator("a").first()));
        for (const t of [0.2, 0.7, 0.9, 1.5]) await goTo(page, "work", (2.3 + 1 + t) / 8.3);
        const mine = page.errors.filter((e) => !/Failed to load resource/.test(e));
        check("work a broken picture throws nothing", !mine.length, mine);
        await page.done();
      },
      async () => {
        const page = await openHome({ scheme: "light" });
        const edge = (t) => goTo(page, "work", t).then(() => page.evaluate(() => {
          const media = document.querySelectorAll(".project")[3].querySelector(".media"), torn = media.classList.contains("torn");
          const css = getComputedStyle(torn ? media.querySelector(".slices i") : media.querySelector("img"));
          return { torn, edge: torn ? css.boxShadow : `${css.outlineStyle} ${css.outlineColor}` };
        }));
        const rest = await edge(project(3)), mid = await edge((2.3 + 3 + 0.8) / 8.3);
        check("work a white picture has an edge at rest", !rest.torn && rest.edge === "solid rgb(196, 196, 204)", rest);
        check("work a white picture has an edge while torn", mid.torn && mid.edge.includes("rgb(196, 196, 204)"), mid);
        await page.done();
      },
    ];
    await each(jobs, async (job) => { try { await job(); } catch (error) { check("work ran to the end", false, String(error).slice(0, 300)); } });
  },

  async middle() {
    await each([[DESKTOP, "light"], [PHONE, "dark"], [[1024, 600], "dark"], [[375, 640], "light"]], async ([size, scheme]) => {
      const page = await openHome({ size, scheme }), at = `middle ${tag(size, scheme)}`;
      await goTo(page, "open-source", 0.04);
      for (const i of [2, 0, 3, 1]) {
        await page.locator(".tab").nth(i).click();
        await settle(page, 1500);
        const open = await page.evaluate(() => [...document.querySelectorAll(".tool")].flatMap((el, i) => (el.classList.contains("active") ? [i] : [])));
        check(`${at} tool ${i + 1} opens alone`, open.join() === String(i), open);
        const tool = page.locator(".tool").nth(i);
        const tabs = await page.evaluate(() => [...document.querySelectorAll(".tool .tab")].map((el) => { const r = el.getBoundingClientRect(); return { x: r.x, y: Math.round(r.y), right: r.right, cut: el.scrollWidth > el.clientWidth + 1, hit: el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)) }; }));
        check(`${at} folder ${i + 1}: the tabs sit side by side in one row without a gap`, tabs.every((t, k) => t.hit && !t.cut && (!k || (t.y === tabs[0].y && Math.abs(t.x - tabs[k - 1].right) <= 1.5))), tabs);
        const shown = await tool.evaluate((el) => {
          const card = el.querySelector(".card"), box = card.getBoundingClientRect(), img = card.querySelector("img").getBoundingClientRect(), others = new Set();
          for (let x = 0.05; x < 1; x += 0.1) for (let y = 0.05; y < 1; y += 0.1) if (!card.contains(document.elementFromPoint(box.x + box.width * x, box.y + box.height * y))) others.add(`${x.toFixed(2)} ${y.toFixed(2)}`);
          const lines = [...document.querySelectorAll(".tool .tab")].filter((t) => { const r = document.createRange(); r.selectNodeContents(t); return new Set([...r.getClientRects()].map((q) => Math.round(q.y))).size > t.textContent.split("-").length; });
          const gap = el.querySelector(".links .btn").getBoundingClientRect().top - el.querySelector(".facts").getBoundingClientRect().bottom;
          return { broken: lines.map((t) => t.textContent), gap, wide: box.width / el.parentElement.clientWidth, picture: img.width / box.width, others: [...others] };
        });
        check(`${at} folder ${i + 1} covers the others completely`, shown.wide > 0.99 && !shown.others.length, shown);
        check(`${at} folder ${i + 1}: no tab name breaks inside a word`, !shown.broken.length, shown.broken);
        check(`${at} folder ${i + 1}: air between text and buttons`, shown.gap >= 8, shown.gap);
        check(`${at} folder ${i + 1} is mostly picture`, shown.picture > (size[0] > 820 ? 0.6 : 0.95), shown.picture);
        for (const button of await tool.locator(".btn:visible").all()) check(`${at} tool ${i + 1} ${(await button.textContent()).slice(0, 12)}`, await reachable(button));
        const cut = await tool.evaluate((el) => {
          const box = el.querySelector(".card").getBoundingClientRect();
          return [...el.querySelectorAll(".card p, .card img")].flatMap((n) => { const r = n.getBoundingClientRect(); return r.bottom > box.bottom + 1 || r.right > box.right + 1 || r.height < 12 ? [`${n.className || n.localName} ${Math.round(r.height)}`] : []; });
        });
        check(`${at} tool ${i + 1} is not cut off`, !cut.length, cut);
      }
      for (let i = 0; i < 5; i++) {
        await goTo(page, "story", (i + (i === 4 ? 0.6 : 0.42)) / 5);
        const chapter = await page.locator(".chapter").nth(i).evaluate((el) => {
          const inside = (n) => { const r = n.getBoundingClientRect(); return r.top >= 64 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth && +getComputedStyle(n.closest(".year, .words, .frame")).opacity > 0.95; };
          const strokes = [...el.querySelectorAll("[pathLength]")];
          return { year: inside(el.querySelector("b")), title: inside(el.querySelector("h3")), text: inside(el.querySelector(".words p")), frame: inside(el.querySelector("svg")), drawn: strokes.length > 5 && strokes.every((s) => parseFloat(getComputedStyle(s).strokeDashoffset) === 0) };
        });
        check(`${at} chapter ${i + 1}`, Object.values(chapter).every(Boolean), chapter);
      }
      check(`${at} last chapter's buttons`, await reachable(page.locator("#story .btn").first()) && await reachable(page.locator("#story .btn").last()));
      check(`${at} no errors`, !page.errors.length, page.errors);
      await page.done();
    });
    const page = await openHome();
    await page.locator(".rail").getByRole("button", { name: "Pause motion" }).click();
    await page.mouse.move(5, 300);
    await goTo(page, "story", 0.55);
    const down = await page.screenshot();
    await goTo(page, "press", 0.5);
    await goTo(page, "story", 0.55);
    const up = await page.screenshot();
    check("middle scrolling back gives the same picture", (await difference(page, down, up)) < 0.0005, await difference(page, down, up));
    await page.done();
  },

  async end() {
    await each([[360, 640], [360, 600], PHONE, [768, 1024], [1024, 600], DESKTOP], async (size) => {
      const page = await openHome({ size, scheme: size[0] % 100 ? "light" : "dark" });
      await goTo(page, "contact", 1);
      const hits = [];
      for (const row of await page.locator("#contact .reach :is(a, button)").all()) hits.push(await reachable(row));
      const top = await page.evaluate(() => document.querySelector("#contact h2").getBoundingClientRect().top);
      check(`end ${size.join("x")} every way to get in touch fits`, hits.length === 4 && hits.every(Boolean) && top >= 64, { hits, top });
      await page.done();
    });
    await each([[DESKTOP, "light"], [PHONE, "dark"], [[1024, 600], "dark"], [[375, 640], "light"]], async ([size, scheme]) => {
      const page = await openHome({ size, scheme }), at = `end ${tag(size, scheme)}`;
      for (const [i, t] of [[0, 0.46], [1, 0.92]]) {
        await goTo(page, "press", t);
        const hits = [];
        for (const button of await page.locator("#press .btn").all()) hits.push(await reachable(button));
        check(`${at} press ${i + 1} button only`, hits[i] && !hits[1 - i], hits);
        const colours = await page.evaluate((i) => [getComputedStyle(document.querySelectorAll("#press .say h2")[i]).color, getComputedStyle(document.querySelector("#press .pin")).backgroundColor], i);
        check(`${at} press ${i + 1} colours`, colours.join() === "rgb(255, 255, 255),rgb(220, 38, 38)", colours);
      }
      await goTo(page, "certified", 0.95);
      const seal = await page.evaluate(() => [".seal", ".say h2", ".say p", ".btn"].filter((s) => {
        const el = document.querySelector(`#certified ${s}`), r = el.getBoundingClientRect();
        return !(r.top >= 64 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth && +getComputedStyle(el.closest(".seal, .say")).opacity > 0.98);
      }));
      check(`${at} certificate is complete`, !seal.length && await reachable(page.locator("#certified .btn")), seal);
      for (let i = 0; i < 4; i++) {
        await goTo(page, "process", i === 3 ? 0.97 : 0.16 + (0.76 * i) / 3);
        const step = await page.locator(".step").nth(i).evaluate((el) => {
          const strokes = [...el.querySelectorAll("[pathLength]")];
          const inside = (n) => { const r = document.createRange(); r.selectNodeContents(n); const b = r.getBoundingClientRect(); return b.left >= 0 && b.right <= innerWidth + 1 && b.top >= 64 && b.bottom <= innerHeight; };
          return { lit: el.classList.contains("lit"), alone: document.querySelectorAll(".step.lit").length === 1, title: inside(el.querySelector("h3")), text: inside(el.querySelector("p")), drawn: strokes.every((s) => parseFloat(getComputedStyle(s).strokeDashoffset) === 0) };
        });
        check(`${at} step ${i + 1}`, Object.values(step).every(Boolean), step);
      }
      // Halfway into a scene the previous one must still be there: no blank screen in between.
      for (const id of SCENES.slice(3)) {
        await goTo(page, id, 0.5, "enter");
        const shot = await page.screenshot({ clip: { x: 0, y: 66, width: size[0], height: size[1] - 66 } });
        const main = await page.evaluate(async (data) => {
          const img = await createImageBitmap(await (await fetch(`data:image/png;base64,${data}`)).blob());
          const ctx = Object.assign(document.createElement("canvas"), { width: 96, height: 60 }).getContext("2d");
          ctx.drawImage(img, 0, 0, 96, 60);
          const d = ctx.getImageData(0, 0, 96, 60).data, seen = {};
          for (let i = 0; i < d.length; i += 4) { const k = [d[i], d[i + 1], d[i + 2]].map((v) => v >> 3).join(); seen[k] = (seen[k] ?? 0) + 1; }
          return Math.max(...Object.values(seen)) / (96 * 60);
        }, shot.toString("base64"));
        check(`${at} halfway into ${id} is not blank`, main < 0.97, main);
      }
      check(`${at} no errors`, !page.errors.length, page.errors);
      await page.done();
    });
  },
};

const wanted = process.argv.slice(2);
for (const name of wanted.length ? wanted : Object.keys(suites)) {
  if (!suites[name]) throw new Error(`Unknown suite "${name}". Known: ${Object.keys(suites).join(", ")}`);
  const before = failures;
  try {
    await suites[name]();
  } catch (error) {
    const places = await Promise.all(opened.filter((p) => !p.isClosed()).map((p) => p.evaluate(() =>
      [location.pathname, Math.round(scrollY), ...document.documentElement.getAttributeNames(), document.visibilityState]).catch(String)));
    check(`${name} ran to the end`, false, [String(error).split("\n")[0], error.stack?.match(/check-home\.mjs:\d+/g), places, opened.at(-1)?.errors]);
  }
  console.log(`${name}: ${failures === before ? "pass" : `${failures - before} failed`}`);
}
await browser.close();
console.log(`${passed} checks passed, ${failures} failed`);
process.exit(failures ? 1 : 0);
