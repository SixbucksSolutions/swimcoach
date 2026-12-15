// Step 5: picks the numbers by the rule in docs/planning/v0.08-metrics-data.md, "How the numbers are
// picked", and prints every candidate's scores, intervals and steps.

import process from "node:process";
import { alwaysTable, gateTable } from "./caveats.ts";
import {
  Bench,
  CHOICES,
  type Choice,
  HALF_NAMES,
  HALVES,
  KIND_NAMES,
  KINDS,
  type OtherReading,
  picksUnder,
} from "./choices.ts";
import { dataFolder, main, print, readArgs, readStep } from "./cli.ts";
import {
  arrowTable,
  checkLayer,
  checkProduction,
  gapTable,
  name,
  outcomeTable,
  shareTables,
} from "./context.ts";
import { type Evidence, judge, pick, RESAMPLES, SEED, type Verdict } from "./decide.ts";
import { ended } from "./findings.ts";
import type { Milestone } from "./model.ts";
import { type Numbers, TODAYS_NUMBERS } from "./numbers.ts";
import { runProduction } from "./production.ts";
import { DECIDED_RULES, TODAYS_RULES } from "./rules.ts";
import { runAll, signed, table } from "./shares.ts";

const USAGE = "node tools/metrics-replay/pick.ts --data FOLDER";

/** Each step's result. Steps 2 and 3 ask about a candidate that passed step 1, so they wait for it. */
function stepsOf({ step1, step2, step3 }: Verdict): string[] {
  if (step1.length === 0) {
    return ["Fail", "-", "-"];
  }
  function said(pass: boolean): string {
    return pass ? "Pass" : "Fail";
  }
  return [`Pass (${step1.map((k) => `${k}s`).join(", ")})`, said(step2), said(step3)];
}

function evidenceRows(label: string, evidence: Evidence, verdict: Verdict): string[][] {
  return HALVES.flatMap((half) =>
    KINDS.map((kind, k) => {
      const d = evidence[half][kind];
      const head = half === "pick" && k === 0;
      const steps = head ? stepsOf(verdict) : ["", "", ""];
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
      return [head ? label : "", HALF_NAMES[half], KIND_NAMES[kind], ...cells, ...steps];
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
  function judged(candidate: number, over: number): readonly [Evidence, Verdict] {
    const evidence = bench.evidence(
      { ...inForce, [key]: over },
      { ...inForce, [key]: candidate },
      score,
    );
    return [evidence, judge(evidence)];
  }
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
  const why =
    chosen === todays ? "No candidate clearly beats it, so it stays" : "It clearly beats today's";
  print(`Picked: ${name(chosen)}. ${why}.`);
  return { ...inForce, [key]: chosen };
}

/** The cutoffs two at a time, for context: the rule reads them one after the other. */
function cutoffPairs(bench: Bench, picked: Numbers): void {
  const inForce = { ...picked, onTime: TODAYS_NUMBERS.onTime, late: TODAYS_NUMBERS.late };
  const rows = [0.6, 0.8, 0.9].flatMap((onTime) =>
    [0.1, 0.2, 0.4].map((late) => {
      const evidence = bench.evidence(inForce, { ...inForce, onTime, late }, "card_cost");
      const verdict = judge(evidence);
      return [
        `${onTime} and ${late}`,
        ...HALVES.flatMap((h) => KINDS.map((k) => signed(evidence[h][k]?.mean ?? 0))),
        stepsOf(verdict).join(", "),
        verdict.beats ? "Yes" : "No",
      ];
    }),
  );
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

function readingsTable(bench: Bench, asFirst: readonly Milestone[]): void {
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

await main(() => {
  const args = readArgs(process.argv.slice(2), USAGE, ["data"]);
  const folder = dataFolder(args.data);
  function reported(file: string): Milestone[] {
    return ended(readStep<Milestone[]>(folder, file, "replay.ts")).filter(
      (m) => m.reports.length > 0,
    );
  }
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
  alwaysTable(milestones, picked);
  gateTable(milestones, picked);
  shareTables(milestones, [
    ["Today", (some) => runAll(some, TODAYS_RULES, TODAYS_NUMBERS)],
    ["Decided, today's numbers", (some) => runAll(some, DECIDED_RULES, TODAYS_NUMBERS)],
    ["Decided, picked numbers", (some) => runAll(some, DECIDED_RULES, picked)],
  ]);
  arrowTable(milestones, picked);
  gapTable(milestones);
  print();
  print("The server as it is now, with nothing of this tool in between (production.ts):");
  // The milestones still open are checked too; the tables below hold only those that ended.
  checkProduction(readStep<Milestone[]>(folder, "replay.json", "replay.ts"));
  shareTables(milestones, [
    ["src/", (some) => some.map((m) => ({ milestone: m, rows: runProduction(m) }))],
  ]);
});
