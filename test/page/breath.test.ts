// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from "vitest";
import { restartBreath, syncBreath } from "../../public/js/dom.js";

// A good poll gives the breath its full run again without a jump (localswim swimcoach #0087; UX-233):
// the LIVE dot goes back to the same point of its first cycle and GO TO KEYBOARD goes with it.
// happy-dom runs no CSS animations, so each element carries a stand-in; the real ones are checked in a
// browser by acceptance/ui/cases/overview-breath.ts.

const CYCLE_MS = 2000;
const BREATH_MS = 40 * CYCLE_MS;

/** A stand-in for an element's CSS animation: the parts of the platform's Animation dom.js uses. */
class Breath {
  currentTime: number | null = 0;
  playState = "running";
  plays = 0;
  readonly effect = { getComputedTiming: () => ({ duration: CYCLE_MS }) };

  /** As the platform does: play() rewinds a finished animation and leaves a running one alone. */
  play(): void {
    this.plays += 1;
    if (this.currentTime === BREATH_MS) {
      this.currentTime = 0;
    }
    this.playState = "running";
  }

  /** Puts the breath at a point of its run; a null time is an animation the style sheet cancelled. */
  at(currentTime: number | null): void {
    this.currentTime = currentTime;
    this.playState = "running";
    if (currentTime === null) {
      this.playState = "idle";
    } else if (currentTime === BREATH_MS) {
      this.playState = "finished";
    }
  }
}

let dot: Breath;
let slot: Breath;

/** Gives an element the stand-in. As in a browser, getAnimations() lists it only while it runs. */
function give(selector: string, breath: Breath): void {
  Object.assign(document.querySelector(selector) as Element, {
    getAnimations(): Breath[] {
      return [breath].filter((b) => b.playState === "running");
    },
  });
}

describe("restarting the breath on a good poll (UX-233)", () => {
  beforeEach(() => {
    document.body.innerHTML = `<span id="health" class="live"><i></i></span><div class="pc kbd"></div>`;
    dot = new Breath();
    slot = new Breath();
    give("#health i", dot);
    give(".pc.kbd", slot);
    syncBreath(); // as when the box turns LIVE: the page has seen both breathe
  });

  it.each([
    ["at its brightest, two and a half cycles in", 5000, 1000],
    ["part way up, seven cycles in", 14_300, 300],
    ["between milliseconds", 4999.25, 999.25],
    ["still in its first cycle", 1700, 1700],
    ["on a whole cycle", 6000, 0],
    ["in its last cycle", 79_999, 1999],
  ])("keeps the phase of a breath %s", (_when, before, after) => {
    dot.at(before);
    slot.at(before);
    restartBreath();
    expect([dot.currentTime, slot.currentTime]).toEqual([after, after]);
    expect([dot.playState, slot.playState]).toEqual(["running", "running"]);
  });

  it("starts a breath that had finished again, from its first frame", () => {
    dot.at(BREATH_MS);
    slot.at(BREATH_MS);
    restartBreath();
    expect([dot.currentTime, slot.currentTime]).toEqual([0, 0]);
    expect([dot.playState, slot.playState]).toEqual(["running", "running"]);
  });

  it("leaves a breath the style sheet cancelled still (reduced motion, UX-075)", () => {
    dot.at(null);
    slot.at(null);
    restartBreath();
    expect([dot.currentTime, slot.currentTime]).toEqual([null, null]);
    expect([dot.plays, slot.plays]).toEqual([0, 0]);
  });

  it("puts a GO TO KEYBOARD slot on the dot's clock to the millisecond, wherever it was", () => {
    dot.at(5000);
    slot.at(1234);
    restartBreath();
    expect([dot.currentTime, slot.currentTime]).toEqual([1000, 1000]);
  });

  it("does nothing while the box is not LIVE", () => {
    (document.querySelector("#health") as Element).className = "stale";
    dot.at(5000);
    slot.at(5000);
    restartBreath();
    expect([dot.currentTime, slot.currentTime]).toEqual([5000, 5000]);
  });
});
