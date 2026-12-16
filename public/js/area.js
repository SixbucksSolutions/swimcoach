// @ts-check
// The overview's card area as the warning line comes and goes (localswim swimcoach #0088; UX-235). The
// line takes its room from the top of the area and gives it back, and the cards glide with it over the
// 0.3 s of a draw's own glide (motion.js) instead of jumping.
//
// What eases is the layout itself: the area's top edge (a margin on #pages) and the slot height
// (--slot, which overview.css registers as a length). So at every moment the slots fill the area as
// they do at rest: the first keeps its distance to the top edge, the last to the bottom, and nothing is
// cut off or drawn over the line. Both are added on top of the values at rest and fade to nothing, so
// whatever a draw set moving (a glide under way or waiting, an arrival, a leaving ghost) runs on
// through it without a jump, and the page lands exactly where fitCards put it.

import { ui } from "./dom.js";
import { fitCards } from "./overview.js";

/** One phase of motion, in ms: the 0.3 s of the fade-in it replaces (UX-135). */
const PHASE_MS = 300;

/** A move smaller than this, in px, is layout rounding, not a move. */
const STILL_PX = 0.5;

/** A change of the area's height smaller than this, in px, is rounding. */
const SAME_PX = 0.05;

/**
 * The animations that change layout sizes while they run: openArea()'s, and a glide that resizes its
 * card (motion.js). A fit sets them aside to measure the page as it will land.
 * @type {WeakSet<Animation>}
 */
const sizing = new WeakSet();

/**
 * Every glide (motion.js), so openArea() can find one still waiting for its phase.
 * @type {WeakSet<Animation>}
 */
const gliding = new WeakSet();

/** The area's height at rest when it was last fitted, in px; NaN before the first fit. */
let fittedHeight = Number.NaN;

/**
 * The card area as it is seen now: its top edge in viewport px, how far its list is scrolled, its grid,
 * the slot height, and each Title line's font size, seen and as fitCards wrote it.
 * @typedef {{ top: number, scroll: number, cards: HTMLElement|null, slot: number,
 *   names: Map<HTMLElement, { seen: number, written: string }> }} Area
 */

/**
 * The animations of one kind now running, or waiting to, on the displays and everything in them.
 * @param {WeakSet<Animation>} kind
 * @returns {Animation[]}
 */
function playing(kind) {
  return ui("#pages")
    .getAnimations({ subtree: true })
    .filter((a) => kind.has(a));
}

/**
 * The area's height at rest, in px. While the area opens or closes around the line, a margin holds its
 * top edge off its place; the margin is 0 otherwise.
 * @returns {number}
 */
function heightAtRest() {
  const pages = ui("#pages");
  const margin = Number.parseFloat(getComputedStyle(pages).marginTop);
  return pages.getBoundingClientRect().height + margin;
}

/**
 * Puts the list's scroll back where it was, if a fit moved it: one write, so a finger that scrolls on is
 * not held.
 * @param {HTMLElement} section  the overview's section
 * @param {number} scroll
 */
function scrollBack(section, scroll) {
  if (section.scrollTop !== scroll) {
    section.scrollTop = scroll;
  }
}

/**
 * Fits the cards to the area (fitCards) with every size at rest: an animation that changes sizes is
 * moved to its end, and then back to where it was, all before the next paint. So a fit that lands
 * mid-glide gets the sizes the page lands on, not those of one frame, and the glide runs on. A list
 * too long for the area at rest can lose some of its scroll on the way, so that is put back too.
 * @param {HTMLElement} section  the overview's section
 */
function fitArea(section) {
  const held = playing(sizing).map((a) => ({ a, at: a.currentTime }));
  const scroll = section.scrollTop;
  for (const { a } of held) {
    a.currentTime = a.effect?.getComputedTiming().endTime ?? 0;
  }
  fitCards(section);
  for (const { a, at } of held) {
    a.currentTime = at;
  }
  if (held.length > 0) {
    scrollBack(section, scroll);
  }
  fittedHeight = heightAtRest();
}

