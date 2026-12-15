// Made-up milestones for the replay tool's tests. Minute 0 is a whole minute long after every real
// milestone, so no rule with a date in it turns on by accident; `minute(n)` is n minutes later.

import type { Call, Color, Lanes, Mode, Reason, TrendBin } from "../../../src/contract.ts";
import type { BoardLane, Card, Life, Milestone, ReplayReport } from "../model.ts";
import type { Row } from "../rules.ts";

const START = "2027-01-04T15:00:00Z";
const ZERO = Date.parse(START) / 1000;

function minute(n: number): number {
  return ZERO + n * 60;
}

/** A card that starts in `firstLane` and then moves at the given minutes. */
function card(
  ticket: number,
  firstLane: BoardLane,
  moves: readonly (readonly [minute: number, to: BoardLane])[] = [],
): Card {
  return {
    ticket,
    created: minute(-60),
    firstLane,
    moves: moves.map(([at, to]) => ({ at: minute(at), to })),
    archives: [],
    estimate: null,
  };
}

/** A life listed from minute `from` to minute `end`, with one version. */
function life(from: number, end: number | null, tickets: number[], cap = 2): Life {
  return {
    versions: [{ at: minute(from), start: START, cap, tickets, seed: null }],
    end: end === null ? null : minute(end),
  };
}

function byTicket(cards: readonly Card[]): ReadonlyMap<number, Card> {
  return new Map(cards.map((c) => [c.ticket, c]));
}

/** Lane counts in board order: ready for work, in progress, needs Terry, ready for review, completed. */
function lanes(
  ...counts: [ready: number, progress: number, terry: number, review: number, completed?: number]
): Lanes {
  const [ready, progress, terry, review, completed = 0] = counts;
  return {
    ready_for_work: ready,
    in_progress: progress,
    needs_terry: terry,
    ready_for_review: review,
    completed,
  };
}

/** A milestone made straight from its reports, for the tests that start after the replay. */
function milestone(reports: readonly ReplayReport[], outcome: Partial<Milestone> = {}): Milestone {
  return {
    project: "made-up",
    name: "v1",
    kind: "release",
    end: minute(10_000),
    versions: [],
    polls: [],
    reports,
    endActive: reports.at(-1)?.active ?? 0,
    finishActive: null,
    finishClass: "never",
    finishedAfterHours: null,
    lanesAtEnd: {},
    ...outcome,
  };
}

/** What a made-up card said at one report. */
interface Said {
  readonly active: number;
  readonly cap?: number;
  readonly chance?: number | null;
  readonly color?: Color;
  readonly reason?: Reason;
  readonly mode?: Mode;
  readonly bin?: TrendBin | null;
  readonly call?: Call;
  readonly workPerHour?: number | null;
}

/** A row that says only what a score reads. */
function row(said: Said): Row {
  const verdict = {
    needs_me: null,
    stale: false,
    stalled: false,
    mode: said.mode ?? "ratio",
    color: said.color ?? "green",
    reason: said.reason ?? "on_time",
  };
  return {
    report: {
      at: minute(said.active * 60),
      active: said.active,
      cap: said.cap ?? 4,
      lanes: lanes(1, 1, 0, 1),
    },
    metrics: {
      work: null,
      clock: 0,
      rtr: null,
      too_early: false,
      trend: null,
      trend_bin: said.bin ?? null,
      projection_hours: null,
      chance_on_time: said.chance ?? null,
      call: said.call ?? null,
    },
    verdict,
    verdictAt: () => verdict,
    workPerHour: said.workPerHour ?? null,
  };
}

export { byTicket, card, lanes, life, milestone, minute, row, type Said, START };
