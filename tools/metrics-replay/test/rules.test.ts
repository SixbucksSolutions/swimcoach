import { describe, expect, it } from "vitest";
import { THRESHOLDS } from "../../../src/contract.ts";
import { metricsOf } from "../../../src/metrics/core.ts";
import type { ReplayReport } from "../model.ts";
import { metricsWith, type Numbers, samplesInSpan, TODAYS_NUMBERS, WHOLE } from "../numbers.ts";
import { expectSameRows, runProduction } from "../production.ts";
import { DECIDED_RULES, type Rules, runMilestone, TODAYS_RULES } from "../rules.ts";
import { lanes, milestone, minute } from "./made-up.ts";

// Four cards, cap 4 hours, a report every 15 active minutes with no pause. The first card lands at
// 1.00 active hours and the second at 2.00.
const STEADY: readonly ReplayReport[] = [1, 2, 3, 4, 5, 6, 7, 8].map((quarter) => {
  const landedCards = Math.floor(quarter / 4);
  return {
    at: minute(quarter * 15),
    active: quarter / 4,
    cap: 4,
    lanes: lanes(3 - landedCards, 1, 0, landedCards),
  };
});

function last(reports: readonly ReplayReport[], rules: Rules, numbers: Partial<Numbers> = {}) {
  const row = runMilestone(milestone(reports), rules, { ...TODAYS_NUMBERS, ...numbers }).at(-1);
  if (row === undefined) {
    throw new Error("No reports.");
  }
  return row;
}

// At 2.00 hours: work 2/4 over clock 2/4, so RTR is 1.00. An hour back, at 1.00, it was 1/4 over 1/4,
// also 1.00, so the arrow is flat. One card landed in the last quarter of the block, 2 are to go and
// half the block is left. The chance is negative binomial with r = 1 + 0.5 and
// p = 0.25 / (0.25 + 0.5) = 1/3: none lands with p^1.5 = 0.19245, exactly one with
// 1.5 x 2/3 x 0.19245 = 0.19245, so both land with 1 - 0.38490 = 0.61510.
const STEADY_CHANCE = 1 - 2 * (1 / 3) ** 1.5;

describe("a steady milestone", () => {
  it("reads the same under both rules, a toss-up", () => {
    for (const rules of [TODAYS_RULES, DECIDED_RULES]) {
      const { metrics, verdict, workPerHour } = last(STEADY, rules);
      expect(metrics.rtr).toBe(1);
      expect(metrics.trend_bin).toBe("flat");
      expect(metrics.chance_on_time).toBeCloseTo(STEADY_CHANCE, 12);
      expect([verdict.color, verdict.reason]).toEqual(["yellow", "toss_up"]);
      expect(workPerHour).toBe(0.25);
    }
  });

  it("changes its call with the cutoffs, and only its call", () => {
    // 0.615 is at or above 0.6, and at or below 0.65.
    expect(last(STEADY, DECIDED_RULES, { onTime: 0.6 }).verdict.reason).toBe("on_time");
    expect(last(STEADY, DECIDED_RULES, { late: 0.65 }).verdict.reason).toBe("running_late");
    expect(last(STEADY, DECIDED_RULES, { late: 0.65 }).metrics.chance_on_time).toBeCloseTo(
      STEADY_CHANCE,
      12,
    );
  });
});

describe("a pause", () => {
  // The steady milestone, then 2 hours with nothing In Progress: reports every 10 minutes at 2.00.
  const pausedReports = Array.from({ length: 12 }, (_, i) => ({
    ...(STEADY.at(-1) as ReplayReport),
    at: minute(130 + i * 10),
  }));
  const paused = [...STEADY, ...pausedReports];

  it("reads Running late today, because the clock did not move in the look-back", () => {
    const { metrics, verdict } = last(paused, TODAYS_RULES);
    expect(metrics.trend?.pace).toBeNull();
    expect(metrics.chance_on_time).toBe(0);
    expect(verdict.reason).toBe("running_late");
  });

  it("holds the same chance and arrow in active time", () => {
    // Thirteen samples share the moment 2.00 hours. The comparison is still the one at 1.00.
    const { metrics, verdict } = last(paused, DECIDED_RULES);
    expect(metrics.chance_on_time).toBeCloseTo(STEADY_CHANCE, 12);
    expect(metrics.trend?.delta).toBe(0);
    expect(verdict.reason).toBe("toss_up");
    expect(verdict.stalled).toBe(false);
  });

  it("counts every paused report toward the samples gate unless told to keep one", () => {
    // In the last 60 active minutes: 1.00, 1.25, 1.50, 1.75 and 2.00 are 5 samples, and the 12 paused
    // ones make 17. Kept once they are 5 again, so a gate of 6 tells the two apart.
    expect(last(paused, DECIDED_RULES, { samples: 6 }).metrics.too_early).toBe(false);
    const once = { ...DECIDED_RULES, pausedSamplesOnce: true };
    expect(last(paused, once, { samples: 5 }).metrics.too_early).toBe(false);
    expect(last(paused, once, { samples: 6 }).metrics.too_early).toBe(true);
  });
});

