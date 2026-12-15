// Replays scripts/report-milestones.ps1: what the reporter would have sent, poll by poll, and how the
// board says each milestone finished. Pure; replay.ts does the reading.
//
// The rules, the same in all four projects' reporters unless said otherwise:
// - Poll every 60 seconds. Report when 10 minutes have passed since the last report, or when 5 have
//   and a lane count changed.
// - Active hours start from the wall-clock time since `start`, or from `seed_active_hours`. Each poll
//   adds the time since the last one, at most 2 minutes, when a card of the milestone is In Progress.
// - The state is kept by name, so a milestone removed and added again carries its hours on.
// - agentspace only, since RESTART_SINCE: hours go back to 0 when the milestone's start text changes.

import type { Lanes } from "../../src/contract.ts";
import { finishedOf, totalOf } from "../../src/metrics/core.ts";
import { epoch, isFinishedLane, laneAt, lanesAt } from "./board.ts";
import { joined } from "./history.ts";
import type {
  Card,
  FinishClass,
  Kind,
  Life,
  Milestone,
  NamedMilestone,
  ReplayReport,
  Version,
} from "./model.ts";

const POLL_SECONDS = 60;
const HEARTBEAT_MINUTES = 10;
const CHANGE_MINUTES = 5;
const MAX_POLL_MINUTES = 2;
const MAX_ACTIVE_HOURS = 168;
const SECONDS_PER_HOUR = 3600;
/** How long after its end a milestone's last card may still finish and settle the outcome. */
const GRACE_SECONDS = 600;
const SOON_SECONDS = 2 * SECONDS_PER_HOUR;
const CENTS = 100;
/** A turn is named T3 or v0.8-T03; anything else is a release. */
const TURN = /-T\d|^T\d/u;

/** When agentspace's reporter began restarting hours on a changed start: its commit cca48ad. */
const RESTART_SINCE = epoch("2026-12-02T18:01:11Z");

interface ReplayOptions {
  /** A name that was removed and added again is two milestones, and nothing reports in between. */
  readonly splitLives: boolean;
  /** agentspace's hours go back to 0 when a start changes, from RESTART_SINCE on. */
  readonly restartHours: boolean;
}

/** What the reporters did. */
const AS_REPORTED: ReplayOptions = { splitLives: true, restartHours: true };
/** The first measurement's reading: one life per name, its gap filled in, and no restart. */
const AS_FIRST_VERSION: ReplayOptions = { splitLives: false, restartHours: false };

/** What the reporter keeps for one milestone name between polls. */
interface State {
  active: number | null;
  polled: number | null;
  reportedAt: number | null;
  lanes: string | null;
  start: string | null;
}

function rounded(hours: number): number {
  return Math.min(Math.max(Math.round(hours * CENTS) / CENTS, 0), MAX_ACTIVE_HOURS);
}

/** The reporter's clock for one poll. Returns the milestone's active hours after it. */
function countHours(
  state: State,
  version: Version,
  now: number,
  poll: { readonly inProgress: number; readonly restarts: boolean },
): number {
  if (poll.restarts) {
    if (state.start !== null && state.start !== version.start) {
      state.active = 0;
    }
    state.start = version.start;
  }
  let active =
    state.active ?? version.seed ?? Math.max((now - epoch(version.start)) / SECONDS_PER_HOUR, 0);
  if (state.polled !== null && poll.inProgress > 0) {
    const minutes = Math.min((now - state.polled) / 60, MAX_POLL_MINUTES);
    active += Math.max(minutes, 0) / 60;
  }
  state.active = active;
  state.polled = now;
  return active;
}

function reportIsDue(state: State, lanes: string, now: number): boolean {
  if (state.reportedAt === null) {
    return true;
  }
  const age = (now - state.reportedAt) / 60;
  return age >= HEARTBEAT_MINUTES || (lanes !== state.lanes && age >= CHANGE_MINUTES);
}

interface Played {
  readonly reports: readonly ReplayReport[];
  /** Active hours at each poll, the grace time after the end included. */
  readonly hours: readonly { readonly at: number; readonly active: number }[];
}

/** Plays one life. `state` carries over from the name's earlier life and is updated up to the end. */
function play(
  life: Life,
  state: State,
  until: number,
  look: { readonly lanes: (v: Version, at: number) => Lanes; readonly restarts: boolean },
): Played {
  const end = life.end ?? until;
  const reports: ReplayReport[] = [];
  const hours: { at: number; active: number }[] = [];
  const first = life.versions[0] as Version;
  for (let now = first.at; now < end; now += POLL_SECONDS) {
    const version = life.versions.findLast((v) => v.at <= now) as Version;
    const lanes = look.lanes(version, now);
    const restarts = look.restarts && now >= RESTART_SINCE;
    const active = countHours(state, version, now, { inProgress: lanes.in_progress, restarts });
    hours.push({ at: now, active });
    const text = JSON.stringify(lanes);
    if (reportIsDue(state, text, now)) {
      reports.push({ at: now, active: rounded(active), cap: version.cap, lanes });
      state.reportedAt = now;
      state.lanes = text;
    }
  }
  // After the end nothing is reported, but the clock is followed on for the grace time, on a copy of
  // the state, so a card that finishes just after the end still has its hour.
  const after = { ...state };
  const last = life.versions.at(-1) as Version;
  const stop = Math.min(end + GRACE_SECONDS, until);
  for (let now = (hours.at(-1)?.at ?? end) + POLL_SECONDS; now <= stop; now += POLL_SECONDS) {
    const lanes = look.lanes(last, now);
    const active = countHours(after, last, now, {
      inProgress: lanes.in_progress,
      restarts: false,
    });
    hours.push({ at: now, active });
  }
  return { reports, hours };
}

