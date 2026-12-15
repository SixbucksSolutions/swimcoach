// Step 5: picks the numbers by the rule in docs/planning/v0.08-metrics-data.md, "How the numbers are
// picked", and prints every candidate's scores, intervals and steps.

import { isDeepStrictEqual } from "node:util";
import process from "node:process";
import { THRESHOLDS } from "../../src/contract.ts";
import { computeMetrics, finishedOf, totalOf } from "../../src/metrics/core.ts";
import { dataFolder, main, print, readArgs, readStep } from "./cli.ts";
import {
  compare,
  type Difference,
  type Evidence,
  type Half,
  judge,
  pick,
  RESAMPLES,
  SEED,
  type Verdict,
} from "./decide.ts";
import { ended, HALF_LINE, ofKind } from "./findings.ts";
import type { Kind, Milestone } from "./model.ts";
import { landed } from "./outcome.ts";
import {
  DECIDED_RULES,
  metricsWith,
  type Numbers,
  type Row,
  type Rules,
  runMilestone,
  TODAYS_NUMBERS,
  TODAYS_RULES,
  WHOLE,
} from "./rules.ts";
import { type ScoreName, scorePair } from "./score.ts";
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

const USAGE = "node tools/metrics-replay/pick.ts --data FOLDER";
const KINDS: readonly Kind[] = ["release", "turn"];
const HALVES: readonly Half[] = ["pick", "check"];

interface Choice {
  readonly key: keyof Numbers;
  readonly label: string;
  readonly score: ScoreName;
  readonly candidates: readonly number[];
}

/** In the order they are picked. */
const CHOICES: readonly Choice[] = [
  {
    key: "lookBack",
    label: "Look-back, active minutes",
    score: "brier",
    candidates: [60, 120, 240, WHOLE],
  },
  {
    key: "onTime",
    label: "On time from this chance",
    score: "card_cost",
    candidates: [0.6, 0.7, 0.8, 0.9],
  },
  {
    key: "late",
    label: "Running late to this chance",
    score: "card_cost",
    candidates: [0.1, 0.2, 0.3, 0.4],
  },
  {
    key: "stall",
    label: "Stall, active minutes",
    score: "card_cost",
    candidates: [30, 45, 60, 90, 120],
  },
  {
    key: "history",
    label: "Too early: history, active minutes",
    score: "card_cost",
    candidates: [15, 30, 45, 60],
  },
  {
    key: "block",
    label: "Too early: share of the cap used",
    score: "card_cost",
    candidates: [0.05, 0.1, 0.15, 0.2, 0.25],
  },
  {
    key: "samples",
    label: "Too early: samples in the look-back",
    score: "card_cost",
    candidates: [2, 4, 6],
  },
  { key: "plain", label: "Arrow, plain step", score: "arrow_plain", candidates: [0.05, 0.1, 0.15] },
  {
    key: "sharp",
    label: "Arrow, sharp step",
    score: "arrow_sharp",
    candidates: [0.2, 0.3, 0.4, 0.5],
  },
];

/** Runs each milestone once per set of numbers. */
class Bench {
  readonly milestones: readonly Milestone[];
  readonly #rules: Rules;
  readonly #runs = new Map<string, readonly Row[]>();

  constructor(milestones: readonly Milestone[], rules: Rules = DECIDED_RULES) {
    this.milestones = milestones;
    this.#rules = rules;
  }

  #rows(i: number, numbers: Numbers): readonly Row[] {
    const key = `${i} ${JSON.stringify(numbers)}`;
    const known = this.#runs.get(key);
    if (known !== undefined) {
      return known;
    }
    const rows = runMilestone(this.milestones[i] as Milestone, this.#rules, numbers);
    this.#runs.set(key, rows);
    return rows;
  }

