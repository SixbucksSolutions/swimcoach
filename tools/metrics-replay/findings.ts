// Recomputes the figures of findings 1 to 5 in docs/planning/v0.08-metrics-data.md. Pure.

import type { Lanes } from "../../src/contract.ts";
import { finishedOf, totalOf } from "../../src/metrics/core.ts";
import { archivedAt, laneAt } from "./board.ts";
import type { BoardLane, Card, Kind, Milestone, ReplayReport } from "./model.ts";
import { landed, type Reading } from "./outcome.ts";
import { ACTIVE_PACE_ONLY, DECIDED_RULES, TODAYS_NUMBERS, TODAYS_RULES, WHOLE } from "./rules.ts";
import {
  callShare,
  minutesOf,
  percent,
  quantile,
  type Run,
  runAll,
  shareOf,
  timeShares,
} from "./shares.ts";

/** A figure's name and its value as text, in a fixed order, so two runs line up. */
export type Figures = readonly (readonly [name: string, value: string])[];

/** Midnight after 2026-12-04 Eastern: the line between the two halves. */
export const HALF_LINE = Date.parse("2026-12-05T05:00:00Z") / 1000;
const SECONDS_PER_HOUR = 3600;
const RTR_FALL = -0.05;
const SHARP = 0.2;

export function ofKind(all: readonly Milestone[], kind: Kind): Milestone[] {
  return all.filter((m) => m.kind === kind && m.reports.length > 0);
}

export function ended(all: readonly Milestone[]): Milestone[] {
  return all.filter((m) => m.end !== null);
}

function landedShare(runs: readonly Run[], call: "on_time" | "running_late", r: Reading): string {
  const share = callShare(runs, call, r);
  const text = percent(share.landed / share.known);
  if (r === "first_version") {
    return text;
  }
  return `${text} of ${share.known}, ${share.unknown} unknown`;
}

function bothCalls(runs: readonly Run[], reading: Reading): string {
  return `${landedShare(runs, "on_time", reading)} / ${landedShare(runs, "running_late", reading)}`;
}

export function totals(all: readonly Milestone[]): Figures {
  const reports = all.reduce((n, m) => n + m.reports.length, 0);
  return [
    ["Milestones", String(all.length)],
    ["Releases / turns", `${ofKind(all, "release").length} / ${ofKind(all, "turn").length}`],
    ["Reports", String(reports)],
    [
      "Ended releases / turns",
      `${ended(ofKind(all, "release")).length} / ${ended(ofKind(all, "turn")).length}`,
    ],
  ];
}

export function finding1(all: readonly Milestone[], reading: Reading): Figures {
  const releases = runAll(ofKind(all, "release"), TODAYS_RULES, TODAYS_NUMBERS);
  const minutes = releases.flatMap(minutesOf);
  const late = minutes.filter((m) => m.reason === "running_late");
  const stood = late.filter((m) => m.row.metrics.trend?.pace === null).length;
  const stalled = minutes.filter((m) => m.reason === "stalled");
  const idle = stalled.filter((m) => m.row.report.lanes.in_progress === 0).length;
  const figures: [string, string][] = [
    ["Releases' time Running late", percent(shareOf(timeShares(releases), "yellow/running_late"))],
    ["Of it, the clock had not moved in the look-back", percent(stood / late.length)],
    ["Stalled time with nothing In Progress", percent(idle / stalled.length)],
  ];
  const looks = [
    ["60 wall-clock minutes", TODAYS_RULES, 60],
    ["60 active minutes", ACTIVE_PACE_ONLY, 60],
    ["240 active minutes", ACTIVE_PACE_ONLY, 240],
    ["The whole milestone", ACTIVE_PACE_ONLY, WHOLE],
  ] as const;
  for (const kind of ["release", "turn"] as const) {
    for (const [name, rules, lookBack] of looks) {
      const runs = runAll(ended(ofKind(all, kind)), rules, { ...TODAYS_NUMBERS, lookBack });
      figures.push([`On time / Running late landed, ${kind}s, ${name}`, bothCalls(runs, reading)]);
    }
  }
  return figures;
}

interface Wait {
  readonly first: ReplayReport;
  readonly last: ReplayReport;
  readonly hours: number;
}

/** Each stretch of reports with a card in Needs Terry. */
function waitsOf(m: Milestone): Wait[] {
  const waits: Wait[] = [];
  let first: ReplayReport | null = null;
  m.reports.forEach((report, i) => {
    if (report.lanes.needs_terry === 0) {
      return;
    }
    first ??= report;
    const next = m.reports[i + 1];
    if (next === undefined || next.lanes.needs_terry === 0) {
      const until = next?.at ?? m.end ?? report.at + 600;
      waits.push({ first, last: report, hours: (until - first.at) / SECONDS_PER_HOUR });
      first = null;
    }
  });
  return waits;
}

