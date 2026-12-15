// Step 4: prints every published figure of findings 1 to 5 beside the recomputed ones.

import { join } from "node:path";
import process from "node:process";
import { BOARDS, dataFolder, main, print, readArgs, readStep } from "./cli.ts";
import {
  ended,
  type Figures,
  finding1,
  finding2,
  finding3,
  finding4,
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

function openAtEnd(all: readonly Milestone[]): void {
  for (const kind of ["release", "turn"] as const satisfies readonly Kind[]) {
    const open = ended(ofKind(all, kind)).filter(lastReportOpen);
    print();
    print(`Ended ${kind}s whose last report still had an open card: ${open.length}`);
    const rows = CLASSES.map(([key, label]) => {
      const some = open.filter((m) => m.finishClass === key);
      let names = "";
      if (kind === "release" || key !== "by_end") {
        names = some
          .map((m) => {
            const after = m.finishedAfterHours;
            const late = after === null ? "" : ` (${(after * 60).toFixed(0)} min after)`;
            return `${m.project} ${m.name}${late}`;
          })
          .join(", ");
      }
      return [`  ${label}`, String(some.length), names];
    });
    print(table(rows));
    const lanes = new Map<string, number>();
    for (const m of open) {
      const last = m.reports.at(-1);
      for (const key of ["ready_for_work", "in_progress", "needs_terry"] as const) {
        lanes.set(key, (lanes.get(key) ?? 0) + (last?.lanes[key] ?? 0));
      }
    }
    print(`  Open cards in those last reports: ${[...lanes].map(([k, n]) => `${k} ${n}`).join(", ")}`);
    const still = new Map<string, number>();
    for (const m of open) {
      for (const [lane, n] of Object.entries(m.lanesAtEnd)) {
        if (lane !== "completed" && lane !== "ready_for_review") {
          still.set(lane, (still.get(lane) ?? 0) + n);
        }
      }
    }
    print(`  Open cards at the end itself, on the board: ${[...still].map(([k, n]) => `${k} ${n}`).join(", ") || "None"}`);
  }
}

await main(() => {
  const args = readArgs(process.argv.slice(2), USAGE, ["data"]);
  const folder = dataFolder(args.data);
  const asFirst = readStep<Milestone[]>(folder, "replay-as-first-version.json", "replay.ts");
  const replayed = readStep<Milestone[]>(folder, "replay.json", "replay.ts");
  const boards = new Map(
    Object.keys(BOARDS).map((project): [string, ReadonlyMap<number, Card>] => {
      const { cards } = readStep<BoardFile>(folder, join("boards", `${project}.json`), "fetch.ts");
      return [project, new Map(cards.map((c) => [c.ticket, c]))];
    }),
  );
  print("Findings 1 to 5 of docs/planning/v0.08-metrics-data.md, recomputed");
  print();
  print("Published: the document. First replay: this code on the data as the first version read it,");
  print("and its landing rule. Corrected replay: names that came back split, hours restarted where");
  print("agentspace's reporter restarts them, still the first landing rule. Board: the corrected");
  print("replay with landing read from the board. Last report: landing read from the last report.");
  const sections: readonly [string, (all: readonly Milestone[], r: Reading) => Figures][] = [
    ["The data", totals],
    ["Finding 1", finding1],
    ["Finding 2", finding2],
    ["Finding 3", finding3],
    ["Finding 4", (all, reading) => finding4(all, boards, reading)],
    ["Finding 5", finding5],
  ];
  for (const [title, figures] of sections) {
    const columns = [
      figures(asFirst, "first_version"),
      figures(replayed, "first_version"),
      figures(replayed, "board"),
      figures(replayed, "last_report"),
    ];
    const rows = (columns[0] ?? []).map(([name], i) => [
      name,
      PUBLISHED[name] ?? "Not published",
      ...columns.map((c) => c[i]?.[1] ?? ""),
    ]);
    print();
    print(title);
    print(
      table([
        ["Figure", "Published", "First replay", "Corrected replay", "Board", "Last report"],
        ...rows,
      ]),
    );
  }
  openAtEnd(replayed);
  print();
  print("The same classes on the data as the first version read it:");
  openAtEnd(asFirst);
});