/**
 * True when the area's height at rest has changed since the last fit. The frames of a glide change its
 * height only on the way, and do not count.
 * @returns {boolean}
 */
function areaResized() {
  return Math.abs(heightAtRest() - fittedHeight) > SAME_PX;
}

/**
 * @param {HTMLElement} section  the overview's section
 * @returns {Area}
 */
function areaOf(section) {
  /** @type {HTMLElement|null} */
  const cards = section.querySelector(":scope > .cards:not(.ghost)");
  /** @type {Area} */
  const area = {
    top: section.getBoundingClientRect().top,
    scroll: section.scrollTop,
    cards,
    slot: 0,
    names: new Map(),
  };
  if (cards !== null) {
    area.slot = Number.parseFloat(getComputedStyle(cards).getPropertyValue("--slot"));
    /** @type {NodeListOf<HTMLElement>} */
    const names = cards.querySelectorAll(".nm b");
    for (const name of names) {
      const seen = Number.parseFloat(getComputedStyle(name).fontSize);
      area.names.set(name, { seen, written: name.style.fontSize });
    }
  }
  return area;
}

/**
 * Eases each Title line whose fitted size changed with the slot's. A long name fills its box at both
 * ends, so on the way it is clipped by a hair rather than shown with an ellipsis.
 * @param {Area} before
 * @param {Area} after
 */
function resizeNames(before, after) {
  for (const [name, { written }] of after.names) {
    const was = before.names.get(name);
    if (was !== undefined && was.written !== written) {
      for (const a of name.getAnimations()) {
        a.cancel(); // a glide's, on its way to the old size
      }
      const to = getComputedStyle(name).fontSize;
      name.animate(
        [
          { fontSize: `${was.seen}px`, textOverflow: "clip" },
          { fontSize: to, textOverflow: "clip" },
        ],
        { duration: PHASE_MS, easing: "ease-in-out" },
      );
    }
  }
}

/**
 * Plays the area's change of height after the warning line came, went or changed height: the top edge
 * and the slots ease from where they were seen to where the fit put them. A line that needs more room
 * is uncovered from its top as the area's edge moves down, so the two never overlap. Nothing plays when
 * the edge did not move. Runs after the fit, in the same task as the change.
 * @param {HTMLElement} section  the overview's section
 * @param {Area} before  areaOf() taken just before the line was written
 */
function openArea(section, before) {
  const after = areaOf(section);
  const lift = before.top - after.top;
  if (Math.abs(lift) <= STILL_PX) {
    return;
  }
  /** @type {KeyframeAnimationOptions} */
  const timing = { duration: PHASE_MS, easing: "ease-in-out" };
  /** @type {KeyframeAnimationOptions} */
  const onTop = { ...timing, composite: "add" };
  sizing.add(ui("#pages").animate([{ marginTop: `${lift}px` }, { marginTop: "0px" }], onTop));
  // A browser that cannot register --slot cannot ease it either; there the slots land at once.
  if (after.cards !== null && "registerProperty" in CSS) {
    const extra = before.slot - after.slot;
    sizing.add(after.cards.animate([{ "--slot": `${extra}px` }, { "--slot": "0px" }], onTop));
  }
  resizeNames(before, after);
  if (lift < 0) {
    const covered = [{ clipPath: `inset(0 0 ${-lift}px 0)` }, { clipPath: "inset(0 0 0 0)" }];
    ui("#warn").animate(covered, timing);
    // A card still waiting to glide could be cut off at its old place as the area shrinks: it goes now.
    for (const a of playing(gliding)) {
      a.currentTime = Math.max(Number(a.currentTime), a.effect?.getTiming().delay ?? 0);
    }
  }
  // Last: the sizes are the old ones again, so a list scrolled to its end has that end back. From here
  // the browser holds the scroll to the list's end frame by frame, as the end moves.
  scrollBack(section, before.scroll);
}

export { areaOf, areaResized, fitArea, gliding, openArea, PHASE_MS, STILL_PX, sizing };
