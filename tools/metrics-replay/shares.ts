// What the cards showed over a set of milestones: time by color and reason, color changes, and how
// often each call was followed by landing.

import type { Call } from "../../src/contract.ts";
import type { Milestone } from "./model.ts";
import type { Numbers } from "./numbers.ts";
import { landed, type Reading } from "./outcome.ts";
import type { Row } from "./row.ts";
import { type Rules, runMilestone } from "./rules.ts";

const POLL_SECONDS = 60;
/** A card is followed at most this long after its last report. */
const LAST_REPORT_SECONDS = 600;

/** What was on the card in one minute. */
export interface Minute {
  readonly row: Row;
  readonly color: string;
  readonly reason: string;
}

export interface Run {
  readonly milestone: Milestone;
  readonly rows: readonly Row[];
}

export function runAll(milestones: readonly Milestone[], rules: Rules, numbers: Numbers): Run[] {
  return milestones.map((milestone) => ({
    milestone,
    rows: runMilestone(milestone, rules, numbers),
  }));
}

/** The card minute by minute, from its first report until it ended. */
export function minutesOf({ milestone, rows }: Run): Minute[] {
  return rows.flatMap((row, i) => {
    const from = row.report.at;
    const limit = from + LAST_REPORT_SECONDS;
    const to = rows[i + 1]?.report.at ?? Math.min(milestone.end ?? limit, limit);
    const minutes: Minute[] = [];
    for (let now = from; now < to; now += POLL_SECONDS) {
      const { color, reason } = row.verdictAt(now);
      minutes.push({ row, color, reason });
    }
    return minutes;
  });
}

export interface TimeShares {
  readonly minutes: number;
  /** Share of the time before done, by "color/reason", biggest first. */
  readonly byReason: ReadonlyMap<string, number>;
  readonly changesPerMilestone: number;
}

export function timeShares(runs: readonly Run[]): TimeShares {
  const counts = new Map<string, number>();
  let minutes = 0;
  let changes = 0;
  for (const run of runs) {
    let previous: string | null = null;
    for (const { color, reason } of minutesOf(run).filter((m) => m.color !== "done")) {
      const key = `${color}/${reason}`;
      counts.set(key, (counts.get(key) ?? 0) + 1);
      minutes += 1;
      if (previous !== null && previous !== color) {
        changes += 1;
      }
      previous = color;
    }
  }
  const byReason = new Map(
    [...counts].toSorted((a, b) => b[1] - a[1]).map(([key, n]) => [key, n / minutes]),
  );
  return { minutes, byReason, changesPerMilestone: changes / runs.length };
}

export function shareOf(shares: TimeShares, prefix: string): number {
  return [...shares.byReason]
    .filter(([key]) => key === prefix || key.startsWith(`${prefix}/`))
    .reduce((sum, [, share]) => sum + share, 0);
}

/** Reports with a call, in ratio mode and before done, and how many of them landed. */
export interface CallShare {
  readonly known: number;
  readonly landed: number;
  readonly unknown: number;
}

export function callShare(runs: readonly Run[], call: Call, reading: Reading): CallShare {
  const hits = runs.flatMap(({ milestone, rows }) =>
    rows
      .filter(
        ({ metrics, verdict }) =>
          metrics.call === call && verdict.mode === "ratio" && verdict.color !== "done",
      )
      .map((row) => landed(milestone, row.report.cap, reading)),
  );
  return {
    known: hits.filter((h) => h !== null).length,
    landed: hits.filter((h) => h === true).length,
    unknown: hits.filter((h) => h === null).length,
  };
}

/** The share of ratio-mode reports before done that carry a call. */
export function coverage(runs: readonly Run[]): number {
  const rows = runs
    .flatMap((r) => r.rows)
    .filter(({ verdict }) => verdict.mode === "ratio" && verdict.color !== "done");
  return rows.filter((r) => r.metrics.call !== null).length / rows.length;
}

/** The value a share `q` of the way up the sorted values, as the first measurement took it. */
export function quantile(values: readonly number[], q: number): number {
  const sorted = values.toSorted((a, b) => a - b);
  return sorted[Math.floor(sorted.length * q)] ?? Number.NaN;
}

export function percent(share: number): string {
  if (Number.isNaN(share)) {
    return "-";
  }
  return `${Math.round(share * 100)}%`;
}

/** A difference, with its sign. */
export function signed(value: number): string {
  return `${value < 0 ? "-" : "+"}${Math.abs(value).toFixed(3)}`;
}

/** Lays out rows as a table with padded columns. */
export function table(rows: readonly (readonly string[])[]): string {
  const widths = (rows[0] ?? []).map((_, c) => Math.max(...rows.map((r) => (r[c] ?? "").length)));
  return rows
    .map((r) =>
      r
        .map((cell, c) => cell.padEnd(widths[c] ?? 0))
        .join("  ")
        .trimEnd(),
    )
    .join("\n");
}
