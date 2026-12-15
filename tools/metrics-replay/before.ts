// What the server stored from a report before API 2026-12-15, kept here so that the measurements in
// docs/planning/v0.08-metrics-data.md can always be run again. It was src/ingest/plan.ts at commit
// 51a4da8, cut to what the replay reads. The server no longer works this way: production.ts runs
// what it does now. Nothing here may follow a later change of the server.

import { LANE_KEYS, type Lanes, type Report, type StoredMilestone } from "../../src/contract.ts";
import { finishedOf, type Reading, totalOf } from "../../src/metrics/core.ts";

/** A sample matching the newest one was a duplicate when it came less than this long after it. */
const DUPLICATE_WINDOW_SECONDS = 60;

/** A sample held its work and clock as they were when it came, and its time was wall-clock time. */
type OldSample = Reading;

type OldMilestone = Omit<StoredMilestone, "history_from" | "last_move_active_hours">;

interface OldPlan {
  readonly milestone: OldMilestone;
  readonly sample: OldSample | null;
}

function lanesDiffer(a: Lanes, b: Lanes): boolean {
  return LANE_KEYS.some((key) => a[key] !== b[key]);
}

function isDuplicate(sample: OldSample, newest: OldSample | null): boolean {
  return (
    newest !== null &&
    sample.at - newest.at < DUPLICATE_WINDOW_SECONDS &&
    newest.work === sample.work &&
    newest.clock === sample.clock &&
    newest.finished === sample.finished &&
    newest.total === sample.total
  );
}

function sampleFor(report: Report, newest: OldSample | null, at: number): OldSample | null {
  const finished = finishedOf(report.lanes);
  const total = totalOf(report.lanes);
  if (total === 0 || report.active_hours === 0) {
    return null;
  }
  const clock = report.active_hours / report.cap_hours;
  const sample = { at, work: finished / total, clock, finished, total };
  return isDuplicate(sample, newest) ? null : sample;
}

/** One report received at `at`. Throws when it is earlier than the one before it. */
function planBefore(
  prev: OldMilestone | null,
  newest: OldSample | null,
  report: Report,
  at: number,
): OldPlan {
  let firstReportAt = at;
  let lastMoveAt = at;
  if (prev !== null) {
    if (at < prev.updated_at) {
      throw new Error(`${report.project} ${report.milestone}: The reports are out of order.`);
    }
    firstReportAt = prev.first_report_at;
    if (!lanesDiffer(prev.lanes, report.lanes)) {
      lastMoveAt = prev.last_move_at;
    }
  }
  const milestone: OldMilestone = {
    project: report.project,
    milestone: report.milestone,
    agent: report.agent,
    active_hours: report.active_hours,
    cap_hours: report.cap_hours,
    lanes: { ...report.lanes },
    reported_needs_me: report.needs_me ?? null,
    first_report_at: firstReportAt,
    updated_at: at,
    last_move_at: lastMoveAt,
  };
  return { milestone, sample: sampleFor(report, newest, at) };
}

export { type OldMilestone, type OldSample, planBefore };
