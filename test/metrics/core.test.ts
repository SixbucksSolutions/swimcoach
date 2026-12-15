// MVP-04 A: edge cases of computeMetrics (contract/api.md 6.3) that no golden fixture reaches.

import { describe, expect, it } from "vitest";
import {
  type Lanes,
  type Metrics,
  type Sample,
  type StoredMilestone,
  THRESHOLDS,
} from "../../src/contract.ts";
import {
  callOf,
  computeMetrics,
  metricsOf,
  type Reading,
  trendBinOf,
} from "../../src/metrics/core.ts";

const START = 1_800_000_000;

const LANES: Lanes = {
  ready_for_work: 3,
  in_progress: 1,
  needs_terry: 0,
  ready_for_review: 2,
  completed: 0,
};

/** `minutes` are active minutes and `clock` is the share of the cap used, so the two are apart here. */
type Point = readonly [minutes: number, finished: number, clock: number];

/** Enough history, enough samples and enough of the block used: a trend is produced. */
const GOOD: readonly Point[] = [
  [0, 0, 0.05],
  [20, 1, 0.12],
  [40, 1, 0.2],
  [60, 2, 0.3],
];

function milestoneOf(overrides: Partial<StoredMilestone>): StoredMilestone {
  return {
    project: "FGA",
    milestone: "T04",
    agent: "claude",
    active_hours: 2,
    cap_hours: 4,
    lanes: LANES,
    reported_needs_me: null,
    first_report_at: START,
    updated_at: START,
    last_move_at: START,
    last_move_active_hours: 2,
    history_from: null,
    ...overrides,
  };
}

/** One reading per point, total 6. */
function seriesOf(points: readonly Point[]): Reading[] {
  return points.map(([minutes, finished, clock]) => ({
    at: minutes * 60,
    work: finished / 6,
    clock,
    finished,
    total: 6,
  }));
}

/** GOOD with its newest sample moved to `minutes` after the first. */
function goodEndingAt(minutes: number): Point[] {
  return [...GOOD.slice(0, -1), [minutes, 2, 0.3]];
}

function metricsAfter(points: readonly Point[], capHours = 4): Metrics {
  return metricsOf(
    { finished: 2, total: 6, active_hours: 2, cap_hours: capHours },
    seriesOf(points),
    THRESHOLDS,
  );
}

/** The metrics of a milestone whose samples are `[active_hours, finished, needs_terry]`, total 6. */
function storedMetrics(
  samples: readonly (readonly [number, number, number])[],
  m: Partial<StoredMilestone> = {},
): Metrics {
  const stored = samples.map(
    ([activeHours, finished, needsTerry], i): Sample => ({
      at: START + i,
      active_hours: activeHours,
      finished,
      total: 6,
      needs_terry: needsTerry,
    }),
  );
  return computeMetrics(milestoneOf(m), stored, START, THRESHOLDS);
}

describe("work, clock and RTR, api.md 6.3", () => {
  it("come from the stored milestone", () => {
    const m = storedMetrics([]);
    expect([m.work, m.clock, m.rtr]).toEqual([2 / 6, 0.5, 2 / 6 / 0.5]);
  });

  it("give null work and RTR when total is 0", () => {
    const empty: Lanes = { ...LANES, ready_for_work: 0, in_progress: 0, ready_for_review: 0 };
    const m = storedMetrics([], { lanes: empty });
    expect([m.work, m.rtr, m.too_early]).toEqual([null, null, true]);
  });

  it("give null RTR when clock is 0", () => {
    expect(storedMetrics([], { active_hours: 0 }).rtr).toBeNull();
  });

  it("let clock exceed 1", () => {
    expect(storedMetrics([], { active_hours: 5 }).clock).toBe(1.25);
  });

  it("leave out the cards waiting on Terry", () => {
    // 2 finished, 3 waiting, 1 to do: 2 of the 3 that count, over half the cap.
    const m = storedMetrics([], { lanes: { ...LANES, ready_for_work: 0, needs_terry: 3 } });
    expect([m.work, m.rtr]).toEqual([2 / 3, 2 / 3 / 0.5]);
  });

  it("give null work and RTR when every card waits on Terry", () => {
    const waiting: Lanes = { ...LANES, ready_for_work: 0, in_progress: 0, ready_for_review: 0 };
    const m = storedMetrics([], { lanes: { ...waiting, needs_terry: 6 } });
    expect([m.work, m.rtr, m.clock]).toEqual([null, null, 0.5]);
  });
});