  /** How the candidate's numbers score against the base's, by half and kind. */
  evidence(base: Numbers, candidate: Numbers, score: ScoreName): Evidence {
    const of = (half: Half, kind: Kind): Difference | null => {
      const scores = this.milestones.flatMap((milestone, i) => {
        const inPick = (milestone.end as number) < HALF_LINE;
        if (milestone.kind !== kind || inPick !== (half === "pick")) {
          return [];
        }
        const pair = {
          milestone,
          base: this.#rows(i, base),
          candidate: this.#rows(i, candidate),
        };
        return scorePair(pair, score, base.plain) ?? [];
      });
      return compare(scores);
    };
    return {
      pick: { release: of("pick", "release"), turn: of("pick", "turn") },
      check: { release: of("check", "release"), turn: of("check", "turn") },
    };
  }
}

function name(value: number): string {
  return value === WHOLE ? "whole" : String(value);
}

function signed(value: number): string {
  return `${value < 0 ? "-" : "+"}${Math.abs(value).toFixed(3)}`;
}

/** Each step's result. Steps 2 and 3 ask about a candidate that passed step 1, so they wait for it. */
function stepsOf({ step1, step2, step3 }: Verdict): string[] {
  if (step1.length === 0) {
    return ["Fail", "-", "-"];
  }
  const said = (pass: boolean): string => (pass ? "Pass" : "Fail");
  return [`Pass (${step1.map((k) => `${k}s`).join(", ")})`, said(step2), said(step3)];
}

function evidenceRows(label: string, evidence: Evidence, verdict: Verdict): string[][] {
  return HALVES.flatMap((half) =>
    KINDS.map((kind, k) => {
      const d = evidence[half][kind];
      const head = half === "pick" && k === 0;
      const steps = head
        ? stepsOf(verdict)
        : ["", "", ""];
      const cells =
        d === null
          ? ["0", "-", "-", "-", "-"]
          : [
              String(d.milestones),
              d.base.toFixed(3),
              d.candidate.toFixed(3),
              signed(d.mean),
              `${signed(d.low)} to ${signed(d.high)}`,
            ];
      return [head ? label : "", `${half} half`, `${kind}s`, ...cells, ...steps];
    }),
  );
}

const HEAD = [
  "Candidate",
  "Half",
  "Kind",
  "Milestones",
  "In force",
  "Candidate",
  "Difference",
  "90% interval",
  "Step 1",
  "Step 2",
  "Step 3",
];

/** Picks one number with the earlier picks in force, and prints every candidate. */
function choose(bench: Bench, inForce: Numbers, choice: Choice): Numbers {
  const { key, label, score, candidates } = choice;
  const todays = TODAYS_NUMBERS[key];
  const judged = (candidate: number, over: number): readonly [Evidence, Verdict] => {
    const evidence = bench.evidence(
      { ...inForce, [key]: over },
      { ...inForce, [key]: candidate },
      score,
    );
    return [evidence, judge(evidence)];
  };
  print();
  print(`${label}. Today's number: ${name(todays)}. Score: ${score}, lower is better.`);
  const rows = candidates
    .filter((c) => c !== todays)
    .flatMap((c) => evidenceRows(name(c), ...judged(c, todays)));
  print(table([HEAD, ...rows]));
  const passing = candidates.filter((c) => c !== todays && judged(c, todays)[1].beats);
  const between = passing.flatMap((c) =>
    passing
      .filter((over) => over !== c)
      .map((over) => `${name(c)} over ${name(over)}: ${judged(c, over)[1].beats ? "Yes" : "No"}`),
  );
  if (between.length > 0) {
    print(`Between those that pass, whether one clearly beats the other: ${between.join("; ")}.`);
  }
  const chosen = pick(todays, candidates, (c, over) => judged(c, over)[1].beats);
  const why = chosen === todays ? "No candidate clearly beats it, so it stays" : "It clearly beats today's";
  print(`Picked: ${name(chosen)}. ${why}.`);
  return { ...inForce, [key]: chosen };
}

