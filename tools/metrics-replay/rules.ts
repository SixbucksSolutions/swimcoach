// Runs replayed reports through swimcoach's own ingest and metric code, under today's rules or the
// ones Terry decided on 2026-12-15, with any of the numbers changed.
//
// The math is the production code's, imported from src/. The numbers that are constants there (the
// call cutoffs, the arrow steps, the 4 samples) are varied around it, in metricsWith. With today's
// numbers metricsWith MUST equal computeMetrics exactly; test/rules.test.ts and pick.ts both check it.

import {
  type Call,
  type CardVerdict,
  type Lanes,
  type Metrics,
  type Sample,
  type StoredMilestone,
  THRESHOLDS,
  type Thresholds,
  type TrendBin,
} from "../../src/contract.ts";
import { planReport } from "../../src/ingest/plan.ts";
import { computeMetrics, finishedOf, totalOf } from "../../src/metrics/core.ts";
import { cardVerdict } from "../../src/metrics/verdict.ts";
import type { Milestone, ReplayReport } from "./model.ts";

const SECONDS_PER_MINUTE = 60;
const SECONDS_PER_HOUR = 3600;
/** The server's MIN_SAMPLES_IN_SPAN. */
const PRODUCTION_SAMPLES = 4;

/** A look-back longer than any milestone: the comparison is always with its first sample. */
export const WHOLE = 1_000_000;

