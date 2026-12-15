// The metric math of contract/api.md 6.3: pure, no I/O, values never rounded.
// The trend is the prototype's trend_of() (reference/prototype/server.py) field for field, with
// the "too early to call" gates of docs/concept.md 4.6. It runs over readings: what each stored
// sample says when time is active time, the clock is read against the cap now in force, and cards
// waiting on Terry are left out (Terry, 2026-12-15; api.md 6.3).

import type {
  Call,
  EpochSeconds,
  Lanes,
  Metrics,
  Sample,
  StoredMilestone,
  Thresholds,
  Trend,
  TrendBin,
} from "../contract.ts";
import { chanceToFinish } from "./chance.ts";

const SECONDS_PER_MINUTE = 60;
const SECONDS_PER_HOUR = 3600;

/** Trend bins, docs/concept.md 4.2. */
const BIN_SHARP = 0.2;
const BIN_PLAIN = 0.05;

/** Call cutoffs, docs/concept.md 4.5. */
const CALL_ON_TIME = 0.7;
const CALL_LATE = 0.3;

/**
 * Too-early gate, docs/concept.md 4.6: at least this many samples from the comparison sample
 * through the newest, both included, as trend_of() counts them (contract/fixtures/README.md,
 * "Open for Terry" item 3). It is not one of the six thresholds of api.md 6.8, so it is a constant.
 */
const MIN_SAMPLES_IN_SPAN = 4;

/** A stored sample as the trend reads it. */
interface Reading {
  /** Seconds on the trend's time axis: active time, so a pause takes none. */
  readonly at: number;
  /** finished / total */
  readonly work: number;
  /** active_hours / cap_hours */
  readonly clock: number;
  readonly finished: number;
  readonly total: number;
}

/** The newest report, as the math reads it. */
interface Picture {
  readonly finished: number;
  readonly total: number;
  readonly active_hours: number;
  readonly cap_hours: number;
}

/**
 * Python's round() to an integer: an exact half goes to the even neighbor. trend_of() rounds
 * `minutes` this way, and Math.round() would differ on an exact half.
 */
function roundHalfEven(x: number): number {
  const floor = Math.floor(x);
  const diff = x - floor;
  if (diff > 0.5) {
    return floor + 1;
  }
  if (diff < 0.5 || floor % 2 === 0) {
    return floor;
  }
  return floor + 1;
}

/** The sample trend_of() compares against: closest to `trend_minutes` back; the first wins a tie. */
function comparisonSample(older: readonly Reading[], newestAt: number, window: number): Reading {
  let best = older[0] as Reading;
  for (const s of older) {
    if (Math.abs(newestAt - s.at - window) < Math.abs(newestAt - best.at - window)) {
      best = s;
    }
  }
  return best;
}

/** The pace, proj and finish fields of trend_of(), from the comparison and newest samples. */
function landingOf(base: Reading, newest: Reading): Pick<Trend, "finish" | "pace" | "proj"> {
  if (newest.clock <= base.clock) {
    return { pace: null, proj: null, finish: null };
  }
  const pace = Math.max(0, (newest.work - base.work) / (newest.clock - base.clock));
  let proj: number | null = null;
  if (newest.clock < 1) {
    proj = newest.work + pace * (1 - newest.clock);
  }
  let finish: number | null = null;
  if (newest.work >= 1) {
    finish = newest.clock;
  } else if (pace > 0) {
    finish = newest.clock + (1 - newest.work) / pace;
  }
  return { pace, proj, finish };
}

interface TrendWithChance {
  readonly trend: Trend;
  readonly chance: number;
}

/**
 * The prototype's trend_of(), samples oldest first. Returns null while any too-early gate of
 * concept.md 4.6 fails. The chance travels beside the trend, as trend_of()'s `chance` key does.
 */
function trendOf(samples: readonly Reading[], t: Thresholds): TrendWithChance | null {
  const newest = samples.at(-1);
  if (samples.length < 2 || newest === undefined) {
    return null;
  }
  const history = t.min_history_minutes * SECONDS_PER_MINUTE;
  const older = samples.slice(0, -1).filter((s) => newest.at - s.at >= history);
  if (older.length === 0 || newest.clock < t.min_block_used) {
    return null;
  }
  const base = comparisonSample(older, newest.at, t.trend_minutes * SECONDS_PER_MINUTE);
  if (samples.filter((s) => s.at >= base.at).length < MIN_SAMPLES_IN_SPAN) {
    return null;
  }
  const recentDone = Math.max(0, newest.finished - base.finished);
  const toGo = newest.total - newest.finished;
  return {
    trend: {
      delta: newest.work / newest.clock - base.work / base.clock,
      minutes: roundHalfEven((newest.at - base.at) / SECONDS_PER_MINUTE),
      ...landingOf(base, newest),
      recent_done: recentDone,
      to_go: toGo,
    },
    chance: chanceToFinish(recentDone, newest.clock - base.clock, toGo, 1 - newest.clock),
  };
}

