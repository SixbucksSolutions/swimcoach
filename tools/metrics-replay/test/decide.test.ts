import { describe, expect, it } from "vitest";
import { compare, type Difference, type Evidence, generator, judge, pick } from "../decide.ts";

/** An interval around its middle. */
function gap(low: number, high: number): Difference {
  const mean = (low + high) / 2;
  return { milestones: 10, base: 0.5, candidate: 0.5 + mean, mean, low, high };
}

const BETTER = gap(-0.3, -0.1);
const UNCLEAR = gap(-0.2, 0.1);
const LEANS_WORSE = gap(-0.1, 0.2);
const WORSE = gap(0.1, 0.3);

/** Pick releases, pick turns, check releases, check turns. */
function evidence(...d: readonly (Difference | null)[]): Evidence {
  const [a = null, b = null, c = null, e = null] = d;
  return { pick: { release: a, turn: b }, check: { release: c, turn: e } };
}

describe("clearly beats", () => {
  it("needs a gain for one kind, no harm to the other, and the same on the check half", () => {
    expect(judge(evidence(BETTER, UNCLEAR, UNCLEAR, LEANS_WORSE))).toEqual({
      step1: ["release"],
      step2: true,
      step3: true,
      beats: true,
    });
  });

  it("fails at each step in turn", () => {
    // Step 1: the interval reaches 0 for both kinds.
    expect(judge(evidence(UNCLEAR, UNCLEAR, BETTER, BETTER)).step1).toEqual([]);
    expect(judge(evidence(UNCLEAR, UNCLEAR, BETTER, BETTER)).beats).toBe(false);
    // Step 2: turns gain and releases are harmed.
    expect(judge(evidence(WORSE, BETTER, BETTER, BETTER))).toMatchObject({ step2: false });
    // Step 3: the gain is gone on the check half, or the other kind is harmed there.
    expect(judge(evidence(BETTER, UNCLEAR, LEANS_WORSE, BETTER))).toMatchObject({ step3: false });
    expect(judge(evidence(BETTER, UNCLEAR, BETTER, WORSE))).toMatchObject({ step3: false });
  });

  it("asks both kinds for the gain on the check half when both passed step 1", () => {
    const both = evidence(BETTER, BETTER, BETTER, LEANS_WORSE);
    expect(judge(both).beats).toBe(false);
    expect(judge(both, true).beats).toBe(true);
    expect(judge(evidence(BETTER, BETTER, BETTER, WORSE), true).beats).toBe(false);
  });

  it("takes nothing to score as no gain and no harm", () => {
    expect(judge(evidence(null, null, null, null)).beats).toBe(false);
    expect(judge(evidence(BETTER, null, BETTER, null)).beats).toBe(true);
    expect(judge(evidence(BETTER, null, null, null)).beats).toBe(false);
  });
});

/** A `beats` that knows only the pairs listed, each as "candidate over other". */
function knows(...pairs: readonly string[]): (candidate: number, over: number) => boolean {
  return (candidate, over) => pairs.includes(`${candidate} over ${over}`);
}

describe("the pick", () => {
  it("keeps today's number when nothing clearly beats it", () => {
    expect(pick(60, [60, 120, 240], knows("240 over 120"))).toBe(60);
  });

  it("takes the nearest of those that do", () => {
    expect(pick(60, [60, 120, 240], knows("120 over 60", "240 over 60"))).toBe(120);
    expect(pick(0.3, [0.1, 0.2, 0.4], knows("0.1 over 0.3", "0.2 over 0.3"))).toBe(0.2);
  });

  it("moves on only to one that clearly beats the nearest in turn", () => {
    const beats = knows("120 over 60", "240 over 60", "240 over 120");
    expect(pick(60, [60, 120, 240], beats)).toBe(240);
    // 240 beats 120 but not today's number, so it was never in the running.
    expect(pick(60, [60, 120, 240], knows("120 over 60", "240 over 120"))).toBe(120);
  });
});

describe("the interval", () => {
  it("is the gap itself when every milestone has the same one", () => {
    const found = compare([
      { base: 0.5, candidate: 0.25 },
      { base: 0.75, candidate: 0.5 },
    ]);
    expect(found).toEqual({
      milestones: 2,
      base: 0.625,
      candidate: 0.375,
      mean: -0.25,
      low: -0.25,
      high: -0.25,
    });
  });

  it("covers the draws of two milestones", () => {
    // Gaps of 0 and 1. A resample of two has mean 0, 0.5 or 1 with chances 1/4, 1/2 and 1/4, so both
    // 5% tails lie inside the outer values.
    const found = compare([
      { base: 0, candidate: 0 },
      { base: 0, candidate: 1 },
    ]);
    expect([found?.low, found?.mean, found?.high]).toEqual([0, 0.5, 1]);
  });

  it("is the same every run, and null with nothing to compare", () => {
    const pairs = [0.1, -0.4, 0.2, -0.3, 0.05].map((candidate) => ({ base: 0, candidate }));
    expect(compare(pairs)).toEqual(compare(pairs));
    expect(compare([])).toBeNull();
  });

  it("draws from a generator that repeats for a seed and differs between seeds", () => {
    function draw(seed: number): number[] {
      const next = generator(seed);
      return [next(), next(), next()];
    }
    expect(draw(85)).toEqual(draw(85));
    expect(draw(85)).not.toEqual(draw(86));
    expect(draw(85).every((n) => n >= 0 && n < 1)).toBe(true);
  });
});
