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
  page.setDefaultTimeout(5000);
  page.errors = [];
  page.on("pageerror", (e) => page.errors.push(e.message));
  page.on("console", (m) => {
    // Vercel serves the analytics script; a local server does not have it.
    if (m.type() === "error" && !m.location().url.includes("/_vercel/")) page.errors.push(m.text());
  });
  await before?.(page);
  await page.goto(BASE + path, { waitUntil: "load", timeout: 30000 });
  page.done = () => context.close();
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
  "Building software that solves real problems.", "Teams and schools I have built with", "Featured projects",
  "Built in public, free to fork", "How I got here", "Dicoding told my story", "Intel picked Agrify for Indonesia",
  "AWS Certified AI Practitioner", "How I work, from brief to launch", "Let's talk",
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
  return { stops, bad };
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
      const wide = size[0] > 820, themeInBar = size[0] > 520;
      check(`${at} cells`, JSON.stringify(cells) === JSON.stringify([
        ...(wide ? [["Work", "/projects"], ["About", "/about"], ["Services", "/services"], ["Blog", "/blog"]] : []),
        ...(themeInBar ? [[themeName, null]] : []),
        ...(wide ? [] : [["Menu", null]]),
        ["Contact", "/#contact"],
      ]), cells);
      if (wide) {
        check(`${at} marks the current page`, await page.locator('header nav > a[aria-current="page"]').textContent() === "About");
      } else {
        await page.getByRole("button", { name: "Menu", exact: true }).click();
        const links = await page.locator("#site-menu a:visible").evaluateAll((all) => all.map((a) => a.getAttribute("href")));
        check(`${at} menu lists pages`, links.join() === "/,/projects,/about,/services,/blog", links);
        check(`${at} menu targets`, !(await tooSmall(page, "#site-menu :is(a, button)")).length, await tooSmall(page, "#site-menu :is(a, button)"));
        check(`${at} theme row`, await page.locator("#site-menu").getByRole("button", { name: themeName }).isVisible() === !themeInBar);
        await page.keyboard.press("Escape");
        check(`${at} Escape closes the menu`, !(await page.locator("#site-menu").isVisible()));
      }
      check(`${at} targets`, !(await tooSmall(page, 'header[role="banner"] :is(a, button)')).length, await tooSmall(page, 'header[role="banner"] :is(a, button)'));

      await page.evaluate(() => window.scrollTo({ top: 500, behavior: "instant" }));
      await settle(page);
      if (!themeInBar) await page.getByRole("button", { name: "Menu", exact: true }).click();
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
      if (js) await page.locator("#contact [data-copy]:visible").waitFor().catch(() => {}); // appears once React runs
      const copyButtons = await page.locator("[data-home] [data-copy]:visible").count();
      check(`${at} copy buttons`, copyButtons === (!js ? 0 : size[0] <= 520 ? 1 : 3), copyButtons);
      check(`${at} rail`, (await page.locator(".rail:visible").count()) === 0);
      if (js) {
        const { stops, bad } = await tabRun(page, 25);
        check(`${at} every Tab stop is visible`, stops > 35 && !bad.length, { stops, bad });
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
};

const wanted = process.argv.slice(2);
for (const name of wanted.length ? wanted : Object.keys(suites)) {
  if (!suites[name]) throw new Error(`Unknown suite "${name}". Known: ${Object.keys(suites).join(", ")}`);
  const before = failures;
  try {
    await suites[name]();
  } catch (error) {
    check(`${name} ran to the end`, false, String(error));
  }
  console.log(`${name}: ${failures === before ? "pass" : `${failures - before} failed`}`);
}
await browser.close();
console.log(`${passed} checks passed, ${failures} failed`);
process.exit(failures ? 1 : 0);
