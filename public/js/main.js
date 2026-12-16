// @ts-check
// The page controller (docs/planning/t4-interfaces.md, MVP-08 C), ported from the approved mock
// (mocks/index.html, 430-441, 465-469, 471-588). This module only wires the parts together:
//   poll.js     polling, the health box's state and sign-in failures
//   health.js   the health box, the warning line and the displays' gray, faded on a change of state
//   area.js     the overview's card area: its fit, and the glide around the warning line
//   nav.js      the displays, drawn through morph(), the dots, taps, swipes and the title
//   alerts.js   the bell and the chime
//   dom.js      shared DOM helpers and the breathing sync
//   wakelock.js the screen wake lock that keeps the phone from dimming or locking, 30 min at most untouched
//   device.js   the tablet mark and its scaled viewport, set before anything renders
// The wiring runs only when this module loads into public/index.html, which carries no test hook.

import { alertOnNewAsk, onBell, onGesture, paintBell } from "./alerts.js";
import { markTablet } from "./device.js";
import { ui } from "./dom.js";
import { ALL } from "./format.js";
import { onLineChange } from "./health.js";
import {
  fitOverview,
  go,
  onAreaResized,
  onKey,
  onTap,
  refitAround,
  render,
  syncDots,
} from "./nav.js";
import { fontsLoaded } from "./overview.js";
import { signedOut, startPolling } from "./poll.js";
import { keepAwake } from "./wakelock.js";

/** @import { View } from "./view.js" */

const REVEAL_CAP_MS = 3000;
const TOUCH_RETRY_MS = 300; // a paint waits while a finger is on the displays

/** @type {View|null} */
let latest = null;
let touching = false;
let paintQueued = false;
let facesAtFit = -1; // font faces loaded at the last fit; -1 before the first

/** @returns {number}   the font faces loaded so far */
function loadedFaces() {
  let n = 0;
  for (const face of document.fonts) {
    if (face.status === "loaded") {
      n += 1;
    }
  }
  return n;
}

/**
 * Tells fitCards when a font has loaded since the last fit, so it measures the names again rather
 * than keep a size taken in the fallback font (concept.md 3.4).
 * @returns {boolean}   whether one had
 */
function noteFonts() {
  const n = loadedFaces();
  if (n === facesAtFit) {
    return false;
  }
  facesAtFit = n;
  fontsLoaded();
  return true;
}

/** A font that lands after the first fit: fit the overview once more. */
function onFontsLoaded() {
  if (facesAtFit !== -1 && noteFonts()) {
    fitOverview();
  }
}

/**
 * Draws a View, then alerts on a new ask by chiming and jumping to the overview (UX-126, UX-127).
 * @param {View} view
 */
function draw(view) {
  noteFonts();
  render(view);
  if (alertOnNewAsk(view)) {
    go(ALL);
  }
}

// A paint waits while a finger is on the displays, so a swipe is never yanked mid-gesture.
function paint() {
  if (!touching) {
    if (latest !== null) {
      draw(latest);
    }
    return;
  }
  if (!paintQueued) {
    paintQueued = true;
    setTimeout(() => {
      paintQueued = false;
      paint();
    }, TOUCH_RETRY_MS);
  }
}

/** @param {View} view   each successful poll's View */
function onView(view) {
  latest = view;
  paint();
}

/** @param {boolean} on */
function setTouching(on) {
  touching = on;
}

function listen() {
  const pages = ui("#pages");
  const passive = { passive: true };
  pages.addEventListener("scroll", syncDots, passive);
  pages.addEventListener("touchstart", () => setTouching(true), passive);
  pages.addEventListener("touchend", () => setTouching(false), passive);
  pages.addEventListener("touchcancel", () => setTouching(false), passive);
  // The mark and wordmark go back to the overview, as "All projects" does (UX-200).
  ui("header h1").dataset.go = ALL;
  ui("#phone").addEventListener("click", onTap);
  // The browser allows sound only after a tap or a key press, so the first one anywhere asks for it
  // (UX-223). Capture, so a handler that stops the event cannot hide the tap.
  for (const type of ["pointerup", "touchend", "click", "keydown"]) {
    document.addEventListener(type, onGesture, { capture: true, passive: true });
  }
  ui("#snd").addEventListener("click", onBell);
  ui("#warn").addEventListener("click", () => {
    if (signedOut()) {
      location.reload();
    }
  });
  document.addEventListener("keydown", onKey);
  globalThis.addEventListener("resize", () => {
    fitOverview();
    go(ui("#pages").dataset.cur ?? ALL, "auto");
  });
  // The warning line takes room from the Card display area when it appears (STALE, OFFLINE,
  // SIGN IN) and gives it back when it goes, often with no new view to draw; the cards glide with it
  // (UX-235). Anything else that changes the area's height (a turned iPad, a duration that wraps the
  // line) refits at once, so six half slots always fit (UX-142, UX-144; MVP-12 visual review).
  // fitCards writes only what changed, so a refit at an unchanged size touches nothing (UX-110).
  onLineChange(refitAround);
  new ResizeObserver(onAreaResized).observe(pages);
}

// Reveal once (concept.md 3.4): after the first poll settles and the font is ready, capped at 3 s
// together. Two frames, so the hidden state paints first and the 0.2 s fade runs.
function reveal() {
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      document.documentElement.classList.remove("loading");
    });
  });
}

function start() {
  // First, so the scaled viewport and the tablet's grid are in place before the first render (UX-220).
  const tablet = markTablet(globalThis, document);
  listen();
  paintBell();
  keepAwake(navigator, document, { tablet });
  const firstPoll = startPolling(onView);
  const cap = new Promise((resolve) => {
    setTimeout(resolve, REVEAL_CAP_MS);
  });
  Promise.race([Promise.all([firstPoll, document.fonts.ready]), cap]).then(reveal, reveal);
  // Inter can land after the first fit when the network is slow (the reveal does not wait past 3 s).
  document.fonts.addEventListener("loadingdone", onFontsLoaded);
  document.fonts.ready.then(onFontsLoaded, reportError);
}

if ("document" in globalThis && document.querySelector("#pages") !== null) {
  start();
}

// biome-ignore lint/performance/noBarrelFile: the frozen interface names healthOf as main.js's export (t4-interfaces.md, MVP-08 C); it lives in poll.js beside the tick that uses it.
export { healthOf } from "./poll.js";