describe("how a stored sample is read, api.md 6.3", () => {
  const steady: readonly (readonly [number, number, number])[] = [
    [1, 1, 0],
    [1.25, 1, 0],
    [1.5, 1, 0],
    [1.75, 1, 0],
    [2, 2, 0],
  ];

  it("times it by its active hours, though these five arrived a second apart", () => {
    expect(storedMetrics(steady).trend?.minutes).toBe(60);
  });

  it("reads its clock against the cap now in force", () => {
    // One card in the last hour. Over 4 hours that hour is 1/4 of the cap, over 8 it is 1/8.
    expect(storedMetrics(steady).trend?.pace).toBeCloseTo(1 / 6 / (1 / 4), 12);
    expect(storedMetrics(steady, { cap_hours: 8 }).trend?.pace).toBeCloseTo(1 / 6 / (1 / 8), 12);
  });

  it("leaves out the cards that waited on Terry then, not now", () => {
    const held = [...steady.slice(0, -1), [2, 2, 1] as const];
    const m = storedMetrics(held);
    expect(m.trend?.to_go).toBe(3);
    expect(m.trend?.delta).toBeCloseTo(2 / 5 / 0.5 - 1 / 6 / 0.25, 12);
  });

  it("skips an old sample with nothing left to count", () => {
    const old = [[0.5, 0, 6], ...steady] as const;
    expect(storedMetrics(old)).toEqual(storedMetrics(steady));
  });

  it("reads nothing from before the hours last went down", () => {
    expect(storedMetrics(steady, { history_from: START }).too_early).toBe(false);
    expect(storedMetrics(steady, { history_from: START + 1 }).trend?.minutes).toBe(45);
    expect(storedMetrics(steady, { history_from: START + 2 }).too_early).toBe(true);
  });

  it("passes the history gate at exactly 45 active minutes, whatever the decimals", () => {
    // 1.15 - 0.4 is 0.7499999999999999 in binary, and 45 minutes in whole seconds.
    expect(1.15 - 0.4).toBeLessThan(0.75);
    const edge = [
      [0.4, 1, 0],
      [0.6, 1, 0],
      [0.8, 1, 0],
      [1.15, 2, 0],
    ] as const;
    expect(storedMetrics(edge, { active_hours: 1.15 }).trend?.minutes).toBe(45);
  });
});

describe("the too-early gates, concept.md 4.6", () => {
  it("pass for a good series", () => {
    const m = metricsAfter(GOOD);
    expect([m.too_early, m.trend?.minutes, m.trend?.recent_done, m.trend?.to_go]).toEqual([
      false,
      60,
      2,
      4,
    ]);
  });

  it("hold back everything with fewer than two samples", () => {
    const m = metricsAfter([[0, 1, 0.3]]);
    const held = [m.trend, m.trend_bin, m.projection_hours, m.chance_on_time, m.call];
    expect([m.too_early, ...held]).toEqual([true, null, null, null, null, null]);
  });

  it("hold back with no sample 45 minutes older than the newest", () => {
    const short: Point[] = [
      [0, 0, 0.2],
      [10, 1, 0.22],
      [20, 1, 0.25],
      [44, 2, 0.3],
    ];
    expect(metricsAfter(short).too_early).toBe(true);
  });

  it("hold back under 15% of the block used", () => {
    const early: Point[] = [
      [0, 0, 0.02],
      [20, 1, 0.05],
      [40, 1, 0.08],
      [60, 2, 0.14],
    ];
    expect(metricsAfter(early).too_early).toBe(true);
  });

  it("hold back with fewer than 4 samples from the comparison sample on", () => {
    const sparse: Point[] = [
      [0, 0, 0.05],
      [30, 1, 0.2],
      [60, 2, 0.3],
    ];
    expect(metricsAfter(sparse).too_early).toBe(true);
  });
});

describe("the trend fields, prototype trend_of()", () => {
  it("round minutes as Python's round() does: an exact half goes to the even neighbor", () => {
    const half = metricsAfter(goodEndingAt(60.5)).trend?.minutes;
    const odd = metricsAfter(goodEndingAt(61.5)).trend?.minutes;
    expect([half, odd]).toEqual([60, 62]);
  });

  it("give null pace, proj, finish and projection when the clock did not move", () => {
    const still: Point[] = [
      [0, 0, 0.3],
      [20, 1, 0.3],
      [40, 1, 0.3],
      [60, 2, 0.3],
    ];
    const m = metricsAfter(still);
    const landing = [m.trend?.pace, m.trend?.proj, m.trend?.finish, m.projection_hours];
    expect([m.too_early, ...landing]).toEqual([false, null, null, null, null]);
  });

  it("land the projection at finish times cap_hours", () => {
    const m = metricsAfter(GOOD);
    expect(m.projection_hours).toBe((m.trend?.finish ?? Number.NaN) * 4);
  });
});

describe("trend bins and the call, concept.md 4.2 and 4.5", () => {
  it("bin inclusively at +-0.05 and +-0.20", () => {
    const deltas = [0.2, 0.19, 0.05, 0.04, 0, -0.04, -0.05, -0.19, -0.2];
    expect(deltas.map(trendBinOf)).toEqual([
      "sharp_up",
      "up",
      "up",
      "flat",
      "flat",
      "flat",
      "down",
      "down",
      "sharp_down",
    ]);
  });

  it("call inclusively at 0.70 and 0.30", () => {
    expect([1, 0.7, 0.69, 0.31, 0.3, 0].map(callOf)).toEqual([
      "on_time",
      "on_time",
      "toss_up",
      "toss_up",
      "running_late",
      "running_late",
    ]);
  });
});
