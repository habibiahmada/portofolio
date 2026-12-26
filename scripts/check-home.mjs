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
