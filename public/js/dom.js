// @ts-check
// Small DOM helpers the controller's modules share, and the breathing (concept.md 3.1): the LIVE dot
// breathes 40 cycles of 2 s, and each good poll takes it back to the same point of its first cycle, so
// it never jumps and has 78 to 80 s left. That outlasts the 75 s LIVE window, so the dot breathes
// whenever the box says LIVE, and every GO TO KEYBOARD slot breathes on its clock (UX-233, UX-211).
// Both run through the Web Animations API, so restarting a breath writes nothing to the DOM (UX-110).

/**
 * The last CSS animation seen on each element. A finished CSS animation leaves getAnimations() but
 * stays tied to its element, and play() on it starts it over from its first frame.
 * @type {WeakMap<Element, Animation>}
 */
const seen = new WeakMap();

/**
 * The element's CSS animation: the running one, else the last one seen (finished, but still its own).
 * @param {Element} el
 * @returns {Animation|undefined}
 */
function animationOf(el) {
  const [running] = el.getAnimations();
  if (running !== undefined) {
    seen.set(el, running);
    return running;
  }
  return seen.get(el);
}

/**
 * How far into its cycle a breath is, in ms: the same point of its first cycle. The cycle's length
 * comes from the animation itself, so it is always the style sheet's. A finished breath has run whole
 * cycles, so it gives 0, the first frame.
 * @param {Animation} breath
 * @returns {number}
 */
function phaseOf(breath) {
  const cycle = Number(breath.effect?.getComputedTiming().duration);
  const phase = Number(breath.currentTime) % cycle;
  if (Number.isNaN(phase)) {
    return 0; // no cycle to keep a phase of
  }
  return phase;
}

/**
 * The shell element for a selector; the page cannot run without it.
 * @param {string} selector
 * @returns {HTMLElement}
 */
export function ui(selector) {
  const el = document.querySelector(selector);
  if (!(el instanceof HTMLElement)) {
    throw new Error(`${selector} is missing from the page`);
  }
  return el;
}

/**
 * Sets an element's text only when it differs, so a quiet second mutates nothing.
 * @param {HTMLElement} el
 * @param {string} text
 */
export function setText(el, text) {
  if (el.textContent !== text) {
    el.textContent = text;
  }
}

/**
 * Gives the breath its full run again without a jump (UX-233): the LIVE dot goes back to the same
 * point of its first cycle, and every GO TO KEYBOARD slot with it, at once, because the paint that
 * follows a poll waits while a finger is on the displays. A breath that had finished (the page was
 * asleep) starts again. Only while the box is LIVE: a box that turns LIVE starts a fresh CSS
 * animation of its own, and an old one would breathe in another state. An animation with no current
 * time was cancelled by the style sheet (reduced motion, UX-075), so it stays still.
 */
export function restartBreath() {
  if (ui("#health").className !== "live") {
    return;
  }
  const breath = animationOf(ui("#health i"));
  if (breath !== undefined && breath.currentTime !== null) {
    breath.currentTime = phaseOf(breath);
    breath.play();
    syncBreath();
  }
}

/**
 * Locks every GO TO KEYBOARD slot to the LIVE dot's breath: same animation clock, same phase. It runs
 * as the box turns LIVE, so both breaths are seen from their start and a page that then sleeps past
 * their end can start them again.
 */
export function syncBreath() {
  const dot = animationOf(ui("#health i"));
  if (dot?.playState !== "running") {
    return; // not LIVE: the CSS rule has already stopped the slot
  }
  for (const slot of document.querySelectorAll(".pc.kbd")) {
    const throb = animationOf(slot);
    if (throb !== undefined) {
      if (throb.playState === "finished") {
        throb.play();
      }
      throb.currentTime = dot.currentTime;
    }
  }
}
