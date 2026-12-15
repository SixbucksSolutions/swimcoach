// Step 3: replays each milestone minute by minute under its reporter's rules, from the files steps 1
// and 2 wrote, and writes the reports.

import { writeFileSync } from "node:fs";
import { join } from "node:path";
import process from "node:process";
import { BOARDS, dataFolder, main, print, readArgs, readStep, UsageError } from "./cli.ts";
import type { BoardFile, Card, Milestone, NamedMilestone } from "./model.ts";
import { AS_FIRST_VERSION, AS_REPORTED, replayName } from "./reporter.ts";

const USAGE = "node tools/metrics-replay/replay.ts --data FOLDER";

await main(() => {
  const args = readArgs(process.argv.slice(2), USAGE, ["data"]);
  const folder = dataFolder(args.data);
  const { until, milestones } = readStep<{
    readonly until: number;
    readonly milestones: readonly NamedMilestone[];
  }>(folder, "milestones.json", "milestones.ts");
  const boards = new Map<string, ReadonlyMap<number, Card>>();
  for (const project of Object.keys(BOARDS)) {
    const board = readStep<BoardFile>(folder, join("boards", `${project}.json`), "fetch.ts");
    if (board.until !== until) {
      throw new UsageError(
        `${project}'s board and milestones.json have different cutoffs. Run fetch.ts and milestones.ts with the same --until.`,
      );
    }
    boards.set(project, new Map(board.cards.map((c) => [c.ticket, c])));
  }
  const variants = [
    ["replay.json", AS_REPORTED],
    ["replay-as-first-version.json", AS_FIRST_VERSION],
  ] as const;
  for (const [file, options] of variants) {
    const all = milestones.flatMap((m): Milestone[] =>
      replayName(m, boards.get(m.project) ?? new Map(), until, options),
    );
    writeFileSync(join(folder, file), JSON.stringify(all));
    const reports = all.reduce((n, m) => n + m.reports.length, 0);
    print(`${file}: ${all.length} milestones, ${reports} reports.`);
  }
});