const leftOut = (lanes: Lanes): Lanes => ({ ...lanes, needs_terry: 0 });

function rtrOf(r: ReplayReport, lanes: Lanes): number {
  return finishedOf(lanes) / totalOf(lanes) / (r.active / r.cap);
}

export function finding2(all: readonly Milestone[]): Figures {
  const waits = all.flatMap(waitsOf);
  const hours = waits.map((w) => w.hours);
  const minutes = runAll(all, TODAYS_RULES, TODAYS_NUMBERS)
    .flatMap(minutesOf)
    .filter((m) => m.row.report.lanes.needs_terry > 0);
  const stopped = minutes.filter((m) => m.row.report.lanes.in_progress === 0).length;
  const finished = minutes.filter((m) => {
    const lanes = leftOut(m.row.report.lanes);
    return totalOf(lanes) > 0 && finishedOf(lanes) === totalOf(lanes);
  }).length;
  const big = waits.filter((w) => totalOf(w.first.lanes) >= 3 && w.first.active > 0);
  const fell = (read: (lanes: Lanes) => Lanes): number =>
    big.filter(
      (w) => rtrOf(w.last, read(w.last.lanes)) - rtrOf(w.first, read(w.first.lanes)) < RTR_FALL,
    ).length;
  const raises = big
    .filter((w) => totalOf(leftOut(w.first.lanes)) > 0)
    .map((w) => rtrOf(w.first, leftOut(w.first.lanes)) - rtrOf(w.first, w.first.lanes));
  return [
    ["Waits in Needs Terry", String(waits.length)],
    ["Median wait, minutes", String(Math.round(quantile(hours, 0.5) * 60))],
    ["One wait in ten is over, hours", quantile(hours, 0.9).toFixed(1)],
    ["Waiting time with the active clock stopped", percent(stopped / minutes.length)],
    ["Waits where RTR fell over 0.05, as counted today", `${fell((l) => l)} of ${big.length}`],
    ["The same with Needs Terry left out", String(fell(leftOut))],
    ["Median raise from leaving them out", `${quantile(raises, 0.5).toFixed(2)} of ${raises.length}`],
    ["Raises of 0.20 or more", String(raises.filter((r) => r >= SHARP).length)],
    ["Hours a card would be Done rather than red", String(Math.round(finished / 60))],
  ];
}

export function finding3(all: readonly Milestone[], reading: Reading): Figures {
  const capAt = (m: Milestone, i: number): number => m.reports.at(i)?.cap ?? 0;
  const raised = (kind: Kind): string => {
    const some = ofKind(all, kind);
    return `${some.filter((m) => capAt(m, -1) > capAt(m, 0)).length} of ${some.length}`;
  };
  const releases = ended(ofKind(all, "release"));
  const inside = (i: number): string => {
    const hits = releases.map((m) => landed(m, capAt(m, i), reading));
    return `${hits.filter((h) => h === true).length} of ${hits.filter((h) => h !== null).length}`;
  };
  return [
    ["Releases with the cap raised", raised("release")],
    ["Turns with the cap raised", raised("turn")],
    ["Ended releases inside their first cap", inside(0)],
    ["Ended releases inside their last cap", inside(-1)],
  ];
}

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

interface Weighed {
  readonly right: number;
  readonly minutes: number;
  readonly gaps: readonly number[];
  readonly sameSide: number;
}

/** Scores each active minute by whether RTR, with tickets weighed, was on the side that landed. */
function weigh(
  milestones: readonly Milestone[],
  cards: ReadonlyMap<number, Card>,
  weight: (c: Card) => number,
  reading: Reading,
): Weighed {
  const out = { right: 0, minutes: 0, gaps: [] as number[], sameSide: 0 };
  for (const m of milestones) {
    const version = (at: number) => m.versions.findLast((v) => v.at <= at) ?? m.versions[0];
    let scored: number | null = null;
    for (const [at, active] of m.polls) {
      const now = version(at);
      const seen = (now?.tickets ?? [])
        .map((t) => cards.get(t))
        .filter((c) => c !== undefined)
        .filter((c) => !archivedAt(c, at))
        .map((c) => ({ lane: laneAt(c, at) as BoardLane, hours: Math.max(weight(c), LEAST_HOURS) }))
        .filter((c) => c.lane && c.lane !== "backlog" && c.lane !== "blocked");
      const cap = now?.cap ?? 0;
      const clock = active / cap;
      const counted = seen.filter((c) => c.lane !== "needs_terry_action");
      const isDone = (c: { readonly lane: BoardLane }): boolean =>
        c.lane === "ready_for_review" || c.lane === "completed";
      const hit = landed(m, cap, reading);
      if (
        counted.length === 0 ||
        clock < BLOCK_USED ||
        seen.every(isDone) ||
        active === scored ||
        hit === null
      ) {
        continue;
      }
      scored = active;
      const sum = (list: typeof counted): number => list.reduce((s, c) => s + c.hours, 0);
      const byCount = counted.filter(isDone).length / counted.length / clock;
      const byWeight = sum(counted.filter(isDone)) / sum(counted) / clock;
      out.minutes += 1;
      out.gaps.push(Math.abs(byCount - byWeight));
      out.sameSide += Number(byCount >= 1 === byWeight >= 1);
      out.right += Number(byWeight >= 1 === hit);
    }
  }
  return out;
}