/** The cutoffs two at a time, for context: the rule reads them one after the other. */
function cutoffPairs(bench: Bench, picked: Numbers): void {
  const inForce = { ...picked, onTime: TODAYS_NUMBERS.onTime, late: TODAYS_NUMBERS.late };
  const rows: string[][] = [];
  for (const onTime of [0.6, 0.7, 0.8, 0.9]) {
    for (const late of [0.1, 0.2, 0.3, 0.4]) {
      if (onTime === TODAYS_NUMBERS.onTime || late === TODAYS_NUMBERS.late) {
        continue;
      }
      const evidence = bench.evidence(inForce, { ...inForce, onTime, late }, "card_cost");
      const verdict = judge(evidence);
      rows.push([
        `${onTime} and ${late}`,
        ...HALVES.flatMap((h) => KINDS.map((k) => signed(evidence[h][k]?.mean ?? 0))),
        stepsOf(verdict).join(", "),
        verdict.beats ? "Yes" : "No",
      ]);
    }
  }
  print();
  print("For context, the two cutoffs changed together, against today's pair:");
  print(
    table([
      [
        "On time and late",
        "Pick, releases",
        "Pick, turns",
        "Check, releases",
        "Check, turns",
        "Steps 1 to 3",
        "Clearly beats",
      ],
      ...rows,
    ]),
  );
}

/** The variation layer against the production code, on every stored sample of every report. */
function checkLayer(milestones: readonly Milestone[]): void {
  let reports = 0;
  for (const m of milestones) {
    for (const rules of [TODAYS_RULES, DECIDED_RULES]) {
      const seen: Parameters<typeof computeMetrics>[1][number][] = [];
      for (const r of m.reports) {
        const total = totalOf(r.lanes);
        const at = rules.paceInActiveTime ? Math.round(r.active * 3600) : r.at;
        if (total > 0 && r.active > 0) {
          const finished = finishedOf(r.lanes);
          seen.push({ at, work: finished / total, clock: r.active / r.cap, finished, total });
        }
        const stored = {
          project: m.project,
          milestone: m.name,
          agent: "claude" as const,
          active_hours: r.active,
          cap_hours: r.cap,
          lanes: r.lanes,
          reported_needs_me: null,
          first_report_at: r.at,
          updated_at: r.at,
          last_move_at: r.at,
        };
        const ours = metricsWith(stored, seen, r.at, TODAYS_NUMBERS);
        if (!isDeepStrictEqual(ours, computeMetrics(stored, seen, r.at, THRESHOLDS))) {
          throw new Error(`${m.project} ${m.name}: the variation layer differs from src/metrics.`);
        }
        reports += 1;
      }
    }
  }
  print(
    `Checked: at today's numbers the tool's metrics equal src/metrics exactly on all ${reports} readings.`,
  );
}

/** Another way to read the rule, or the data, where the text leaves room. */
interface OtherReading {
  readonly label: string;
  readonly bench: Bench;
  readonly eitherWill?: boolean;
  /** Numbers after the cutoffs are picked with only the look-back and the cutoffs in force. */
  readonly apart?: boolean;
}

function picksUnder({ bench, eitherWill, apart }: OtherReading): Numbers {
  let picked = TODAYS_NUMBERS;
  let inForce = TODAYS_NUMBERS;
  for (const { key, score, candidates } of CHOICES) {
    const beats = (candidate: number, over: number): boolean => {
      const base = { ...inForce, [key]: over };
      return judge(bench.evidence(base, { ...base, [key]: candidate }, score), eitherWill).beats;
    };
    picked = { ...picked, [key]: pick(TODAYS_NUMBERS[key], candidates, beats) };
    if (!apart || key === "lookBack" || key === "onTime" || key === "late") {
      inForce = picked;
    }
  }
  return picked;
}

