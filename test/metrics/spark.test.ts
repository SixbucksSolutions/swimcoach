// MVP-04 A: the spark, contract/api.md 6.9.

import { describe, expect, it } from "vitest";
import type { Sample } from "../../src/contract.ts";
import { sparkOf } from "../../src/metrics/verdict.ts";

const START = 1_800_000_000;
const STEP_SECONDS = 600;
const MAX_POINTS = 159;
/** samplesOf() reports 2 hours, so this cap puts the clock at 0.5. */
const CAP = 4;

function samplesOf(n: number): Sample[] {
  return Array.from({ length: n }, (_, i) => ({
    at: START + i * STEP_SECONDS,
    active_hours: 2,
    finished: 1,
    total: 3,
    needs_terry: 0,
  }));
}

/** Every n from 1 to 1000 that breaks a spark rule; empty when none does. */
function brokenCounts(): number[] {
  return Array.from({ length: 1000 }, (_, i) => i + 1).filter((n) => {
    const spark = sparkOf(samplesOf(n), CAP);
    return (
      spark.length > MAX_POINTS ||
      spark[0]?.[0] !== START ||
      spark.at(-1)?.[0] !== START + (n - 1) * STEP_SECONDS
    );
  });
}

describe("spark, api.md 6.9", () => {
  it("is empty with no samples", () => {
    expect(sparkOf([], CAP)).toEqual([]);
  });

  it("holds the one sample there is", () => {
    expect(sparkOf(samplesOf(1), CAP)).toEqual([[START, 0.6667]]);
  });

  it("rounds the time to a second and the RTR to 4 places", () => {
    const [s] = samplesOf(1);
    expect(sparkOf([{ ...(s as Sample), at: START + 0.4 }], 2)).toEqual([[START, 0.3333]]);
  });

  it("reads every point against the cap now in force, without the cards waiting on Terry", () => {
    const [s] = samplesOf(1);
    const held = { ...(s as Sample), total: 4, needs_terry: 2 };
    // 1 of the 2 that count, over 2 of 8 hours.
    expect(sparkOf([held], 8)).toEqual([[START, 2]]);
  });

  it("skips an old sample with nothing left to count", () => {
    const [s] = samplesOf(1);
    const held = { ...(s as Sample), finished: 0, total: 1, needs_terry: 1 };
    expect(sparkOf([held, s as Sample], CAP)).toEqual([[START, 0.6667]]);
  });

  it("keeps every sample up to 159", () => {
    expect(sparkOf(samplesOf(MAX_POINTS), CAP)).toHaveLength(MAX_POINTS);
  });

  it("thins 160 samples to every second one of the first 159, then the newest", () => {
    const times = sparkOf(samplesOf(160), CAP).map(([at]) => at);
    const everySecond = Array.from({ length: 80 }, (_, i) => START + 2 * i * STEP_SECONDS);
    expect(times).toEqual([...everySecond, START + 159 * STEP_SECONDS]);
  });

  it("thins 240 samples to every third one of the first 239, then the newest", () => {
    expect(sparkOf(samplesOf(240), CAP)).toHaveLength(81);
  });

  it("never exceeds 159 points, and starts with the first sample and ends with the newest", () => {
    expect(brokenCounts()).toEqual([]);
  });
});
