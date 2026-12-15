// What pick.ts prints around the picks: the check on the variation layer, how the milestones ended,
// and what the cards would have shown.

import { isDeepStrictEqual } from "node:util";
import { THRESHOLDS } from "../../src/contract.ts";
import {
  finishedOf,
  metricsOf,
  type Picture,
  type Reading,
  totalOf,
} from "../../src/metrics/core.ts";
import { HALF_NAMES, HALVES, KIND_NAMES, KINDS } from "./choices.ts";
import { print } from "./cli.ts";
import { HALF_LINE, ofKind } from "./findings.ts";
import type { Milestone } from "./model.ts";
import { metricsWith, type Numbers, TODAYS_NUMBERS, WHOLE } from "./numbers.ts";
import { landed } from "./outcome.ts";
import { expectSameRows, runProduction } from "./production.ts";
import { DECIDED_RULES, runMilestone } from "./rules.ts";
import {
  callShare,
  coverage,
  percent,
  quantile,
  type Run,
  runAll,
  table,
  timeShares,
} from "./shares.ts";

/** A number as the tables show it. */
function name(value: number): string {
  return value === WHOLE ? "Whole" : String(value);
}

/** A milestone's samples up to each report, over all five lanes, in either kind of time. */
function readingsOf(
  m: Milestone,
  inActiveTime: boolean,
): { readonly newest: Picture; readonly samples: readonly Reading[] }[] {
  const samples = m.reports.map((r): Reading => {
    const finished = finishedOf(r.lanes);
    const total = totalOf(r.lanes);
    let { at } = r;
    if (inActiveTime) {
      at = Math.round(r.active * 3600);
    }
    return { at, work: finished / total, clock: r.active / r.cap, finished, total };
  });
  return m.reports.map((r, i) => ({
    newest: {
      finished: finishedOf(r.lanes),
      total: totalOf(r.lanes),
      active_hours: r.active,
      cap_hours: r.cap,
    },
    samples: samples.slice(0, i + 1).filter((s) => s.total > 0 && s.clock > 0),
  }));
}

/** Checks the variation layer against the production code on every report, in both kinds of time. */
function checkLayer(milestones: readonly Milestone[]): void {
  let readings = 0;
  for (const m of milestones) {
    for (const { newest, samples } of [...readingsOf(m, false), ...readingsOf(m, true)]) {
      const ours = metricsWith(newest, samples, TODAYS_NUMBERS);
      if (!isDeepStrictEqual(ours, metricsOf(newest, samples, THRESHOLDS))) {
        throw new Error(`${m.project} ${m.name}: The tool differs from src/metrics.`);
      }
      readings += 1;
    }
  }
  print(
    `Checked: at today's numbers the tool's metrics equal src/metrics exactly on all ${readings} readings.`,
  );
}

/** Checks that the server does what was decided: src/ against DECIDED_RULES, on every report. */
function checkProduction(milestones: readonly Milestone[]): void {
  let reports = 0;
  for (const m of milestones) {
    expectSameRows(m, runProduction(m), runMilestone(m, DECIDED_RULES, TODAYS_NUMBERS));
    reports += m.reports.length;
  }
  print(
    `Checked: src/ gives the decided rules' metrics and verdicts exactly on all ${reports} reports.`,
  );
}

type Setup = readonly [label: string, run: (milestones: readonly Milestone[]) => Run[]];