function readingsTable(
  bench: Bench,
  asFirst: readonly Milestone[],
): void {
  const readings: readonly OtherReading[] = [
    { label: "As implemented", bench },
    { label: "Step 3 needs one kind when both passed step 1", bench, eitherWill: true },
    { label: "Later numbers each with only look-back and cutoffs in force", bench, apart: true },
    {
      label: "Paused reports kept as one sample",
      bench: new Bench(bench.milestones, { ...DECIDED_RULES, pausedSamplesOnce: true }),
    },
    { label: "The data as the first version read it", bench: new Bench(asFirst) },
  ];
  print();
  print("For context, what other readings of the rule or the data would pick:");
  print(
    table([
      ["Reading", ...CHOICES.map((c) => c.key)],
      ...readings.map((r) => {
        const picked = picksUnder(r);
        return [r.label, ...CHOICES.map((c) => name(picked[c.key]))];
      }),
    ]),
  );
}

type Setup = readonly [label: string, rules: Rules, numbers: Numbers];

function shareTables(milestones: readonly Milestone[], setups: readonly Setup[]): void {
  for (const kind of KINDS) {
    const all = setups.map(([, rules, numbers]) => runAll(ofKind(milestones, kind), rules, numbers));
    const shares = all.map(timeShares);
    const keys = [...new Set(shares.flatMap((s) => [...s.byReason.keys()]))].toSorted();
    const landing = (runs: readonly Run[], call: "on_time" | "running_late" | "toss_up"): string => {
      const s = callShare(runs, call, "board");
      return `${percent(s.landed / s.known)} of ${s.known}, ${s.unknown} unknown`;
    };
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
      const share = (b: string): string =>
        percent(arrows.filter((a) => a === b).length / arrows.length);
      return [`${kind}s, ${name(lookBack)}`, String(arrows.length), ...bins.map(share)];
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
    const at = (q: number): string => quantile(gaps, q).toFixed(0);
    return [`${kind}s`, String(gaps.length), at(0.5), at(0.75), at(0.9), at(0.95)];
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
      const count = (v: boolean | null): string => String(last.filter((l) => l === v).length);
      return [`${half} half, ${kind}s`, String(some.length), count(true), count(false), count(null)];
    }),
  );
  print();
  print("Milestones that ended, and whether they landed inside their last cap:");
  print(table([["", "Ended", "Landed", "Did not", "Unknown"], ...rows]));
}

await main(() => {
  const args = readArgs(process.argv.slice(2), USAGE, ["data"]);
  const folder = dataFolder(args.data);
  const reported = (file: string): Milestone[] =>
    ended(readStep<Milestone[]>(folder, file, "replay.ts")).filter((m) => m.reports.length > 0);
  const milestones = reported("replay.json");
  print("How the numbers are picked: docs/planning/v0.08-metrics-data.md");
  print();
  print(
    `Every candidate runs under the decided rules. ${RESAMPLES} resamples of whole milestones, seed ${SEED}.`,
  );
  checkLayer(milestones);
  outcomeTable(milestones);
  const bench = new Bench(milestones);
  let picked = TODAYS_NUMBERS;
  for (const choice of CHOICES) {
    picked = choose(bench, picked, choice);
    if (choice.key === "late") {
      cutoffPairs(bench, picked);
    }
  }
  print();
  print("The picks:");
  print(
    table([
      ["Number", "Today", "Picked"],
      ...CHOICES.map((c) => [c.label, name(TODAYS_NUMBERS[c.key]), name(picked[c.key])]),
    ]),
  );
  readingsTable(bench, reported("replay-as-first-version.json"));
  shareTables(milestones, [
    ["Today", TODAYS_RULES, TODAYS_NUMBERS],
    ["Decided, today's numbers", DECIDED_RULES, TODAYS_NUMBERS],
    ["Decided, picked numbers", DECIDED_RULES, picked],
  ]);
  arrowTable(milestones, picked);
  gapTable(milestones);
});
