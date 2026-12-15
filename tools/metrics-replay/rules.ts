// Runs replayed reports through swimcoach's own ingest and metric code, under today's rules or the
// ones Terry decided on 2026-12-15.

import type {
  CardVerdict,
  Lanes,
  Metrics,
  Report,
  Sample,
  StoredMilestone,
} from "../../src/contract.ts";
import { planReport } from "../../src/ingest/plan.ts";
import { finishedOf, totalOf } from "../../src/metrics/core.ts";
import { cardVerdict } from "../../src/metrics/verdict.ts";
import type { Milestone, ReplayReport } from "./model.ts";
import { metricsWith, type Numbers, thresholdsOf } from "./numbers.ts";

const SECONDS_PER_HOUR = 3600;

/** Which of Terry's decisions are in force. */
interface Rules {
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

const TODAYS_RULES: Rules = {
  paceInActiveTime: false,
  stallInActiveTime: false,
  needsTerryLeftOut: false,
  capInForce: false,
  pausedSamplesOnce: false,
};

/** Finding 1's first table: only pace moves to active time. */
const ACTIVE_PACE_ONLY: Rules = { ...TODAYS_RULES, paceInActiveTime: true };

const DECIDED_RULES: Rules = {
  paceInActiveTime: true,
  stallInActiveTime: true,
  needsTerryLeftOut: true,
  capInForce: true,
  pausedSamplesOnce: false,
};

/** One report, and what the card says from it. */
interface Row {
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

/** The report as the project's reporter sends it. A card waiting on Terry comes with needs_me. */
function sentReport(milestone: Pick<Milestone, "name" | "project">, report: ReplayReport): Report {
  const sent: Report = {
    agent: "claude",
    project: milestone.project,
    milestone: milestone.name,
    active_hours: report.active,
    cap_hours: report.cap,
    lanes: report.lanes,
  };
  if (report.lanes.needs_terry > 0) {
    return { ...sent, needs_me: "A card waits on Terry." };
  }
  return sent;
}

/** One milestone as the server holds it, fed report by report. */
class Tracker {
  readonly #milestone: Pick<Milestone, "name" | "project">;
  readonly #rules: Rules;
  readonly #numbers: Numbers;
  #stored: StoredMilestone | null = null;
  #kept: Kept[] = [];
  #movedAtActive = 0;
  #previousActive = 0;

  constructor(milestone: Pick<Milestone, "name" | "project">, rules: Rules, numbers: Numbers) {
    this.#milestone = milestone;
    this.#rules = rules;
    this.#numbers = numbers;
  }

  /** Takes one report in, as the production ingest does, and returns the stored milestone. */
  #ingest(report: ReplayReport): StoredMilestone {
    const { project, name } = this.#milestone;
    const sent = sentReport(this.#milestone, report);
    const result = planReport(this.#stored, this.#kept.at(-1)?.sample ?? null, sent, report.at);
    if (!result.ok) {
      throw new Error(`${project} ${name}: The reports are out of order.`);
    }
    const { milestone, sample } = result.plan;
    this.#stored = milestone;
    // Hours that go down mean the milestone was started afresh. Active time has to run forward, so
    // under the decided rules its history starts again there; today's rules keep every sample.
    const startedAfresh = report.active < this.#previousActive;
    if (startedAfresh && this.#rules.paceInActiveTime) {
      this.#kept = [];
    }
    if (startedAfresh || milestone.last_move_at === report.at) {
      this.#movedAtActive = report.active;
    }
    this.#previousActive = report.active;
    if (sample !== null) {
      this.#keep(report, sample);
    }
    return milestone;
  }

  /** Keeps the sample with its cards counted as the rules count them; with none left there is none. */
  #keep(report: ReplayReport, sample: Sample): void {
    const lanes = lanesFor(this.#rules, report.lanes);
    const finished = finishedOf(lanes);
    const total = totalOf(lanes);
    if (total === 0) {
      return;
    }
    if (this.#rules.pausedSamplesOnce && this.#kept.at(-1)?.active === report.active) {
      this.#kept.pop();
    }
    const counted = { ...sample, work: finished / total, finished, total };
    this.#kept.push({ active: report.active, sample: counted });
  }

  take(report: ReplayReport): Row {
    const rules = this.#rules;
    const stored = this.#ingest(report);
    const lanes = lanesFor(rules, report.lanes);
    const samples = this.#kept.map((k) => readSample(k, rules, report.cap));
    const metrics = metricsWith({ ...stored, lanes }, samples, report.at, this.#numbers);
    const thresholds = thresholdsOf(this.#numbers);
    const activeSinceMove = activeSeconds(report.active - this.#movedAtActive);
    // The verdict reads all five lanes, so a card in Needs Terry keeps the milestone red, in its mode,
    // and not done.
    function verdictAt(now: number): CardVerdict {
      let shown = stored;
      if (rules.stallInActiveTime) {
        // With no newer report no more active time is known, so the timer stands where it was.
        shown = { ...stored, last_move_at: now - activeSinceMove };
      }
      return cardVerdict(shown, metrics, now, thresholds);
    }
    return {
      report,
      metrics,
      verdict: verdictAt(report.at),
      verdictAt,
      workPerHour: workPerHourOf(lanes, report.active),
    };
  }
}

/** Runs one milestone's reports through the product, in order. */
function runMilestone(
  milestone: Pick<Milestone, "name" | "project" | "reports">,
  rules: Rules,
  numbers: Numbers,
): Row[] {
  const tracker = new Tracker(milestone, rules, numbers);
  return milestone.reports.map((report) => tracker.take(report));
}

export { ACTIVE_PACE_ONLY, DECIDED_RULES, type Row, type Rules, runMilestone, TODAYS_RULES };