export function finding4(
  all: readonly Milestone[],
  boards: ReadonlyMap<string, ReadonlyMap<number, Card>>,
  reading: Reading,
): Figures {
  const cards = boards.get("agentspace") ?? new Map<number, Card>();
  const listed = new Set(
    all
      .filter((m) => m.project === "agentspace")
      .flatMap((m) => m.versions.flatMap((v) => v.tickets)),
  );
  const estimates = [...listed].map((t) => cards.get(t)?.estimate ?? null);
  const written = estimates.filter((e) => e !== null);
  const elsewhere = [...boards]
    .filter(([project]) => project !== "agentspace")
    .flatMap(([, b]) => [...b.values()])
    .filter((c) => c.estimate !== null).length;
  const ratios = [...cards.values()]
    .filter((c) => c.estimate !== null && inProgressHours(c) > 0)
    .map((c) => inProgressHours(c) / (c.estimate as number));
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
  const right = (weight: (c: Card) => number): string =>
    (["release", "turn"] as const)
      .map((kind) => {
        const w = weigh(ofKind(scored, kind), cards, weight, judgedBy);
        return percent(w.right / w.minutes);
      })
      .join(" / ");
  const estimated = (c: Card): number => c.estimate ?? 1;
  const both = weigh(scored, cards, estimated, judgedBy);
  return [
    ["agentspace tickets with an estimate", `${written.length} of ${estimates.length}`],
    ["Estimates from 1.5 to 2.75 hours", String(written.filter((e) => e >= 1.5 && e <= 2.75).length)],
    ["Cards with an estimate elsewhere", String(elsewhere)],
    ["Right side, releases / turns, each ticket counts one", right(() => 1)],
    ["Right side, releases / turns, its written estimate", right(estimated)],
    ["Right side, releases / turns, its real hours", right(inProgressHours)],
    ["Minutes on the same side of 1.00 by estimate", percent(both.sameSide / both.minutes)],
    ["Median change to RTR by estimate", quantile(both.gaps, 0.5).toFixed(2)],
    [
      "In Progress over estimate, p10 / median / p90",
      [0.1, 0.5, 0.9].map((q) => quantile(ratios, q).toFixed(2)).join(" / "),
    ],
  ];
}

export function finding5(all: readonly Milestone[], reading: Reading): Figures {
  const releases = ended(ofKind(all, "release"));
  const columns = [
    ["today", TODAYS_RULES, 60],
    ["240 active minutes", DECIDED_RULES, 240],
    ["whole milestone", DECIDED_RULES, WHOLE],
  ] as const;
  const figures: [string, string][] = [];
  for (const [name, rules, lookBack] of columns) {
    const numbers = { ...TODAYS_NUMBERS, lookBack };
    const runs = runAll(releases, rules, numbers);
    const shares = timeShares(runs);
    const of = (key: string): string => percent(shareOf(shares, key));
    const turns = runAll(ended(ofKind(all, "turn")), rules, numbers);
    const half = (early: boolean): string => {
      const some = runs.filter((r) => (r.milestone.end as number) < HALF_LINE === early);
      return `${some.length}: ${landedShare(some, "running_late", reading)}`;
    };
    figures.push(
      [`Green, ${name}`, of("green")],
      [`Yellow, running late, ${name}`, of("yellow/running_late")],
      [`Yellow, no ticket moved, ${name}`, of("yellow/stalled")],
      [`Yellow, toss-up, ${name}`, of("yellow/toss_up")],
      [`Red, ${name}`, of("red")],
      [`Gray, ${name}`, of("gray")],
      [`Color changes per release, ${name}`, shares.changesPerMilestone.toFixed(1)],
      [`On time landed, ${name}`, landedShare(runs, "on_time", reading)],
      [`Running late landed, ${name}`, landedShare(runs, "running_late", reading)],
      [`Running late landed, releases ended by December 4, ${name}`, half(true)],
      [`Running late landed, releases ended later, ${name}`, half(false)],
      [`Running late landed, turns, ${name}`, landedShare(turns, "running_late", reading)],
    );
  }
  return figures;
}
