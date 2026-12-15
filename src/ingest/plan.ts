// What one valid report does (contract/api.md 4.4 steps 1-5), decided as a pure function. The
// Board Durable Object (MVP-03 A) reads the previous row and newest sample, calls planReport, and
// commits the plan atomically. Nothing here touches storage or the clock.
import {
  type EpochSeconds,
  LANE_KEYS,
  type Lanes,
  type PlanResult,
  type Report,
  type Sample,
  type SampleOutcome,
  type StoredMilestone,
} from "../contract.ts";

/** A sample matching the newest one is a duplicate when it arrives less than this long after it. */
const DUPLICATE_WINDOW_SECONDS = 60;

function finishedOf(lanes: Lanes): number {
  return lanes.ready_for_review + lanes.completed;
}

function totalOf(lanes: Lanes): number {
  return LANE_KEYS.reduce((sum, key) => sum + lanes[key], 0);
}

function lanesDiffer(a: Lanes, b: Lanes): boolean {
  return LANE_KEYS.some((key) => a[key] !== b[key]);
}

function isDuplicate(sample: Sample, newest: Sample | null): boolean {
  return (
    newest !== null &&
    sample.at - newest.at < DUPLICATE_WINDOW_SECONDS &&
    newest.active_hours === sample.active_hours &&
    newest.finished === sample.finished &&
    newest.total === sample.total &&
    newest.needs_terry === sample.needs_terry
  );
}

/** Step 5: the sample to store, or why there is none. */
function sampleFor(
  report: Report,
  newest: Sample | null,
  receivedAt: EpochSeconds,
  historyFrom: EpochSeconds | null,
): { readonly sample: Sample | null; readonly sampleOutcome: SampleOutcome } {
  const finished = finishedOf(report.lanes);
  const total = totalOf(report.lanes);
  const waiting = report.lanes.needs_terry;
  // With no hours, or no card left once those waiting on Terry are out, there is no RTR to sample.
  if (total - waiting === 0 || report.active_hours === 0) {
    return { sample: null, sampleOutcome: "none" };
  }
  const sample: Sample = {
    at: receivedAt,
    active_hours: report.active_hours,
    finished,
    total,
    needs_terry: waiting,
  };
  // A sample from before the hours went down is not read any more, so it cannot stand for this one.
  const readable = historyFrom === null || (newest !== null && newest.at >= historyFrom);
  if (readable && isDuplicate(sample, newest)) {
    return { sample: null, sampleOutcome: "duplicate" };
  }
  return { sample, sampleOutcome: "stored" };
}

/**
 * Plans one valid report received at `receivedAt` (api.md 4.4).
 *
 * `prev` is the tracked row for the report's key, or null when the key is not tracked. `newest` is
 * that milestone's newest stored sample, or null. Refuses with clock_went_backward when
 * `receivedAt` is earlier than `prev.updated_at` (api.md section 9); an equal time is allowed.
 * Its type is contract.ts's PlanReport, which test/ingest/plan.test.ts asserts at compile time.
 */
function planReport(
  prev: StoredMilestone | null,
  newest: Sample | null,
  report: Report,
  receivedAt: EpochSeconds,
): PlanResult {
  // Step 1: an untracked milestone starts now.
  let firstReportAt = receivedAt;
  let lastMoveAt = receivedAt;
  let lastMoveActive = report.active_hours;
  let historyFrom: EpochSeconds | null = null;
  if (prev !== null) {
    if (receivedAt < prev.updated_at) {
      return { ok: false, error: "clock_went_backward" };
    }
    firstReportAt = prev.first_report_at;
    const moved = lanesDiffer(prev.lanes, report.lanes);
    const wentDown = report.active_hours < prev.active_hours;
    // Step 3: a move is a change in any lane count. Hours alone never count.
    if (!moved) {
      lastMoveAt = prev.last_move_at;
    }
    // Hours that went down start active time again, so the stall timer restarts with them.
    if (!(moved || wentDown)) {
      lastMoveActive = prev.last_move_active_hours;
    }
    // Step 4: the trend reads nothing from before the hours went down.
    historyFrom = prev.history_from;
    if (wentDown) {
      historyFrom = receivedAt;
    }
  }
  // Step 2: the newest report replaces the snapshot, its spelling included.
  const milestone: StoredMilestone = {
    project: report.project,
    milestone: report.milestone,
    agent: report.agent,
    active_hours: report.active_hours,
    cap_hours: report.cap_hours,
    lanes: { ...report.lanes },
    reported_needs_me: report.needs_me ?? null,
    first_report_at: firstReportAt,
    updated_at: receivedAt,
    last_move_at: lastMoveAt,
    last_move_active_hours: lastMoveActive,
    history_from: historyFrom,
  };
  const { sample, sampleOutcome } = sampleFor(report, newest, receivedAt, historyFrom);
  return {
    ok: true,
    plan: { added: prev === null, milestone, sample, sampleOutcome, receivedAt },
  };
}

export { DUPLICATE_WINDOW_SECONDS, planReport };