/** The numbers the tool varies. Minutes are active or wall-clock minutes, as the rules say. */
export interface Numbers {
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

export const TODAYS_NUMBERS: Numbers = {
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

/** Which of Terry's decisions are in force. */
export interface Rules {
  /** Trend, pace and chance look back over active time, not wall-clock time. */
  readonly paceInActiveTime: boolean;
  /** The stall timer runs in active time. */
  readonly stallInActiveTime: boolean;
  /** Needs Terry cards are left out of RTR. The card stays red, and is never done because of it. */
  readonly needsTerryLeftOut: boolean;
  /** Every sample's clock is read against the cap in force now, not the cap when it was stored. */
  readonly capInForce: boolean;
  /**
   * Reports sent while the active clock stood still share one moment in active time. True keeps only
   * the newest of them; false keeps them all, as the server stores them, and each counts toward the
   * samples gate. Terry's decisions do not settle it, so pick.ts shows both.
   */
  readonly pausedSamplesOnce: boolean;
}

export const TODAYS_RULES: Rules = {
  paceInActiveTime: false,
  stallInActiveTime: false,
  needsTerryLeftOut: false,
  capInForce: false,
  pausedSamplesOnce: false,
};

/** Finding 1's first table: only pace moves to active time. */
export const ACTIVE_PACE_ONLY: Rules = { ...TODAYS_RULES, paceInActiveTime: true };

export const DECIDED_RULES: Rules = {
  paceInActiveTime: true,
  stallInActiveTime: true,
  needsTerryLeftOut: true,
  capInForce: true,
  pausedSamplesOnce: false,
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
export function samplesInSpan(samples: readonly Sample[], n: Numbers): number {
  const newest = samples.at(-1);
  if (newest === undefined) {
    return 0;
  }
  const older = samples
    .slice(0, -1)
    .filter((s) => newest.at - s.at >= n.history * SECONDS_PER_MINUTE);
  const distance = (s: Sample): number =>
    Math.abs(newest.at - s.at - n.lookBack * SECONDS_PER_MINUTE);
  let base = older[0];
  if (base === undefined) {
    return 0;
  }
  for (const s of older) {
    if (distance(s) < distance(base)) {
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
export function metricsWith(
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

/** One report, and what the card says from it. */
export interface Row {
  readonly report: ReplayReport;
  readonly metrics: Metrics;
  /** The verdict at the moment of the report. */
  readonly verdict: CardVerdict;
  /** The verdict at a later moment, with no newer report. */
  readonly verdictAt: (now: number) => CardVerdict;
  /** Work done per active hour, as these rules count cards: RTR divided by the cap. */
  readonly workPerHour: number | null;
}

interface Kept {
  readonly active: number;
  readonly sample: Sample;
}

/** Active hours as whole seconds: hours come rounded to 0.01, which is exactly 36 seconds. */
function activeSeconds(hours: number): number {
  return Math.round(hours * SECONDS_PER_HOUR);
}

/** The sample as the rules read it when `cap` is in force. */
function readSample(kept: Kept, rules: Rules, cap: number): Sample {
  let { at, clock } = kept.sample;
  if (rules.paceInActiveTime) {
    at = activeSeconds(kept.active);
  }
  if (rules.capInForce) {
    clock = kept.active / cap;
  }
  return { ...kept.sample, at, clock };
}

function lanesFor(rules: Rules, lanes: Lanes): Lanes {
  if (rules.needsTerryLeftOut) {
    return { ...lanes, needs_terry: 0 };
  }
  return lanes;
}

function workPerHourOf(lanes: Lanes, active: number): number | null {
  const total = totalOf(lanes);
  if (total === 0 || active === 0) {
    return null;
  }
  return finishedOf(lanes) / total / active;
}

/** Runs one milestone's reports through the product, in order. */
export function runMilestone(
  milestone: Pick<Milestone, "name" | "project" | "reports">,
  rules: Rules,
  numbers: Numbers,
): Row[] {
  const thresholds = thresholdsOf(numbers);
  let stored: StoredMilestone | null = null;
  let kept: Kept[] = [];
  let movedAtActive = 0;
  let previousActive = 0;
  return milestone.reports.map((report): Row => {
    const lanes = lanesFor(rules, report.lanes);
    const before: StoredMilestone | null = stored;
    // The production ingest decides what is stored and when a card last moved. A card waiting on
    // Terry sends needs_me, as every project's reporter does.
    const ask = report.lanes.needs_terry > 0 ? { needs_me: "A card waits on Terry." } : {};
    const planned = planReport(
      before,
      kept.at(-1)?.sample ?? null,
      {
        agent: "claude",
        project: milestone.project,
        milestone: milestone.name,
        active_hours: report.active,
        cap_hours: report.cap,
        lanes: report.lanes,
        ...ask,
      },
      report.at,
    );
    if (!planned.ok) {
      throw new Error(`${milestone.project} ${milestone.name}: reports are out of order.`);
    }
    const snapshot = planned.plan.milestone;
    stored = snapshot;
    // Hours that go down mean the milestone was started afresh. Active time has to run forward, so
    // under the decided rules its history starts again there; today's rules keep every sample.
    const startedAfresh = report.active < previousActive;
    if (startedAfresh && rules.paceInActiveTime) {
      kept = [];
    }
    if (startedAfresh || snapshot.last_move_at === report.at) {
      movedAtActive = report.active;
    }
    previousActive = report.active;
    if (planned.plan.sample !== null && totalOf(lanes) > 0) {
      if (rules.pausedSamplesOnce && kept.at(-1)?.active === report.active) {
        kept.pop();
      }
      const finished = finishedOf(lanes);
      const total = totalOf(lanes);
      const sample = { ...planned.plan.sample, work: finished / total, finished, total };
      kept.push({ active: report.active, sample });
    }
    const samples = kept.map((k) => readSample(k, rules, report.cap));
    const metrics = metricsWith({ ...snapshot, lanes }, samples, report.at, numbers);
    let shown: StoredMilestone = snapshot;
    if (rules.stallInActiveTime) {
      const activeSinceMove = activeSeconds(report.active - movedAtActive);
      shown = { ...snapshot, last_move_at: report.at - activeSinceMove };
    }
    const verdictAt = (now: number): CardVerdict => {
      if (rules.stallInActiveTime) {
        // No later report means no more known active time, so only silence can grow.
        const held = { ...shown, last_move_at: shown.last_move_at + (now - report.at) };
        return cardVerdict(held, metrics, now, thresholds);
      }
      return cardVerdict(shown, metrics, now, thresholds);
    };
    return {
      report,
      metrics,
      // The verdict reads all five lanes, so a card in Needs Terry keeps the milestone red, in its
      // mode, and not done.
      verdict: verdictAt(report.at),
      verdictAt,
      workPerHour: workPerHourOf(lanes, report.active),
    };
  });
}
