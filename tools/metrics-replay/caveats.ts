// Two tables pick.ts prints after the picks are made, so what qualifies them can be reproduced: the
// picks against a card that always says "on time", and what the looser too-early gates let through.

import { HALF_NAMES, HALVES, KIND_NAMES, KINDS } from "./choices.ts";
import { print } from "./cli.ts";
import { compare } from "./decide.ts";
import { HALF_LINE, ofKind } from "./findings.ts";
import type { Milestone } from "./model.ts";
import { type Numbers, TODAYS_NUMBERS } from "./numbers.ts";
import { landed } from "./outcome.ts";
import type { Row } from "./row.ts";
import { DECIDED_RULES, runMilestone } from "./rules.ts";
import { arrowPlain, type PairScore, scorePair } from "./score.ts";
import { percent, signed, table } from "./shares.ts";

/** The same reports on a card that says "on time" wherever it is not red or done. */
function alwaysOnTime(rows: readonly Row[]): Row[] {
  return rows.map((row) => {
    if (row.verdict.color === "red" || row.verdict.color === "done") {
      return row;
    }
    return { ...row, verdict: { ...row.verdict, color: "green", reason: "on_time" } };
  });
}

/** The cost of the candidate's card beside the base's, over the same reports of one milestone. */
function costs(milestone: Milestone, base: readonly Row[], candidate: readonly Row[]): PairScore[] {
  const scored = scorePair({ milestone, base, candidate }, "card_cost", TODAYS_NUMBERS.plain);
  return scored === null ? [] : [scored];
}

function alwaysTable(milestones: readonly Milestone[], picked: Numbers): void {
  const runs = milestones.map((milestone) => {
    const today = runMilestone(milestone, DECIDED_RULES, TODAYS_NUMBERS);
    return {
      milestone,
      picks: costs(milestone, today, runMilestone(milestone, DECIDED_RULES, picked)),
      always: costs(milestone, today, alwaysOnTime(today)),
    };
  });
  const rows = HALVES.flatMap((half) =>
    KINDS.map((kind) => {
      const some = runs.filter(
        ({ milestone: m }) =>
          m.kind === kind && (m.end as number) < HALF_LINE === (half === "pick"),
      );
      const picks = compare(some.flatMap((r) => r.picks));
      const always = compare(some.flatMap((r) => r.always));
      const label = `${HALF_NAMES[half]}, ${kind}s`;
      if (picks === null || always === null) {
        return [label, "0", "-", "-", "-", "-", "-"];
      }
      return [
        label,
        String(picks.milestones),
        picks.base.toFixed(3),
        picks.candidate.toFixed(3),
        always.candidate.toFixed(3),
        signed(picks.mean),
        `${signed(picks.low)} to ${signed(picks.high)}`,
      ];
    }),
  );
  const head = [
    "Half and kind",
    "Milestones",
    "Today's numbers",
    "Picked numbers",
    "Always on time",
    "Picked minus today's",
    "90% interval",
  ];
  print();
  print("For context, against a card that always says on time. Score: card_cost, lower is better:");
  print(table([head, ...rows]));
}

/** What a set of reports with a trend said, and how often it came true. */
interface GateCount {
  readonly reports: number;
  readonly sharp: number;
  /** Up and down arrows with 60 active minutes after them, and those RTR then followed. */
  readonly arrows: number;
  readonly arrowsRight: number;
  /** Reports that say "on time" and whose outcome is known, and those that landed. */
  readonly onTime: number;
  readonly onTimeLanded: number;
}

/**
 * The milestone's reports with a trend under the picked gates, in ratio mode and before it was done,
 * one for each step of its active hours: `kept` have a trend under today's gates too, and `added` are
 * those only the picked gates let through. Both runs are of the same reports.
 */
function splitByGate(
  today: readonly Row[],
  picked: readonly Row[],
): { readonly kept: readonly number[]; readonly added: readonly number[] } {
  let active: number | null = null;
  const seen = picked.flatMap((row, i) => {
    const { verdict, metrics, report } = row;
    const counts =
      verdict.mode === "ratio" && verdict.color !== "done" && metrics.trend_bin !== null;
    if (!counts || report.active === active) {
      return [];
    }
    ({ active } = report);
    return [i];
  });
  return {
    kept: seen.filter((i) => today[i]?.metrics.trend_bin !== null),
    added: seen.filter((i) => today[i]?.metrics.trend_bin === null),
  };
}

function countGate(m: Milestone, rows: readonly Row[], which: readonly number[]): GateCount {
  const some = which.map((i) => rows[i] as Row);
  // 0 is right and 1 is wrong; a flat arrow scores between them and is not counted.
  const arrows = which.map((i) => arrowPlain(rows, i)).filter((s) => s === 0 || s === 1);
  const onTime = some
    .filter((r) => r.metrics.call === "on_time")
    .map((r) => landed(m, r.report.cap))
    .filter((hit) => hit !== null);
  return {
    reports: some.length,
    sharp: some.filter((r) => r.metrics.trend_bin?.startsWith("sharp")).length,
    arrows: arrows.length,
    arrowsRight: arrows.filter((s) => s === 0).length,
    onTime: onTime.length,
    onTimeLanded: onTime.filter(Boolean).length,
  };
}

function gateRow(label: string, counts: readonly GateCount[]): string[] {
  function sum(key: keyof GateCount): number {
    return counts.reduce((n, c) => n + c[key], 0);
  }
  function share(part: keyof GateCount, whole: keyof GateCount): string {
    return `${sum(part)} of ${sum(whole)} (${percent(sum(part) / sum(whole))})`;
  }
  return [
    label,
    String(sum("reports")),
    share("sharp", "reports"),
    share("arrowsRight", "arrows"),
    share("onTimeLanded", "onTime"),
  ];
}

function gateTable(milestones: readonly Milestone[], picked: Numbers): void {
  const rows = KINDS.flatMap((kind) => {
    const runs = ofKind(milestones, kind).map((m) => {
      const after = runMilestone(m, DECIDED_RULES, picked);
      const { kept, added } = splitByGate(runMilestone(m, DECIDED_RULES, TODAYS_NUMBERS), after);
      return { kept: countGate(m, after, kept), added: countGate(m, after, added) };
    });
    return [
      gateRow(
        `${KIND_NAMES[kind]}, today's gates too`,
        runs.map((r) => r.kept),
      ),
      gateRow(
        `${KIND_NAMES[kind]}, only the picked gates`,
        runs.map((r) => r.added),
      ),
    ];
  });
  const head = [
    "Reports with a trend",
    "Reports",
    "Sharp arrows",
    "Arrows right",
    "On time, landed",
  ];
  print();
  print("For context, what the looser gates add, one report for each step of active hours:");
  print(table([head, ...rows]));
}

export { alwaysOnTime, alwaysTable, countGate, gateTable, splitByGate };
