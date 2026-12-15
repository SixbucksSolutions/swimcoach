// Step 4: prints every published figure of findings 1 to 5 beside the recomputed ones.

import { join } from "node:path";
import process from "node:process";
import { BOARDS, dataFolder, main, print, readArgs, readStep } from "./cli.ts";
import { finding4 } from "./estimates.ts";
import {
  ended,
  type Figures,
  finding1,
  finding2,
  finding3,
  finding5,
  ofKind,
  totals,
} from "./findings.ts";
import type { BoardFile, Card, FinishClass, Kind, Milestone } from "./model.ts";
import type { Reading } from "./outcome.ts";
import { PUBLISHED } from "./published.ts";
import { lastReportOpen } from "./reporter.ts";
import { table } from "./shares.ts";

const USAGE = "node tools/metrics-replay/reproduce.ts --data FOLDER";

const CLASSES: readonly (readonly [FinishClass, string])[] = [
  ["by_end", "Finished by the end"],
  ["within_10_min", "Within 10 minutes after"],
  ["within_2_h", "Within 2 hours after"],
  ["later", "Later"],
  ["never", "Never, up to the cutoff"],
];

/** Sums counts by lane over milestones, as "lane count" text. */
function laneSums(counts: readonly (readonly (readonly [lane: string, n: number])[])[]): string {
  const sums = new Map<string, number>();
  for (const [lane, n] of counts.flat()) {
    sums.set(lane, (sums.get(lane) ?? 0) + n);
  }
  return [...sums].map(([lane, n]) => `${lane} ${n}`).join(", ") || "None";
}

function nameOf(m: Milestone): string {
  if (m.finishedAfterHours === null) {
    return `${m.project} ${m.name}`;
  }
  return `${m.project} ${m.name} (${(m.finishedAfterHours * 60).toFixed(0)} min after)`;
}

const OPEN_LANES = ["ready_for_work", "in_progress", "needs_terry"] as const;
const FINISHED_LANES = ["ready_for_review", "completed"];

function openAtEnd(all: readonly Milestone[]): void {
  for (const kind of ["release", "turn"] as const satisfies readonly Kind[]) {
    const open = ended(ofKind(all, kind)).filter(lastReportOpen);
    print();
    print(`Ended ${kind}s whose last report still had an open card: ${open.length}`);
    const rows = CLASSES.map(([key, label]) => {
      const some = open.filter((m) => m.finishClass === key);
      let names = "";
      if (kind === "release" || key !== "by_end") {
        names = some.map(nameOf).join(", ");
      }
      return [`  ${label}`, String(some.length), names];
    });
    print(table(rows));
    const last = open.map((m) =>
      OPEN_LANES.map((l) => [l, m.reports.at(-1)?.lanes[l] ?? 0] as const),
    );
    print(`  Open cards in those last reports: ${laneSums(last)}`);
    const atEnd = open.map((m) =>
      Object.entries(m.lanesAtEnd).filter(([lane]) => !FINISHED_LANES.includes(lane)),
    );
    print(`  Open cards at the end itself, on the board: ${laneSums(atEnd)}`);
  }
}

/** One finding: each figure as published, then under each reading. */
function printFigures(title: string, columns: readonly Figures[]): void {
  const rows = (columns[0] ?? []).map(([name], i) => [
    name,
    PUBLISHED.get(name) ?? "Not published",
    ...columns.map((c) => c[i]?.[1] ?? ""),
  ]);
  const head = ["Figure", "Published", "First replay", "Corrected replay", "Board", "Last report"];
  print();
  print(title);
  print(table([head, ...rows]));
}

const INTRODUCTION = `Findings 1 to 5 of docs/planning/v0.08-metrics-data.md, recomputed

- Published: The document.
- First replay: This code on the data as the first version read it, with its landing rule.
- Corrected replay: Names that came back are split, and hours start again where agentspace's reporter
  restarts them. Still the first landing rule.
- Board: The corrected replay, with landing read from the board. This is the rule in force.
- Last report: The corrected replay, with landing read from the last report.`;

await main(() => {
  const args = readArgs(process.argv.slice(2), USAGE, ["data"]);
  const folder = dataFolder(args.data);
  const asFirst = readStep<Milestone[]>(folder, "replay-as-first-version.json", "replay.ts");
  const replayed = readStep<Milestone[]>(folder, "replay.json", "replay.ts");
  const boards = new Map(
    [...BOARDS.keys()].map((project): [string, ReadonlyMap<number, Card>] => {
      const { cards } = readStep<BoardFile>(folder, join("boards", `${project}.json`), "fetch.ts");
      return [project, new Map(cards.map((c) => [c.ticket, c]))];
    }),
  );
  print(INTRODUCTION);
  const sections: readonly [string, (all: readonly Milestone[], r: Reading) => Figures][] = [
    ["The data", totals],
    ["Finding 1", finding1],
    ["Finding 2", finding2],
    ["Finding 3", finding3],
    ["Finding 4", (all, reading) => finding4(all, boards, reading)],
    ["Finding 5", finding5],
  ];
  for (const [title, figures] of sections) {
    printFigures(title, [
      figures(asFirst, "first_version"),
      figures(replayed, "first_version"),
      figures(replayed, "board"),
      figures(replayed, "last_report"),
    ]);
  }
  openAtEnd(replayed);
  print();
  print("The same classes on the data as the first version read it:");
  openAtEnd(asFirst);
});