describe("a cap raised while it runs", () => {
  // The steady milestone, but the report at 2.00 hours comes under a cap of 8.
  const raised = STEADY.map((r, i) => (i === 7 ? { ...r, cap: 8 } : r));

  it("turns today's clock back, which gives no chance at all", () => {
    // An hour back the clock was 1/4; now it is 2/8, the same, so the span is 0.
    expect(last(raised, TODAYS_RULES).metrics.chance_on_time).toBe(0);
  });

  it("reads every sample against the cap in force under the decided rules", () => {
    // An hour back is 1/8 and now is 2/8. RTR is (2/4)/(2/8) = 2 and was (1/4)/(1/8) = 2: flat.
    // p = 0.125 / (0.125 + 0.75) = 1/7, so the chance is 1 - p^1.5 x (1 + 1.5 x 6/7) = 0.87658.
    const { metrics, verdict } = last(raised, DECIDED_RULES);
    expect(metrics.rtr).toBe(2);
    expect(metrics.trend?.delta).toBe(0);
    expect(metrics.chance_on_time).toBeCloseTo(1 - (1 / 7) ** 1.5 * (1 + (1.5 * 6) / 7), 12);
    expect(verdict.reason).toBe("on_time");
  });
});

describe("a card in Needs Terry", () => {
  // At 2.00 hours of 4, two of four cards are finished and one waits on Terry.
  const waiting = STEADY.map((r, i) => (i === 7 ? { ...r, lanes: lanes(0, 1, 1, 2) } : r));

  it("is left out of RTR, and the card is red either way", () => {
    // Today RTR is (2/4)/(2/4) = 1. Left out, it is (2/3)/(2/4) = 4/3.
    const today = last(waiting, TODAYS_RULES);
    const decided = last(waiting, DECIDED_RULES);
    expect(today.metrics.rtr).toBe(1);
    expect(decided.metrics.rtr).toBeCloseTo(4 / 3, 12);
    expect(decided.workPerHour).toBeCloseTo(1 / 3, 12);
    expect([today.verdict.reason, decided.verdict.reason]).toEqual(["needs_terry", "needs_terry"]);
  });

  it("never makes the milestone done because everything else is", () => {
    const allButOne = STEADY.map((r, i) => (i === 7 ? { ...r, lanes: lanes(0, 0, 1, 3) } : r));
    const { metrics, verdict } = last(allButOne, DECIDED_RULES);
    expect(metrics.work).toBe(1);
    expect([verdict.color, verdict.mode]).toEqual(["red", "ratio"]);
  });
});

describe("the stall timer", () => {
  // Cards move at 1.00 hours and not again. The clock then runs to 1.75, pauses 2 hours, and goes on.
  const still = STEADY.slice(0, 7);
  const later = { ...(still.at(-1) as ReplayReport), at: minute(105 + 120) };
  const on = { ...later, at: minute(105 + 120 + 1), active: 1.77 };

  it("is over 45 active minutes only once the clock has run that long", () => {
    // From 1.00 to 1.75 is 45 minutes exactly, which is not over 45. At 1.77 it is 46.2.
    expect(last([...still, later], TODAYS_RULES).verdict.stalled).toBe(true);
    expect(last([...still, later], DECIDED_RULES).verdict.stalled).toBe(false);
    expect(last([...still, later, on], DECIDED_RULES).verdict.stalled).toBe(true);
    expect(last([...still, later, on], DECIDED_RULES, { stall: 60 }).verdict.stalled).toBe(false);
  });
});

describe("hours that start again", () => {
  it("drop the history under the decided rules, so active time runs forward", () => {
    // The steady milestone reaches 2.00 hours and is then restarted: 0.25, 0.50, 0.75 and 1.00. At
    // 1.00 of 4 hours the only older sample at least 45 minutes back is the restart's own 0.25.
    const again = [1, 2, 3, 4].map((q) => ({
      at: minute(120 + q * 15),
      active: q / 4,
      cap: 4,
      lanes: lanes(1, 1, 0, 2),
    }));
    const { metrics } = last([...STEADY, ...again], DECIDED_RULES);
    expect(metrics.trend?.minutes).toBe(45);
    expect(metrics.trend?.recent_done).toBe(0);
  });
});

