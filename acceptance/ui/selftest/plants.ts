// Hooks that are not on the list, asked for in each way a case can ask (page-hooks.test.ts). A new way for
// the suites to ask for something MUST get a line here.
// biome-ignore-start lint/security/noSecrets: lines of cases; their punctuation reads as high entropy.

/** What every planted line can use: the suite's own helpers, and names to pass a hook along by. */
const HEADER = [
  'import type { Locator, Page } from "playwright";',
  'import { boxOf, probe, styleOf } from "./overview-probe.ts";',
  'import { style, token } from "./project-support.ts";',
  'import * as support from "./project-support.ts";',
  'const NAME = "planted";',
  "function inside(outer: Locator, selector: string): Locator { return outer.locator(selector); }",
];

function unlisted(hook: string): string {
  return `\`${hook}\` is not on the list.`;
}

function unread(call: string): string {
  return `the check cannot tell what \`${call}\` is given here.`;
}

function unfollowed(name: string): string {
  return `the check cannot follow \`${name}\` here.`;
}

function held(name: string): string {
  return `the check cannot tell which names this \`${name}\` is held against.`;
}

/** Each way a case asks for a hook, and what the check says of it. One line of a case each. */
const PLANTS: readonly (readonly [code: string, says: string])[] = [
  // Ids
  ['await page.locator("#planted").count();', unlisted("#planted")],
  ['await page.click("#planted");', unlisted("#planted")],
  ["await page.locator(`#$" + "{NAME}`).count();", unlisted("#planted")],
  ['const at = { id: "#planted" }; await page.locator(at.id).count();', unlisted("#planted")],
  ['await boxOf(page, "#planted");', unlisted("#planted")],
  ['await styleOf(page, "#planted", "color");', unlisted("#planted")],
  [`await probe(page, "q('#planted').textContent");`, unlisted("#planted")],
  [`await probe(page, "box(q('#health, #planted')).h");`, unlisted("#planted")],
  [`await page.evaluate("document.getElementById('planted')");`, unlisted("#planted")],
  ['await page.evaluate(() => document.querySelector("#planted"));', unlisted("#planted")],
  ['await page.evaluate((s) => document.querySelector(s), "#planted");', unlisted("#planted")],
  [`await page.addInitScript("const f = (e) => e.id === 'planted'; f(window.x)");`, "window"],
  [`await page.evaluate("qa = [...document.querySelectorAll('*')].map((e) => e.id)");`, held("id")],
  ['await page.evaluate("planted.textContent");', "the check does not know `planted`."],
  [
    'await page.evaluate("window.planted.textContent");',
    "the check does not know `window.planted`.",
  ],
  [`await page.evaluate("document['querySelector']('#planted')");`, unlisted("#planted")],
  [`await page.evaluate("document.querySelector('.pc').id = 'planted'");`, held("id")],
  // Classes
  ['await page.locator("#pages .planted").count();', unlisted(".planted")],
  ['await page.locator(".pc.planted").count();', unlisted(".planted")],
  ['await page.locator(".pc:not(.planted)").count();', unlisted(".planted")],
  [
    'for (const [, at] of [["first", ".planted"]] as const) { await page.locator(at).count(); }',
    unlisted(".planted"),
  ],
  ['await inside(page.locator(".page"), ".planted").count();', unlisted(".planted")],
  ['await page.locator(".pc", { has: page.locator(".planted") }).count();', unlisted(".planted")],
  [`await probe(page, "qa('.pc').filter((e) => e.matches('.planted'))");`, unlisted(".planted")],
  [`await probe(page, "q('.pc').closest('.planted')");`, unlisted(".planted")],
  [`await probe(page, "q('#health').classList.contains('planted')");`, unlisted(".planted")],
  [`await probe(page, "q('#health').className === 'planted'");`, unlisted(".planted")],
  [`await page.evaluate("document.getElementsByClassName('planted')");`, unlisted(".planted")],
  ['(await page.locator(".pc").getAttribute("class")) === "planted";', unlisted(".planted")],
  ['await page.locator(".pc").getAttribute("class");', held("class")],
  ['await page.locator(".pc").evaluate((e) => e.className);', held("className")],
  ['await page.locator(".pc").evaluate(({ className }) => className);', held("className")],
  [
    'class P { constructor(p) { this.page = p; } look() { return this.page.locator(".planted"); } }',
    unlisted(".planted"),
  ],
  [
    'await page.evaluate("[...document.styleSheets[0].cssRules].map((r) => r.selectorText)");',
    unfollowed("selectorText"),
  ],
  // Tags, and an element that is on the list but not there
  ['await page.locator("em").count();', unlisted("em")],
  ['await inside(page.locator(".nm"), "em").count();', unlisted("em")],
  [`await probe(page, "q('#health').children.length");`, unlisted("#health > *")],
  [`await probe(page, "q('#health').tagName === 'EM'");`, unlisted("em")],
  [`await probe(page, "['EM'].includes(q('#health').tagName)");`, unlisted("em")],
  ['await page.locator("#health > b").count();', unlisted("#health > b")],
  ['await page.locator("#warn b").count();', unlisted("#warn b")],
  ['await page.locator(".pc h2").count();', unlisted(".pc h2")],
  [
    `await page.addInitScript("Element.prototype.animate = function () { this.matches('b'); }");`,
    "the check cannot tell which element `b` is asked of.",
  ],
  [
    `await probe(page, "getComputedStyle(q('#health'), '::before').content");`,
    unlisted("::before"),
  ],
  // Attributes and labels
  ['await page.locator("#health").getAttribute("data-planted");', unlisted("[data-planted]")],
  ['await page.locator("[data-planted]").count();', unlisted("[data-planted]")],
  [`await probe(page, "q('#health').hasAttribute('data-planted')");`, unlisted("[data-planted]")],
  ['await page.getByTestId("planted").count();', unlisted("[data-testid=planted]")],
  ['await page.getByLabel("Planted").count();', unlisted("[aria-label=Planted]")],
  [`await page.locator("[aria-label='Planted']").count();`, unlisted("[aria-label=Planted]")],
  ['await page.locator("#health").getAttribute("aria-label");', unlisted("#health[aria-label]")],
  // Custom properties
  ['await token(page, "--planted");', unlisted("--planted")],
  ['await support.token(page, "--planted");', unlisted("--planted")],
  ['await style(page.locator("#health"), "--planted");', unlisted("--planted")],
  [`await probe(page, "cs(q('#health')).getPropertyValue('--planted')");`, unlisted("--planted")],
  [`await probe(page, "cs(q('#health'))['--planted']");`, unlisted("--planted")],
  ['await page.evaluate(() => { document.title = "var(--planted)"; });', unlisted("--planted")],
  // Events and the browser's own calls
  [`await page.evaluate("document.dispatchEvent(new Event('planted'))");`, unlisted("planted")],
  ['await page.locator("#pages").dispatchEvent("planted");', unlisted("planted")],
  [`await page.evaluate("document.addEventListener('planted', () => 0)");`, unlisted("planted")],
  [
    'await page.addInitScript("Element.prototype.planted = () => 0");',
    unlisted("Element.prototype.planted"),
  ],
  ['await page.addInitScript("window.Planted = class {}");', unlisted("window.Planted")],
  [
    `await page.addInitScript("Object.defineProperty(navigator, 'planted', {})");`,
    unlisted("navigator.planted"),
  ],
  // What the check cannot read, it says
  ["await page.locator(await page.title()).count();", unread("locator")],
  ["await page.evaluate(await page.title());", unread("evaluate")],
  ['await page.evaluate("cs(");', "this page script cannot be read"],
  ['await page.locator("text=Planted").count();', "is not a selector this check can read."],
  ["const find = page.locator.bind(page); await find(NAME).count();", unfollowed("locator")],
  ["const { locator } = page; locator;", unfollowed("locator")],
  ['await page.$eval("#health", () => 0);', "the check cannot read `$eval`; look with a selector."],
  ['await page.locator("#health").evaluate((e) => e.innerHTML);', unfollowed("innerHTML")],
  [`await probe(page, "q('#health').dataset.state");`, unfollowed("dataset")],
  [
    "await token(page, await page.title());",
    "the check cannot tell which custom property this is.",
  ],
  // Notes
  [
    'await page.locator(".pc").getAttribute("class"); // Page hooks: .planted (why)',
    unlisted(".planted"),
  ],
  ['await page.locator(".pc").count(); // Page hooks: none (why)', "so its note MUST go."],
];

// biome-ignore-end lint/security/noSecrets: the lines end here.
export { HEADER, PLANTS };
