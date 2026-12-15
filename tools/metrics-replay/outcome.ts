// Whether a milestone landed: finished inside the cap in force at the report being scored.

import { finishedOf, totalOf } from "../../src/metrics/core.ts";
import type { Milestone } from "./model.ts";

/**
 * Three ways to read how a milestone ended.
 * - board: the rule in docs/planning/v0.08-metrics-data.md. The board settles it when every card was
 *   finished by the end or within 10 minutes after it.
 * - last_report: the rule as first committed. The last report settles it.
 * - first_version: what findings 1 and 5 published. One that ended with cards open in its last report
 *   counts as finished at that report.
 */
type Reading = "board" | "first_version" | "last_report";

/** Active hours at the first report of the last unbroken run of reports with every card finished. */
function finishByReports(m: Milestone): number | null {
  let finish: number | null = null;
  for (const r of m.reports) {
    const total = totalOf(r.lanes);
    if (total > 0 && finishedOf(r.lanes) === total) {
      finish ??= r.active;
    } else {
      finish = null;
    }
  }
  return finish;
}

/** True when it landed under this cap, false when it did not, null when that is unknown. */
function landed(m: Milestone, cap: number, reading: Reading = "board"): boolean | null {
  if (m.end === null) {
    return null;
  }
  let finish = m.finishActive;
  if (reading !== "board") {
    finish = finishByReports(m);
  }
  if (finish !== null) {
    return finish <= cap;
  }
  if (reading === "first_version") {
    return (m.reports.at(-1)?.active ?? 0) <= cap;
  }
  if (m.endActive > cap) {
    return false;
  }
  return null;
}

export { landed, type Reading };
