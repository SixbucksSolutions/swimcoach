// The scores of "How the numbers are picked" in docs/planning/v0.08-metrics-data.md. Lower is better.

import type { Milestone } from "./model.ts";
import { landed } from "./outcome.ts";
import type { Row } from "./rules.ts";

/** What an undecided card costs, beside 1 for a wrong one. */
const UNDECIDED = 0.3;
const WRONG = 1;
/** Active hours are rounded to 0.01, so an hour later is reached within half of that. */
const HOUR = 0.995;

type ScoreName = "arrow_plain" | "arrow_sharp" | "brier" | "card_cost";

/** One milestone run twice: under the number in force and under a candidate for it. */
interface Pair {
  readonly milestone: Milestone;
  readonly base: readonly Row[];
  readonly candidate: readonly Row[];
}

/** A milestone's mean score under each, over the same reports. */
interface PairScore {
  readonly base: number;
  readonly candidate: number;
  readonly reports: number;
}

type OneScore = (rows: readonly Row[], i: number, m: Milestone) => number | null;

function brier(rows: readonly Row[], i: number, m: Milestone): number | null {
  const row = rows[i] as Row;
  const chance = row.metrics.chance_on_time;
  const hit = landed(m, row.report.cap);
  if (chance === null || hit === null) {
    return null;
  }
  return (chance - Number(hit)) ** 2;
}

function cardCost(rows: readonly Row[], i: number, m: Milestone): number | null {
  const { verdict, report } = rows[i] as Row;
  const hit = landed(m, report.cap);
  if (verdict.color === "red" || hit === null) {
    return null;
  }
  if (verdict.reason === "on_time") {
    return hit ? 0 : WRONG;
  }
  if (verdict.reason === "running_late") {
    return hit ? WRONG : 0;
  }
  return UNDECIDED;
}

/** The reports in the 60 active minutes after report `i`, or null when the milestone ended sooner. */
function nextHour(rows: readonly Row[], i: number): readonly Row[] | null {
  const until = (rows[i] as Row).report.active + HOUR;
  const last = rows.findIndex((r, j) => j > i && r.report.active >= until);
  if (last === -1) {
    return null;
  }
  return rows.slice(i + 1, last + 1);
}

/** RTR's change from one report to a later one, with both read against the cap in force at the first. */
function rtrChange(from: Row, to: Row): number | null {
  if (from.workPerHour === null || to.workPerHour === null) {
    return null;
  }
  return (to.workPerHour - from.workPerHour) * from.report.cap;
}

function directionOf(row: Row): number {
  switch (row.metrics.trend_bin) {
    case "sharp_up":
    case "up":
      return 1;
    case "sharp_down":
    case "down":
      return -1;
    default:
      return 0;
  }
}

function arrowPlain(rows: readonly Row[], i: number): number | null {
  const row = rows[i] as Row;
  const later = nextHour(rows, i)?.at(-1);
  if (row.metrics.trend_bin === null || later === undefined) {
    return null;
  }
  const change = rtrChange(row, later);
  if (change === null) {
    return null;
  }
  const direction = directionOf(row);
  if (direction === 0) {
    return UNDECIDED;
  }
  return Math.sign(change) === direction ? 0 : WRONG;
}

function arrowSharp(rows: readonly Row[], i: number, plain: number): number | null {
  const row = rows[i] as Row;
  const hour = nextHour(rows, i);
  const direction = directionOf(row);
  if (hour === null || direction === 0) {
    return null;
  }
  const changes = hour.map((r) => rtrChange(row, r)).filter((c) => c !== null);
  if (changes.length === 0) {
    return null;
  }
  if (row.metrics.trend_bin === "up" || row.metrics.trend_bin === "down") {
    return UNDECIDED;
  }
  return changes.some((c) => c * direction >= plain) ? 0 : WRONG;
}

function scoreOf(name: ScoreName, plain: number): OneScore {
  switch (name) {
    case "brier":
      return brier;
    case "card_cost":
      return cardCost;
    case "arrow_plain":
      return arrowPlain;
    default:
      return (rows, i) => arrowSharp(rows, i, plain);
  }
}

/**
 * The milestone's mean score under the number in force and under the candidate. A report counts when
 * it is in ratio mode, before the milestone was done, both sides have a score for it, and its active
 * hours moved since the last report that counted. Null when no report counts.
 */
function scorePair(pair: Pair, name: ScoreName, plain: number): PairScore | null {
  const score = scoreOf(name, plain);
  let base = 0;
  let candidate = 0;
  let reports = 0;
  let scoredActive: number | null = null;
  pair.base.forEach((row, i) => {
    const { verdict, report } = row;
    if (verdict.mode !== "ratio" || verdict.color === "done" || report.active === scoredActive) {
      return;
    }
    const a = score(pair.base, i, pair.milestone);
    const b = score(pair.candidate, i, pair.milestone);
    if (a === null || b === null) {
      return;
    }
    base += a;
    candidate += b;
    reports += 1;
    scoredActive = report.active;
  });
  if (reports === 0) {
    return null;
  }
  return { base: base / reports, candidate: candidate / reports, reports };
}

export { arrowPlain, type Pair, type PairScore, type ScoreName, scorePair };