/**
 * Active hours as whole seconds (api.md 6.3). Hours differ by binary fractions, so 1.75 - 1 and
 * 2.17 - 1.42 are not the same number; in whole seconds every implementation compares them alike.
 */
export function activeSeconds(hours: number): number {
  return Math.round(hours * SECONDS_PER_HOUR);
}

/** Cards finished: `ready_for_review + completed` (api.md 6.2). */
export function finishedOf(lanes: Lanes): number {
  return lanes.ready_for_review + lanes.completed;
}

/** Cards counted: the sum of all five lanes (api.md 6.2). */
export function totalOf(lanes: Lanes): number {
  return (
    lanes.ready_for_work +
    lanes.in_progress +
    lanes.needs_terry +
    lanes.ready_for_review +
    lanes.completed
  );
}

/** "Done" in api.md 6.2: `total > 0` and `finished == total`. */
export function isDone(lanes: Lanes): boolean {
  const total = totalOf(lanes);
  return total > 0 && finishedOf(lanes) === total;
}

/** The five arrows of docs/concept.md 4.2. */
export function trendBinOf(delta: number): TrendBin {
  if (delta >= BIN_SHARP) {
    return "sharp_up";
  }
  if (delta >= BIN_PLAIN) {
    return "up";
  }
  if (delta <= -BIN_SHARP) {
    return "sharp_down";
  }
  if (delta <= -BIN_PLAIN) {
    return "down";
  }
  return "flat";
}

/** The call of docs/concept.md 4.5. */
export function callOf(chance: number): Call {
  if (chance >= CALL_ON_TIME) {
    return "on_time";
  }
  if (chance <= CALL_LATE) {
    return "running_late";
  }
  return "toss_up";
}

/** The metric math of api.md 6.3 over readings already made, oldest first. */
export function metricsOf(newest: Picture, readings: readonly Reading[], t: Thresholds): Metrics {
  const clock = newest.active_hours / newest.cap_hours;
  let work: number | null = null;
  let rtr: number | null = null;
  if (newest.total > 0) {
    work = newest.finished / newest.total;
    if (clock > 0) {
      rtr = work / clock;
    }
  }

  const found = trendOf(readings, t);
  if (found === null) {
    return {
      work,
      clock,
      rtr,
      too_early: true,
      trend: null,
      trend_bin: null,
      projection_hours: null,
      chance_on_time: null,
      call: null,
    };
  }
  const { trend, chance } = found;
  let projection: number | null = null;
  if (trend.finish !== null) {
    projection = trend.finish * newest.cap_hours;
  }
  return {
    work,
    clock,
    rtr,
    too_early: false,
    trend,
    trend_bin: trendBinOf(trend.delta),
    projection_hours: projection,
    chance_on_time: chance,
    call: callOf(chance),
  };
}

/**
 * What one stored sample says under `capHours`, with the cards waiting on Terry left out (api.md
 * 6.3). Null when nothing is left to count, which only a sample stored before API 2026-12-15 can be.
 */
export function readingOf(s: Sample, capHours: number): Reading | null {
  const total = s.total - s.needs_terry;
  if (total === 0) {
    return null;
  }
  return {
    at: activeSeconds(s.active_hours),
    work: s.finished / total,
    clock: s.active_hours / capHours,
    finished: s.finished,
    total,
  };
}

/**
 * The metric math of api.md 6.3 for one milestone. `samples` are all its stored samples, oldest
 * first, with no day boundary (api.md 6.9); those from before its hours last went down are not read.
 * No metric depends on the request's clock, so `_now` is unused; it stays in the frozen signature so
 * a later rule can read it without a contract change.
 */
export function computeMetrics(
  m: StoredMilestone,
  samples: readonly Sample[],
  _now: EpochSeconds,
  t: Thresholds,
): Metrics {
  const from = m.history_from;
  const readings = samples
    .filter((s) => from === null || s.at >= from)
    .map((s) => readingOf(s, m.cap_hours))
    .filter((r) => r !== null);
  const newest: Picture = {
    finished: finishedOf(m.lanes),
    total: totalOf(m.lanes) - m.lanes.needs_terry,
    active_hours: m.active_hours,
    cap_hours: m.cap_hours,
  };
  return metricsOf(newest, readings, t);
}

export type { Picture, Reading };
