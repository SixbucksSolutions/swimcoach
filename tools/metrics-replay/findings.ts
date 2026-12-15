// Recomputes the figures of findings 1 to 5 in docs/planning/v0.08-metrics-data.md. Pure.

import type { Lanes } from "../../src/contract.ts";
import { finishedOf, totalOf } from "../../src/metrics/core.ts";
import type { Kind, Milestone, ReplayReport } from "./model.ts";
import { TODAYS_NUMBERS, WHOLE } from "./numbers.ts";
import { landed, type Reading } from "./outcome.ts";
import { ACTIVE_PACE_ONLY, DECIDED_RULES, TODAYS_RULES } from "./rules.ts";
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
type Figures = readonly (readonly [name: string, value: string])[];

/** Midnight after 2026-12-04 Eastern: the line between the two halves. */
const HALF_LINE = Date.parse("2026-12-05T05:00:00Z") / 1000;
const SECONDS_PER_HOUR = 3600;
const RTR_FALL = -0.05;
const SHARP = 0.2;

function ofKind(all: readonly Milestone[], kind: Kind): Milestone[] {
  return all.filter((m) => m.kind === kind && m.reports.length > 0);
}

function ended(all: readonly Milestone[]): Milestone[] {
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

function totals(all: readonly Milestone[]): Figures {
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

function finding1(all: readonly Milestone[], reading: Reading): Figures {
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

function leftOut(lanes: Lanes): Lanes {
  return { ...lanes, needs_terry: 0 };
}

function rtrOf(r: ReplayReport, lanes: Lanes): number {
  return finishedOf(lanes) / totalOf(lanes) / (r.active / r.cap);
}

function finding2(all: readonly Milestone[]): Figures {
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
  function fell(read: (lanes: Lanes) => Lanes): number {
    return big.filter(
      (w) => rtrOf(w.last, read(w.last.lanes)) - rtrOf(w.first, read(w.first.lanes)) < RTR_FALL,
    ).length;
  }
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
    [
      "Median raise from leaving them out",
      `${quantile(raises, 0.5).toFixed(2)} of ${raises.length}`,
    ],
    ["Raises of 0.20 or more", String(raises.filter((r) => r >= SHARP).length)],
    ["Hours a card would be Done rather than red", String(Math.round(finished / 60))],
  ];
}

function finding3(all: readonly Milestone[], reading: Reading): Figures {
  function capAt(m: Milestone, i: number): number {
    return m.reports.at(i)?.cap ?? 0;
  }
  function raised(kind: Kind): string {
    const some = ofKind(all, kind);
    return `${some.filter((m) => capAt(m, -1) > capAt(m, 0)).length} of ${some.length}`;
  }
  const releases = ended(ofKind(all, "release"));
  function inside(i: number): string {
    const hits = releases.map((m) => landed(m, capAt(m, i), reading));
    return `${hits.filter((h) => h === true).length} of ${hits.filter((h) => h !== null).length}`;
  }
  return [
    ["Releases with the cap raised", raised("release")],
    ["Turns with the cap raised", raised("turn")],
    ["Ended releases inside their first cap", inside(0)],
    ["Ended releases inside their last cap", inside(-1)],
  ];
}

function finding5(all: readonly Milestone[], reading: Reading): Figures {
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
    function of(key: string): string {
      return percent(shareOf(shares, key));
    }
    const turns = runAll(ended(ofKind(all, "turn")), rules, numbers);
    function half(early: boolean): string {
      const some = runs.filter((r) => (r.milestone.end as number) < HALF_LINE === early);
      return `${some.length}: ${landedShare(some, "running_late", reading)}`;
    }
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

export { ended, type Figures, finding1, finding2, finding3, finding5, HALF_LINE, ofKind, totals };
