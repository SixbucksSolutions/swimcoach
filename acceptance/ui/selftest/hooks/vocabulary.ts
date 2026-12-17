// The names by which a page and Playwright are asked for things. A name the check should know and does not
// is the one way to get past it, so whoever adds a new kind of call to the suites MUST look here.

/**
 * Every call that looks for an element or asks for a part of one. Each MUST be called where it is named, and
 * one that asks.ts has no answer for is refused.
 */
// biome-ignore-start lint/security/noSecrets: names of the DOM's and Playwright's, which read as high entropy.
const ASKING: ReadonlySet<string> = new Set([
  "$",
  "$$",
  "$$eval",
  "$eval",
  "addInitScript",
  "addScriptTag",
  "addStyleTag",
  "closest",
  "createEvent",
  "createNodeIterator",
  "createTreeWalker",
  "dispatchEvent",
  "dragAndDrop",
  "evaluate",
  "evaluateAll",
  "evaluateHandle",
  "frameLocator",
  "getAttribute",
  "getAttributeNames",
  "getAttributeNode",
  "getByAltText",
  "getByLabel",
  "getByPlaceholder",
  "getByRole",
  "getByTestId",
  "getByTitle",
  "getElementById",
  "getElementsByClassName",
  "getElementsByName",
  "getElementsByTagName",
  "getElementsByTagNameNS",
  "getItem",
  "getPropertyValue",
  "hasAttribute",
  "insertAdjacentHTML",
  "locator",
  "matches",
  "querySelector",
  "querySelectorAll",
  "removeAttribute",
  "selectorText",
  "setAttribute",
  "setContent",
  "setHTMLUnsafe",
  "setProperty",
  "toContainClass",
  "toHaveAttribute",
  "toHaveCSS",
  "toHaveClass",
  "toHaveId",
  "toggleAttribute",
  "waitForFunction",
  "waitForSelector",
  "webkitMatchesSelector",
]);
// biome-ignore-end lint/security/noSecrets: the names end here.

/** What an element says of its markup with no name the check could hold against the list. */
const UNREADABLE: ReadonlySet<string> = new Set([
  "anchors",
  "ariaHidden",
  "ariaLabel",
  "attributes",
  "classList",
  "cookie",
  "dataset",
  "forms",
  "images",
  "innerHTML",
  "links",
  "nextElementSibling",
  "nextSibling",
  "outerHTML",
  "parentElement",
  "parentNode",
  "previousElementSibling",
  "previousSibling",
  "role",
  "scripts",
  "shadowRoot",
]);

/** Playwright's shortcuts: asked of the page itself, each takes a selector first. */
const SHORTCUTS: ReadonlySet<string> = new Set([
  "check",
  "click",
  "dblclick",
  "dispatchEvent",
  "fill",
  "focus",
  "getAttribute",
  "hover",
  "innerHTML",
  "innerText",
  "inputValue",
  "isChecked",
  "isDisabled",
  "isEditable",
  "isEnabled",
  "isHidden",
  "isVisible",
  "press",
  "selectOption",
  "setChecked",
  "setInputFiles",
  "tap",
  "textContent",
  "type",
  "uncheck",
]);

/** Those that take a text of another kind first when they are asked of a locator. */
const TAKES_TEXT: ReadonlySet<string> = new Set([
  "dispatchEvent",
  "fill",
  "getAttribute",
  "press",
  "selectOption",
  "setInputFiles",
  "type",
]);

/** The children of an element: "*" for elements, "::text" for a text node of its own. */
const CHILDREN: ReadonlyMap<string, string> = new Map([
  ["childElementCount", "*"],
  ["children", "*"],
  ["firstElementChild", "*"],
  ["lastElementChild", "*"],
  ["childNodes", "::text"],
  ["firstChild", "::text"],
  ["lastChild", "::text"],
]);

/** An element's own name, as a property and as an attribute. */
const NAMES: ReadonlyMap<string, "class" | "id" | "tag"> = new Map([
  ["class", "class"],
  ["className", "class"],
  ["id", "id"],
  ["localName", "tag"],
  ["nodeName", "tag"],
  ["tagName", "tag"],
]);

/** What the suites use in page script that is the browser's and not in Node. The rest of it is in both. */
const BROWSER: ReadonlySet<string> = new Set([
  "AudioContext",
  "CSSAnimation",
  "CSSTransition",
  "Element",
  "MutationObserver",
  "getComputedStyle",
  "innerHeight",
  "innerWidth",
  "scrollX",
  "scrollY",
  "visualViewport",
]);

/** Events the browser sends by itself, so listening for one asks nothing of the page. */
const BROWSER_EVENTS: ReadonlySet<string> = new Set([
  "DOMContentLoaded",
  "finish",
  "load",
  "scroll",
  "visibilitychange",
]);

export { ASKING, BROWSER, BROWSER_EVENTS, CHILDREN, NAMES, SHORTCUTS, TAKES_TEXT, UNREADABLE };
