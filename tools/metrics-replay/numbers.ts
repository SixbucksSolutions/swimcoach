// The numbers the tool varies, and swimcoach's metric code with any of them changed.
//
// The math is the production code's, imported from src/. The numbers that are constants there (the
// call cutoffs, the arrow steps, the 4 samples) are varied around it, in metricsWith. With today's
// numbers metricsWith MUST equal computeMetrics exactly; test/rules.test.ts and pick.ts both check it.

import {
  type Call,
  type Metrics,
  type Sample,
  type StoredMilestone,
  THRESHOLDS,
  type Thresholds,
  type TrendBin,
} from "../../src/contract.ts";
import { computeMetrics } from "../../src/metrics/core.ts";

const SECONDS_PER_MINUTE = 60;
/** The server's MIN_SAMPLES_IN_SPAN. */
const PRODUCTION_SAMPLES = 4;

/** A look-back longer than any milestone: the comparison is always with its first sample. */
const WHOLE = 1_000_000;

/** The numbers the tool varies. Minutes are active or wall-clock minutes, as the rules say. */
interface Numbers {
  readonly lookBack: number;
  readonly onTime: number;
  readonly late: number;
  readonly stall: number;
  readonly history: number;
  readonly block: number;
  readonly samples: number;
  readonly plain: number;
  readonly sharp: number;
}

const TODAYS_NUMBERS: Numbers = {
  lookBack: THRESHOLDS.trend_minutes,
  onTime: 0.7,
  late: 0.3,
  stall: THRESHOLDS.stall_minutes,
  history: THRESHOLDS.min_history_minutes,
  block: THRESHOLDS.min_block_used,
  samples: PRODUCTION_SAMPLES,
  plain: 0.05,
  sharp: 0.2,
};

function thresholdsOf(n: Numbers): Thresholds {
  return {
    ...THRESHOLDS,
    trend_minutes: n.lookBack,
    min_history_minutes: n.history,
    min_block_used: n.block,
    stall_minutes: n.stall,
  };
}

/**
 * How many samples the trend rests on: from the comparison sample through the newest, both included.
 * 0 when no sample is old enough. The same choice as comparisonSample() in src/metrics/core.ts, which
 * is not exported: closest to the look-back, and the first wins a tie.
 */
function samplesInSpan(samples: readonly Sample[], n: Numbers): number {
  const newest = samples.at(-1);
  if (newest === undefined) {
    return 0;
  }
  const older = samples
    .slice(0, -1)
    .filter((s) => newest.at - s.at >= n.history * SECONDS_PER_MINUTE);
  const target = newest.at - n.lookBack * SECONDS_PER_MINUTE;
  let [base] = older;
  if (base === undefined) {
    return 0;
  }
  for (const s of older) {
    if (Math.abs(s.at - target) < Math.abs(base.at - target)) {
      base = s;
    }
  }
  const from = base.at;
  return samples.filter((s) => s.at >= from).length;
}

function callOf(chance: number, n: Numbers): Call {
  if (chance >= n.onTime) {
    return "on_time";
  }
  if (chance <= n.late) {
    return "running_late";
  }
  return "toss_up";
}

function binOf(delta: number, n: Numbers): TrendBin {
  if (delta >= n.sharp) {
    return "sharp_up";
  }
  if (delta >= n.plain) {
    return "up";
  }
  if (delta <= -n.sharp) {
    return "sharp_down";
  }
  if (delta <= -n.plain) {
    return "down";
  }
  return "flat";
}

/**
 * computeMetrics with any of the numbers changed.
 *
 * The 4-sample gate is taken over from the production code: copies of the newest sample go in until
 * that gate always passes, and samplesInSpan applies the number asked for. A copy is 0 minutes old, so
 * the history gate, which is never 0, keeps it from being the comparison sample, and no other result
 * reads it.
 */
function metricsWith(
  m: StoredMilestone,
  samples: readonly Sample[],
  now: number,
  n: Numbers,
): Metrics {
  if (n.history <= 0) {
    throw new Error("The history gate MUST be above 0.");
  }
  const newest = samples.at(-1);
  let padded = samples;
  if (newest !== undefined) {
    padded = [...samples, ...Array.from({ length: PRODUCTION_SAMPLES }, () => newest)];
  }
  if (samplesInSpan(samples, n) < n.samples) {
    padded = []; // No samples is too early, whatever the thresholds.
  }
  const metrics = computeMetrics(m, padded, now, thresholdsOf(n));
  if (metrics.trend === null || metrics.chance_on_time === null) {
    return metrics;
  }
  return {
    ...metrics,
    trend_bin: binOf(metrics.trend.delta, n),
    call: callOf(metrics.chance_on_time, n),
  };
}

export { metricsWith, type Numbers, samplesInSpan, TODAYS_NUMBERS, thresholdsOf, WHOLE };
