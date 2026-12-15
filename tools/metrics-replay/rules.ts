// Runs replayed reports through swimcoach's own metric code, under the rules in force before API
// 2026-12-15, the ones Terry decided that day, or any mix. "Today" here is the day of the measurement,
// 2026-12-15, before the decided rules were built. production.ts runs what the server does now.

import type { CardVerdict, Lanes } from "../../src/contract.ts";
import { activeSeconds, finishedOf, totalOf } from "../../src/metrics/core.ts";
import { verdictAt as verdictOf } from "../../src/metrics/verdict.ts";
import { type OldMilestone, type OldSample, planBefore } from "./before.ts";
import type { Milestone, ReplayReport } from "./model.ts";
import { metricsWith, type Numbers, thresholdsOf } from "./numbers.ts";
import { type Row, sentReport } from "./row.ts";

const SECONDS_PER_MINUTE = 60;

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

interface Kept {
  readonly active: number;
  readonly sample: OldSample;
}

/** The sample as the rules read it when `cap` is in force. */
function readSample(kept: Kept, rules: Rules, cap: number): OldSample {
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

/** One milestone as the server holds it, fed report by report. */
class Tracker {
  readonly #milestone: Pick<Milestone, "name" | "project">;
  readonly #rules: Rules;
  readonly #numbers: Numbers;
  #stored: OldMilestone | null = null;
  #kept: Kept[] = [];
  #movedAtActive = 0;
  #previousActive = 0;

  constructor(milestone: Pick<Milestone, "name" | "project">, rules: Rules, numbers: Numbers) {
    this.#milestone = milestone;
    this.#rules = rules;
    this.#numbers = numbers;
  }

  /** Takes one report in, as the server did before API 2026-12-15, and returns the stored milestone. */
  #ingest(report: ReplayReport): OldMilestone {
    const sent = sentReport(this.#milestone, report);
    const newest = this.#kept.at(-1)?.sample ?? null;
    const { milestone, sample } = planBefore(this.#stored, newest, sent, report.at);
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
  #keep(report: ReplayReport, sample: OldSample): void {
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
    const picture = {
      finished: finishedOf(lanes),
      total: totalOf(lanes),
      active_hours: report.active,
      cap_hours: report.cap,
    };
    const metrics = metricsWith(picture, samples, this.#numbers);
    const thresholds = thresholdsOf(this.#numbers);
    const activeSinceMove = activeSeconds(report.active - this.#movedAtActive);
    const milestone = {
      ...stored,
      last_move_active_hours: this.#movedAtActive,
      history_from: null,
    };
    // The verdict reads all five lanes, so a card in Needs Terry keeps the milestone red, in its mode,
    // and not done.
    function verdictAt(now: number): CardVerdict {
      let idle = now - stored.last_move_at;
      if (rules.stallInActiveTime) {
        // With no newer report no more active time is known, so the timer stands where it was.
        idle = activeSinceMove;
      }
      const moment = { now, idleMinutes: idle / SECONDS_PER_MINUTE };
      return verdictOf(milestone, metrics, moment, thresholds);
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

export { ACTIVE_PACE_ONLY, DECIDED_RULES, type Rules, runMilestone, TODAYS_RULES };