function shareTables(milestones: readonly Milestone[], setups: readonly Setup[]): void {
  for (const kind of KINDS) {
    const all = setups.map(([, run]) => run(ofKind(milestones, kind)));
    const shares = all.map(timeShares);
    const keys = [...new Set(shares.flatMap((s) => [...s.byReason.keys()]))].toSorted((a, b) =>
      a.localeCompare(b),
    );
    function landing(runs: readonly Run[], call: "on_time" | "running_late" | "toss_up"): string {
      const s = callShare(runs, call, "board");
      return `${percent(s.landed / s.known)} of ${s.known}, ${s.unknown} unknown`;
    }
    print();
    print(`Ended ${kind}s, before they were done:`);
    print(
      table([
        ["", ...setups.map(([label]) => label)],
        ...keys.map((k) => [`Time ${k}`, ...shares.map((s) => percent(s.byReason.get(k) ?? 0))]),
        ["Color changes each", ...shares.map((s) => s.changesPerMilestone.toFixed(1))],
        ["Reports with a call", ...all.map((runs) => percent(coverage(runs)))],
        ["On time, landed", ...all.map((runs) => landing(runs, "on_time"))],
        ["Toss-up, landed", ...all.map((runs) => landing(runs, "toss_up"))],
        ["Running late, landed", ...all.map((runs) => landing(runs, "running_late"))],
      ]),
    );
  }
}

function arrowTable(milestones: readonly Milestone[], picked: Numbers): void {
  const bins = ["sharp_up", "up", "flat", "down", "sharp_down"] as const;
  const looks = [...new Set([picked.lookBack, 60, 240, WHOLE])];
  const rows = KINDS.flatMap((kind) =>
    looks.map((lookBack) => {
      const arrows = runAll(ofKind(milestones, kind), DECIDED_RULES, { ...picked, lookBack })
        .flatMap((r) => r.rows)
        .filter((r) => r.verdict.mode === "ratio" && r.verdict.color !== "done")
        .map((r) => r.metrics.trend_bin)
        .filter((b) => b !== null);
      function share(b: string): string {
        return percent(arrows.filter((a) => a === b).length / arrows.length);
      }
      return [`${KIND_NAMES[kind]}, ${name(lookBack)}`, String(arrows.length), ...bins.map(share)];
    }),
  );
  print();
  print("How often the arrow takes each bin, in ratio mode before done, by look-back:");
  print(table([["Kind and look-back", "Arrows", ...bins], ...rows]));
}

/** Active minutes between one lane change and the next, over the reports. */
function changeGaps(m: Milestone): number[] {
  const gaps: number[] = [];
  let last: number | null = null;
  m.reports.forEach((r, i) => {
    const before = m.reports[i - 1];
    if (before === undefined || JSON.stringify(before.lanes) === JSON.stringify(r.lanes)) {
      return;
    }
    if (last !== null) {
      gaps.push((r.active - last) * 60);
    }
    last = r.active;
  });
  return gaps;
}

function gapTable(milestones: readonly Milestone[]): void {
  const rows = KINDS.map((kind) => {
    const gaps = ofKind(milestones, kind).flatMap(changeGaps);
    function at(q: number): string {
      return quantile(gaps, q).toFixed(0);
    }
    return [KIND_NAMES[kind], String(gaps.length), at(0.5), at(0.75), at(0.9), at(0.95)];
  });
  print();
  print("Active minutes between one lane change and the next:");
  print(table([["Kind", "Gaps", "p50", "p75", "p90", "p95"], ...rows]));
}

function outcomeTable(milestones: readonly Milestone[]): void {
  const rows = HALVES.flatMap((half) =>
    KINDS.map((kind) => {
      const some = milestones.filter(
        (m) => m.kind === kind && (m.end as number) < HALF_LINE === (half === "pick"),
      );
      const last = some.map((m) => landed(m, m.reports.at(-1)?.cap ?? 0));
      function count(v: boolean | null): string {
        return String(last.filter((l) => l === v).length);
      }
      return [
        `${HALF_NAMES[half]}, ${kind}s`,
        String(some.length),
        count(true),
        count(false),
        count(null),
      ];
    }),
  );
  print();
  print("Milestones that ended, and whether they landed inside their last cap:");
  print(table([["", "Ended", "Landed", "Did not", "Unknown"], ...rows]));
}

export {
  arrowTable,
  checkLayer,
  checkProduction,
  gapTable,
  name,
  outcomeTable,
  type Setup,
  shareTables,
};