/** Whether every one of these cards is in Ready For Review or Completed at `at`. */
function allFinished(cards: readonly Card[], at: number): boolean {
  return cards.length > 0 && cards.every((c) => isFinishedLane(laneAt(c, at)));
}

/**
 * The moment the last of these cards finished for good, judged from the milestone's end: the last move
 * into a finished lane before the end when all were finished at the end, else the first moment after
 * it at which all were. Null when that never happened up to the cutoff.
 */
function finishMoment(cards: readonly Card[], end: number, until: number): number | null {
  const moves = cards.flatMap((c) => c.moves.map((m) => m.at)).toSorted((a, b) => a - b);
  if (allFinished(cards, end)) {
    const open = moves.findLast((at) => at <= end && !allFinished(cards, at - 1));
    return open ?? Math.max(...cards.map((c) => c.created));
  }
  return moves.find((at) => at > end && at <= until && allFinished(cards, at)) ?? null;
}

function classOf(finished: number | null, end: number): FinishClass {
  if (finished === null) {
    return "never";
  }
  if (finished <= end) {
    return "by_end";
  }
  if (finished <= end + GRACE_SECONDS) {
    return "within_10_min";
  }
  if (finished <= end + SOON_SECONDS) {
    return "within_2_h";
  }
  return "later";
}

function kindOf(name: string): Kind {
  if (TURN.test(name)) {
    return "turn";
  }
  return "release";
}

/** The reporter's hours at a moment: those of the first poll at or after it, else of the last one. */
function hoursAt(hours: Played["hours"], at: number): number {
  const poll = hours.find((h) => h.at >= at) ?? hours.at(-1);
  return rounded(poll?.active ?? 0);
}

/** Replays every life of one milestone name. */
function replayName(
  named: NamedMilestone,
  byTicket: ReadonlyMap<number, Card>,
  until: number,
  options: ReplayOptions = AS_REPORTED,
): Milestone[] {
  const state: State = { active: null, polled: null, reportedAt: null, lanes: null, start: null };
  function cardsOf(v: Version): Card[] {
    return v.tickets.map((t) => {
      const card = byTicket.get(t);
      if (card === undefined) {
        throw new Error(`${named.project} ${named.name} lists ticket ${t}, which the board lacks.`);
      }
      return card;
    });
  }
  let { lives } = named;
  if (!options.splitLives) {
    lives = joined(lives);
  }
  return lives.map((life): Milestone => {
    const { reports, hours } = play(life, state, until, {
      lanes: (v, at) => lanesAt(cardsOf(v), at),
      restarts: named.project === "agentspace" && options.restartHours,
    });
    const end = life.end ?? until;
    const last = cardsOf(life.versions.at(-1) as Version);
    const finished = finishMoment(last, end, until);
    const beforeEnd = hours.filter((h) => h.at < end);
    const milestone = {
      project: named.project,
      name: named.name,
      kind: kindOf(named.name),
      end: life.end,
      versions: life.versions,
      polls: beforeEnd.map((h) => [h.at, h.active] as const),
      reports,
      endActive: rounded(beforeEnd.at(-1)?.active ?? 0),
      lanesAtEnd: countLanes(last, end),
    };
    if (life.end === null) {
      return { ...milestone, finishActive: null, finishClass: null, finishedAfterHours: null };
    }
    const finishClass = classOf(finished, end);
    let finishActive: number | null = null;
    if (finished !== null && (finishClass === "by_end" || finishClass === "within_10_min")) {
      finishActive = hoursAt(hours, finished);
    }
    let finishedAfterHours: number | null = null;
    if (finished !== null && finished > end) {
      finishedAfterHours = (finished - end) / SECONDS_PER_HOUR;
    }
    return { ...milestone, finishActive, finishClass, finishedAfterHours };
  });
}

function countLanes(cards: readonly Card[], at: number): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const card of cards) {
    const lane = laneAt(card, at) ?? "not created yet";
    counts[lane] = (counts[lane] ?? 0) + 1;
  }
  return counts;
}

/** Whether the milestone's last report still had an open card. */
function lastReportOpen(m: Milestone): boolean {
  const last = m.reports.at(-1);
  return last !== undefined && finishedOf(last.lanes) !== totalOf(last.lanes);
}

export {
  AS_FIRST_VERSION,
  AS_REPORTED,
  classOf,
  finishMoment,
  kindOf,
  lastReportOpen,
  RESTART_SINCE,
  type ReplayOptions,
  replayName,
  rounded,
};
