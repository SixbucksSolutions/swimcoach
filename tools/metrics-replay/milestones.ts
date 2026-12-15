// Step 2: rebuilds every milestone from every commit that touched scripts/milestones.json, in this
// repository and in clones of the other projects'. Git is only read.

import { execFileSync } from "node:child_process";
import { existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import process from "node:process";
import { BOARDS, dataFolder, main, print, REPO, readArgs, readCutoff, UsageError } from "./cli.ts";
import { type Commit, livesOf } from "./history.ts";

const USAGE =
  "node tools/metrics-replay/milestones.ts --data FOLDER --repos FOLDER [--until 2026-12-15T20:30:00Z]";
const FILE = "scripts/milestones.json";

function git(repo: string, args: readonly string[]): string {
  return execFileSync("git", ["-C", repo, ...args], { encoding: "utf8" });
}

/** The commits that reached main, oldest first, up to the cutoff. */
function commitsOf(repo: string, until: number): Commit[] {
  return git(repo, [
    ...["log", "--first-parent", "--reverse", "--format=%H %ct"],
    ...["origin/main", "--", FILE],
  ])
    .split("\n")
    .filter((line) => line !== "")
    .map((line) => line.split(" ") as [string, string])
    .map(([hash, time]) => ({ hash, at: Number(time) }))
    .filter((c) => c.at <= until)
    .map(({ hash, at }) => ({ at, text: git(repo, ["show", `${hash}:${FILE}`]) }));
}

await main(() => {
  const args = readArgs(process.argv.slice(2), USAGE, ["data", "repos"], ["until"]);
  const folder = dataFolder(args.data);
  const until = readCutoff(args.until);
  const all = Object.keys(BOARDS).flatMap((project) => {
    let repo = join(args.repos, project);
    if (project === "swimcoach") {
      repo = REPO;
    }
    if (!existsSync(repo)) {
      throw new UsageError(
        `Missing ${repo}. Clone https://github.com/SixbucksSolutions/${project} there first.`,
      );
    }
    const commits = commitsOf(repo, until);
    const found = livesOf(project, commits);
    const again = found.filter((m) => m.lives.length > 1).map((m) => m.name);
    print(
      `${project}: ${commits.length} commits, ${found.length} milestone names, ` +
        `${again.length} of them removed and added again${again.map((n) => ` ${n}`).join(",")}.`,
    );
    return found;
  });
  writeFileSync(join(folder, "milestones.json"), JSON.stringify({ until, milestones: all }));
});