describe("the server's own code, against the decided rules", () => {
  // Every turn at once: the steady milestone, a two-hour pause, a raised cap, a card that waits on
  // Terry and then all of them, and hours that start again.
  function at(i: number): number {
    return minute(120 + i * 15);
  }
  const end = STEADY.at(-1) as ReplayReport;
  const all: readonly ReplayReport[] = [
    ...STEADY,
    ...Array.from({ length: 8 }, (_, i) => ({ ...end, at: at(i + 1) })),
    { at: at(9), active: 2.25, cap: 8, lanes: lanes(1, 1, 0, 2) },
    { at: at(10), active: 2.5, cap: 8, lanes: lanes(0, 1, 1, 2) },
    { at: at(11), active: 2.75, cap: 8, lanes: lanes(0, 0, 4, 0) },
    ...[1, 2, 3, 4, 5].map((q) => ({
      at: at(11 + q),
      active: q / 4,
      cap: 8,
      lanes: lanes(1, 1, 1, 1),
    })),
  ];
  const some = milestone(all);
  const decided = runMilestone(some, DECIDED_RULES, TODAYS_NUMBERS);

  it("gives the same metrics and verdict on every report", () => {
    const production = runProduction(some);
    expect(() => expectSameRows(some, production, decided)).not.toThrow();
    expect(production.map((r) => r.workPerHour)).toEqual(decided.map((r) => r.workPerHour));
    expect(new Set(production.map((r) => r.verdict.reason)).size).toBeGreaterThan(2);
  });

  it("is told apart from the rules before, so the check can fail", () => {
    const today = runMilestone(some, TODAYS_RULES, TODAYS_NUMBERS);
    expect(() => expectSameRows(some, runProduction(some), today)).toThrow("differs");
    expect(() => expectSameRows(some, runProduction(some), decided.slice(0, 1))).toThrow();
  });
});

describe("the variation layer", () => {
  const newest = { finished: 2, total: 4, active_hours: 2, cap_hours: 4 };
  const samples = STEADY.map((r) => ({
    at: r.at,
    work: r.lanes.ready_for_review / 4,
    clock: r.active / 4,
    finished: r.lanes.ready_for_review,
    total: 4,
  }));

  it("equals the production code at today's numbers, at every length of history", () => {
    for (let n = 0; n <= samples.length; n += 1) {
      const some = samples.slice(0, n);
      expect(metricsWith(newest, some, TODAYS_NUMBERS)).toStrictEqual(
        metricsOf(newest, some, THRESHOLDS),
      );
    }
  });

  it("applies the samples gate it is given", () => {
    // The look-back of 60 minutes reaches the sample at 60: 60, 75, 90, 105 and 120 are 5 samples.
    expect(samplesInSpan(samples, TODAYS_NUMBERS)).toBe(5);
    function tooEarly(n: number): boolean {
      return metricsWith(newest, samples, { ...TODAYS_NUMBERS, samples: n }).too_early;
    }
    expect([2, 4, 5, 6].map(tooEarly)).toEqual([false, false, false, true]);
    // Two samples an hour apart: production always refuses them, and a gate of 2 lets them through.
    const two = [samples[3], samples[7]].filter((s) => s !== undefined);
    function read(n: number) {
      return metricsWith(newest, two, { ...TODAYS_NUMBERS, samples: n }).chance_on_time;
    }
    expect(read(4)).toBeNull();
    expect(read(2)).toBeCloseTo(STEADY_CHANCE, 12);
  });

  it("compares with the first sample when the look-back is the whole milestone", () => {
    const { trend } = metricsWith(newest, samples, {
      ...TODAYS_NUMBERS,
      lookBack: WHOLE,
    });
    expect(trend?.minutes).toBe(105);
  });

  it("moves the arrow's steps", () => {
    // From 1.50 hours (1/4 over 1.5/4, RTR 0.667) to 2.00 (RTR 1.00) is +0.333, over a 30-minute
    // look-back with 30 minutes of history.
    function bin(plain: number, sharp: number) {
      return metricsWith(newest, samples, {
        ...TODAYS_NUMBERS,
        lookBack: 30,
        history: 30,
        samples: 2,
        plain,
        sharp,
      }).trend_bin;
    }
    expect([bin(0.05, 0.2), bin(0.05, 0.4), bin(0.35, 0.5)]).toEqual(["sharp_up", "up", "flat"]);
  });
});
