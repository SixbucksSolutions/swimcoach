// The decision of "How the numbers are picked": when a candidate clearly beats the number in force.
// Pure, and the same every run: each interval draws from its own generator with the one fixed seed.

import type { Kind } from "./model.ts";

const SEED = 85;
const RESAMPLES = 2000;
/** A 90% interval: 5% of the resampled means lie outside it at each end. */
const TAIL = 0.05;

type Half = "check" | "pick";

/** The candidate's score minus the number in force's, over milestones. Below 0 is better. */
interface Difference {
  readonly milestones: number;
  readonly base: number;
  readonly candidate: number;
  readonly mean: number;
  readonly low: number;
  readonly high: number;
}

/** Null where no milestone of that kind and half could be scored. */
type Evidence = Readonly<Record<Half, Readonly<Record<Kind, Difference | null>>>>;

interface Verdict {
  readonly step1: readonly Kind[];
  readonly step2: boolean;
  readonly step3: boolean;
  readonly beats: boolean;
}

/** Mulberry32: a small seeded generator of numbers from 0 up to 1. */
function generator(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d_2b_79_f5) % 2 ** 32;
    // biome-ignore-start lint/suspicious/noBitwiseOperators: The generator is defined in 32-bit operations.
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
    // biome-ignore-end lint/suspicious/noBitwiseOperators: The generator ends here.
  };
}

function meanOf(values: readonly number[]): number {
  return values.reduce((a, b) => a + b, 0) / values.length;
}

/** Compares paired per-milestone scores, resampling whole milestones. */
function compare(
  pairs: readonly { readonly base: number; readonly candidate: number }[],
): Difference | null {
  if (pairs.length === 0) {
    return null;
  }
  const gaps = pairs.map((p) => p.candidate - p.base);
  const random = generator(SEED);
  function draw(): number {
    return gaps[Math.floor(random() * gaps.length)] as number;
  }
  const means = Array.from({ length: RESAMPLES }, () =>
    meanOf(Array.from({ length: gaps.length }, draw)),
  ).toSorted((a, b) => a - b);
  const cut = Math.round(RESAMPLES * TAIL);
  return {
    milestones: pairs.length,
    base: meanOf(pairs.map((p) => p.base)),
    candidate: meanOf(pairs.map((p) => p.candidate)),
    mean: meanOf(gaps),
    low: means[cut] as number,
    high: means[RESAMPLES - 1 - cut] as number,
  };
}

const KINDS: readonly Kind[] = ["release", "turn"];

/**
 * The three steps. With no milestone to score, a kind cannot pass step 1, cannot show the gain step 3
 * asks of it, and cannot show harm. When both kinds pass step 1, step 3 asks both to be better on the
 * check half; `eitherWill` asks it of one, with no harm to the other, and only pick.ts's comparison of
 * readings uses it.
 */
function judge(evidence: Evidence, eitherWill = false): Verdict {
  function harmed(d: Difference | null): boolean {
    return d !== null && d.low > 0;
  }
  const step1 = KINDS.filter((k) => (evidence.pick[k]?.high ?? 0) < 0);
  const others = KINDS.filter((k) => !step1.includes(k));
  const step2 = step1.length > 0 && others.every((k) => !harmed(evidence.pick[k]));
  const better = step1.filter((k) => (evidence.check[k]?.mean ?? 0) < 0);
  const enough = eitherWill ? better.length > 0 : better.length === step1.length;
  const step3 =
    step1.length > 0 &&
    enough &&
    KINDS.filter((k) => !better.includes(k)).every((k) => !harmed(evidence.check[k]));
  return { step1, step2, step3, beats: step1.length > 0 && step2 && step3 };
}

/**
 * Picks among the candidates. Of those that clearly beat today's number the nearest to it is taken,
 * unless another of them clearly beats that one in turn. With none, today's number stays.
 * Candidates as near as each other are tried in the order given.
 */
function pick(
  todays: number,
  candidates: readonly number[],
  beats: (candidate: number, over: number) => boolean,
): number {
  // Rounded, so 0.2 and 0.4 are equally near 0.3 whatever floating point makes of them.
  function distance(c: number): number {
    return Math.round(Math.abs(c - todays) * 1e6);
  }
  const passing = candidates
    .filter((c) => c !== todays && beats(c, todays))
    .toSorted((a, b) => distance(a) - distance(b));
  let [chosen] = passing;
  if (chosen === undefined) {
    return todays;
  }
  for (const other of passing.slice(1)) {
    if (beats(other, chosen)) {
      chosen = other;
    }
  }
  return chosen;
}

export {
  compare,
  type Difference,
  type Evidence,
  generator,
  type Half,
  judge,
  pick,
  RESAMPLES,
  SEED,
  type Verdict,
};
