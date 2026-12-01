// @ts-check
// Which device the page is on (localswim #0069). Terry's primary display is an iPad Air 11 inch in
// portrait (820 x 1180 CSS px), and the phone stays supported. On the iPad the page is the phone's
// approved design scaled up by 4/3: the viewport meta tells the browser to lay the page out at the
// screen's shorter side divided by 4/3 (615 CSS px on the Air) and show it at 4/3 scale, so every
// phone rule holds unchanged and the desktop column's (min-width: 760px) query does not match.
//
// The page marks a tablet once, at start-up and before the first render, with the `tablet` class on
// <html>: the stylesheet keeps the desktop column off it, the overview's grid reads it through
// slotGrid (4/8 against the phone's 3/6) and the wake lock drops its 30-minute cap on it (the Air's
// LCD cannot burn in).

/** The class on <html> that marks a tablet. */
const TABLET_CLASS = "tablet";

/** A coarse pointer and a screen whose shorter side is at least this many CSS px make a tablet. */
const TABLET_MIN_SIDE = 760;

/** How much larger than the phone the tablet shows the page: 4/3, about 1.33x (Terry, 2026-12-01). */
const TABLET_SCALE = 4 / 3;

/**
 * The slot grid, by device: up to `full` slots are full height; more flip every slot to half height,
 * and the screen holds `half` of them. The phone's is 3/6 (UX-141, which supersedes the 4/8 grid of
 * UX-025: Terry, 2026-11-14, "three is plenty"). The tablet's is 4/8 (UX-214: Terry, 2026-12-01,
 * "6 cards is readable, I think 8 would work").
 * @typedef {{ full: number, half: number }} Grid
 * @type {Readonly<{phone: Readonly<Grid>, tablet: Readonly<Grid>}>}
 */
const GRIDS = Object.freeze({
  phone: Object.freeze({ full: 3, half: 6 }),
  tablet: Object.freeze({ full: 4, half: 8 }),
});

/**
 * The parts of a window isTablet reads.
 * @typedef {{ matchMedia: (query: string) => { matches: boolean },
 *   screen: { width: number, height: number } }} DeviceWindow
 */

/**
 * True on a tablet: a coarse pointer (a finger, not a mouse or trackpad) and a screen whose shorter
 * side is at least 760 CSS px. A phone's screen is narrower; a laptop's pointer is fine.
 * @param {DeviceWindow} win
 * @returns {boolean}
 */
export function isTablet(win) {
  return (
    win.matchMedia("(pointer: coarse)").matches &&
    Math.min(win.screen.width, win.screen.height) >= TABLET_MIN_SIDE
  );
}

/**
 * The tablet's viewport meta content: the page laid out at the screen's shorter side divided by 4/3,
 * and the scale that fills the screen's width with it. On the iPad Air that is 615 CSS px at 1.333333.
 * The shorter side holds in landscape too, so turning the iPad leaves the scale alone.
 * @param {{ width: number, height: number }} screen
 * @returns {string}
 */
export function tabletViewport(screen) {
  const side = Math.min(screen.width, screen.height);
  const width = Math.round(side / TABLET_SCALE);
  const scale = (side / width).toFixed(6);
  return `width=${width}, initial-scale=${scale}, viewport-fit=cover`;
}

/**
 * At start-up, before the first render: on a tablet, marks <html> and rewrites the viewport meta.
 * A phone or a laptop is left as it is.
 * @param {DeviceWindow} win
 * @param {Document} doc
 * @returns {boolean}   whether this is a tablet
 */
export function markTablet(win, doc) {
  if (!isTablet(win)) {
    return false;
  }
  doc.documentElement.classList.add(TABLET_CLASS);
  // biome-ignore lint/security/noSecrets: a CSS selector, not a secret.
  doc.querySelector('meta[name="viewport"]')?.setAttribute("content", tabletViewport(win.screen));
  return true;
}

/**
 * Whether the page was marked as on a tablet. False where there is no document (the unit tests'
 * plain Node).
 * @returns {boolean}
 */
export function onTablet() {
  return globalThis.document?.documentElement?.classList.contains(TABLET_CLASS) === true;
}

/**
 * The overview's grid for the device the page is on, read from the mark on <html>.
 * @returns {Readonly<Grid>}
 */
export function slotGrid() {
  if (onTablet()) {
    return GRIDS.tablet;
  }
  return GRIDS.phone;
}

export { TABLET_CLASS };
