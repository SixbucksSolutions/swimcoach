// Finding 4 of docs/planning/v0.08-metrics-data.md: would weighing tickets by hours change RTR?

import { archivedAt, isFinishedLane, laneAt } from "./board.ts";
import { ended, type Figures, ofKind } from "./findings.ts";
import type { BoardLane, Card, Milestone, Version } from "./model.ts";
import { landed, type Reading } from "./outcome.ts";
import { percent, quantile } from "./shares.ts";

const SECONDS_PER_HOUR = 3600;
/** Hours the card spent In Progress in stays that ended by the cutoff. */
function inProgressHours(card: Card): number {
  let since: number | null = null;
  let seconds = 0;
  for (const move of card.moves) {
    if (move.to === "in_progress") {
      since = move.at;
    } else if (since !== null) {
      seconds += move.at - since;
      since = null;
    }
  }
  return seconds / SECONDS_PER_HOUR;
}

const LEAST_HOURS = 0.05;
const BLOCK_USED = 0.15;

/** A ticket the reporter counts, with the hours it weighs. */
interface Ticket {
  readonly lane: BoardLane;
  readonly hours: number;
}

/** RTR at one active minute, counted and weighed, and whether the milestone then landed. */
interface Reckoned {
  readonly byCount: number;
  readonly byWeight: number;
  readonly landed: boolean;
}

type Weight = (card: Card) => number;

function ticketsAt(
  version: Version,
  cards: ReadonlyMap<number, Card>,
  at: number,
  weight: Weight,
): Ticket[] {
  return version.tickets.flatMap((t) => {
    const card = cards.get(t);
    if (card === undefined || archivedAt(card, at)) {
      return [];
    }
    const lane = laneAt(card, at);
    if (lane === null || lane === "backlog" || lane === "blocked") {
      return [];
    }
    return [{ lane, hours: Math.max(weight(card), LEAST_HOURS) }];
  });
}

/** The finished share of these tickets' hours. */
function hoursShare(tickets: readonly Ticket[]): number {
  function hours(some: readonly Ticket[]): number {
    return some.reduce((sum, t) => sum + t.hours, 0);
  }
  return hours(tickets.filter((t) => isFinishedLane(t.lane))) / hours(tickets);
}

/** Each active minute of the milestone with a fair share of the cap used, before it was done. */
function reckon(
  m: Milestone,
  cards: ReadonlyMap<number, Card>,
  weight: Weight,
  reading: Reading,
): Reckoned[] {
  let scored: number | null = null;
  return m.polls.flatMap(([at, active]) => {
    const version = m.versions.findLast((v) => v.at <= at);
    if (version === undefined || active === scored) {
      return [];
    }
    const tickets = ticketsAt(version, cards, at, weight);
    const counted = tickets.filter((t) => t.lane !== "needs_terry_action");
    const clock = active / version.cap;
    const hit = landed(m, version.cap, reading);
    const done = tickets.every((t) => isFinishedLane(t.lane));
    if (counted.length === 0 || clock < BLOCK_USED || done || hit === null) {
      return [];
    }
    scored = active;
    const finished = counted.filter((t) => isFinishedLane(t.lane)).length;
    return [
      {
        byCount: finished / counted.length / clock,
        byWeight: hoursShare(counted) / clock,
        landed: hit,
      },
    ];
  });
}

function shareWhere(minutes: readonly Reckoned[], is: (r: Reckoned) => boolean): string {
  return percent(minutes.filter(is).length / minutes.length);
}

type Boards = ReadonlyMap<string, ReadonlyMap<number, Card>>;

/** How many tickets carry an estimate, how big the estimates are, and how the real time compares. */
function writtenEstimates(all: readonly Milestone[], boards: Boards): Figures {
  const cards = boards.get("agentspace") ?? new Map<number, Card>();
  const listed = new Set(
    all
      .filter((m) => m.project === "agentspace")
      .flatMap((m) => m.versions.flatMap((v) => v.tickets)),
  );
  const estimates = [...listed].map((t) => cards.get(t)?.estimate ?? null);
  const written = estimates.filter((e) => e !== null);
  const middling = written.filter((e) => e >= 1.5 && e <= 2.75);
  const elsewhere = [...boards]
    .filter(([project]) => project !== "agentspace")
    .flatMap(([, b]) => [...b.values()])
    .filter((c) => c.estimate !== null);
  const ratios = [...cards.values()]
    .filter((c) => c.estimate !== null && inProgressHours(c) > 0)
    .map((c) => inProgressHours(c) / (c.estimate as number));
  return [
    ["agentspace tickets with an estimate", `${written.length} of ${estimates.length}`],
    ["Estimates from 1.5 to 2.75 hours", String(middling.length)],
    ["Cards with an estimate elsewhere", String(elsewhere.length)],
    [
      "In Progress over estimate, p10 / median / p90",
      [0.1, 0.5, 0.9].map((q) => quantile(ratios, q).toFixed(2)).join(" / "),
    ],
  ];
}

function finding4(all: readonly Milestone[], boards: Boards, reading: Reading): Figures {
  const cards = boards.get("agentspace") ?? new Map<number, Card>();
  let scored = ended(all).filter(
    (m) => m.project === "agentspace" && (m.versions.at(-1)?.tickets.length ?? 0) >= 3,
  );
  let judgedBy = reading;
  if (reading === "first_version") {
    // For this finding alone the first version took an unfinished milestone's hours at its last
    // minute, not at its last report.
    scored = scored.map((m) => ({ ...m, finishActive: m.finishActive ?? m.endActive }));
    judgedBy = "board";
  }
  function right(weight: Weight): string {
    return (["release", "turn"] as const)
      .map((kind) => {
        const minutes = ofKind(scored, kind).flatMap((m) => reckon(m, cards, weight, judgedBy));
        return shareWhere(minutes, (r) => r.byWeight >= 1 === r.landed);
      })
      .join(" / ");
  }
  function estimated(c: Card): number {
    return c.estimate ?? 1;
  }
  const both = scored.flatMap((m) => reckon(m, cards, estimated, judgedBy));
  const changes = both.map((r) => Math.abs(r.byCount - r.byWeight));
  return [
    ...writtenEstimates(all, boards),
    ["Right side, releases / turns, each ticket counts one", right(() => 1)],
    ["Right side, releases / turns, its written estimate", right(estimated)],
    ["Right side, releases / turns, its real hours", right(inProgressHours)],
    [
      "Minutes on the same side of 1.00 by estimate",
      shareWhere(both, (r) => r.byCount >= 1 === r.byWeight >= 1),
    ],
    ["Median change to RTR by estimate", quantile(changes, 0.5).toFixed(2)],
  ];
}

export { finding4 };
