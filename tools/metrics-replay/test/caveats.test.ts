import { describe, expect, it } from "vitest";
import { alwaysOnTime, countGate, splitByGate } from "../caveats.ts";
import { scorePair } from "../score.ts";
import { milestone, row, type Said } from "./made-up.ts";

// It finished at 4.00 active hours: landed under a cap of 4, not under a cap of 3.
const FINISHED = milestone([], { finishActive: 4, finishClass: "by_end", endActive: 4 });

describe("a card that always says on time", () => {
  it("pays for every report that did not land, and leaves red and done alone", () => {
    const rows = [
      { active: 1, reason: "stalled", color: "yellow" }, // Landed: the card paid 0.3, on time pays 0.
      { active: 2, reason: "running_late", color: "yellow", cap: 3 }, // Did not: 0, and on time 1.
      { active: 2.5, reason: "too_early", color: "gray", cap: 3 }, // Did not: 0.3, and on time 1.
      { active: 3, reason: "needs_terry", color: "red" }, // Red is not scored on either side.
      { active: 4, reason: "done", color: "done" },
    ] as const satisfies readonly Said[];
    const base = rows.map(row);
    const candidate = alwaysOnTime(base);
    expect(candidate.map((r) => r.verdict.reason)).toEqual([
      "on_time",
      "on_time",
      "on_time",
      "needs_terry",
      "done",
    ]);
    // Over the same 3 reports: (0.3 + 0 + 0.3) / 3 = 0.2 beside (0 + 1 + 1) / 3.
    const found = scorePair({ milestone: FINISHED, base, candidate }, "card_cost", 0.05);
    expect(found?.reports).toBe(3);
    expect(found?.base).toBeCloseTo(0.2, 12);
    expect(found?.candidate).toBeCloseTo(2 / 3, 12);
  });
});

describe("what the looser gates add", () => {
  // Work per hour falls from 0.30 to 0.20 at 2.00 hours and rises to 0.25 at 3.00.
  const picked: readonly Said[] = [
    { active: 0.5, workPerHour: 0.3 }, // Too early under both.
    { active: 1, workPerHour: 0.3, bin: "sharp_up", call: "on_time" }, // Falls by 2.00: wrong.
    { active: 1, workPerHour: 0.3, bin: "sharp_up", call: "on_time" }, // The same hours again.
    { active: 1.5, workPerHour: 0.2, bin: "down", call: "toss_up" }, // Level at 2.50: wrong.
    { active: 2, workPerHour: 0.2, bin: "up", call: "on_time", cap: 3 }, // Rises by 3.00: right.
    { active: 2.5, workPerHour: 0.2, bin: "flat", call: "on_time" }, // A flat arrow is not scored.
    { active: 3, workPerHour: 0.25, bin: "up", mode: "count_and_time" }, // No RTR on this card.
    { active: 3.5, workPerHour: 0.25, bin: "sharp_down" }, // Under 60 minutes left: not scored.
    { active: 4, workPerHour: 0.25, bin: "up", color: "done", reason: "done" },
  ];
  // Today's gates open at 2.00 hours.
  const today = picked.map((said) => row({ ...said, bin: said.active < 2 ? null : said.bin }));
  const rows = picked.map(row);
  const { kept, added } = splitByGate(today, rows);

  it("splits the reports by whether today's gates had opened, one for each step of hours", () => {
    expect(added).toEqual([1, 3]);
    expect(kept).toEqual([4, 5, 7]);
  });

  it("counts the arrows and the calls of each side", () => {
    expect(countGate(FINISHED, rows, added)).toEqual({
      reports: 2,
      sharp: 1,
      arrows: 2,
      arrowsRight: 0,
      onTime: 1,
      onTimeLanded: 1,
    });
    // Two say on time: the one under a cap of 3 did not land.
    expect(countGate(FINISHED, rows, kept)).toEqual({
      reports: 3,
      sharp: 1,
      arrows: 1,
      arrowsRight: 1,
      onTime: 2,
      onTimeLanded: 1,
    });
  });
});
