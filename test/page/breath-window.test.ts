// The LIVE dot MUST breathe whenever the box says LIVE (Terry, 2026-11-15, card #0051; UX-233). The
// breath is CSS and the LIVE window is JavaScript, so this checks the two against each other: what is
// left of the breath after a good poll MUST outlast the window, the 1 s tick that ends it and the fade
// that follows. A good poll takes the breath back to the same point of its first cycle (dom.js,
// restartBreath), so up to one cycle of the whole is already spent. A longer window with an unchanged
// breath fails here instead of leaving LIVE over a still dot.
// biome-ignore lint/correctness/noNodejsModules: test/page runs under Node, and Vitest hands CSS imports over empty, "?raw" included.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FADE_MS } from "../../public/js/health.js";
import { OFFLINE_AFTER_MS } from "../../public/js/poll.js";

const TICK_MS = 1000;
const MS_PER_SECOND = 1000;
const BASE_CSS = readFileSync(new URL("../../public/css/base.css", import.meta.url), "utf8");
const OVERVIEW_CSS = readFileSync(
  new URL("../../public/css/overview.css", import.meta.url),
  "utf8",
);
const DOT =
  /#health\.live i \{\s*animation: breathe (?<seconds>\d+(?:\.\d+)?)s ease-in-out (?<cycles>\d+);/u;
const KBD =
  /#phone\[data-health="live"\] \.pc\.kbd \{\s*animation: throb (?<seconds>\d+(?:\.\d+)?)s ease-in-out (?<cycles>\d+);/u;

/** A breath's cycle in ms and its number of cycles; NaN when the rule is not found. */
function breathOf(css: string, rule: RegExp): { cycleMs: number; cycles: number } {
  const groups = rule.exec(css)?.groups;
  return { cycleMs: Number(groups?.seconds) * MS_PER_SECOND, cycles: Number(groups?.cycles) };
}

describe("the LIVE dot breathes whenever the box says LIVE", () => {
  it("outlasts the LIVE window, its tick and the fade, with a cycle spent keeping its phase", () => {
    const { cycleMs, cycles } = breathOf(BASE_CSS, DOT);
    const leastLeft = cycleMs * (cycles - 1);
    expect(leastLeft, "The dot's breath is in base.css").not.toBeNaN();
    expect(leastLeft).toBeGreaterThan(OFFLINE_AFTER_MS + TICK_MS + FADE_MS);
  });

  it("keeps GO TO KEYBOARD's throb the same cycle, as many times, so the two stay in step", () => {
    const kbd = breathOf(OVERVIEW_CSS, KBD);
    expect(kbd.cycleMs, "GO TO KEYBOARD's throb is in overview.css").not.toBeNaN();
    expect(kbd).toEqual(breathOf(BASE_CSS, DOT));
  });
});
