// Step 1: reads the four projects' boards, read-only, through scripts/localswim.sh, and keeps ticket
// numbers, lanes, times and agentspace's hour estimates. Titles and text never reach the disk.

import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import process from "node:process";
import { cardsOf, type RawActivity, type RawCard } from "./board.ts";
import { BOARDS, dataFolder, main, print, REPO, readArgs, readCutoff, UsageError } from "./cli.ts";
import type { BoardFile, BoardLane } from "./model.ts";

const USAGE = "node tools/metrics-replay/fetch.ts --data FOLDER [--until 2026-12-15T20:30:00Z]";
const PAGE = "200";
const FROM = "2026-10-01 00:00:00+00:00";
const MAX_OUTPUT_BYTES = 256 * 1024 * 1024;

function localswim(args: readonly string[]): unknown {
  try {
    const text = execFileSync(join(REPO, "scripts/localswim.sh"), args, {
      encoding: "utf8",
      maxBuffer: MAX_OUTPUT_BYTES,
      stdio: ["ignore", "pipe", "pipe"],
    });
    return JSON.parse(text);
  } catch (error) {
    const said = String((error as { stderr?: unknown }).stderr ?? (error as Error).message).trim();
    throw new UsageError(`The board could not be read, so nothing more was fetched. ${said}`, {
      cause: error,
    });
  }
}

interface ActivityPage {
  readonly activities: readonly RawActivity[];
  readonly next_cursor: string | null;
  readonly coverage: { readonly to: string; readonly complete: boolean; readonly code: string };
}

function readCards(board: string): RawCard[] {
  const cards: RawCard[] = [];
  let cursor: string | null = null;
  do {
    const more: string[] = cursor === null ? [] : ["--cursor", cursor];
    const page = localswim([
      ...["card", "list", "--archived", "include", "--limit", PAGE],
      ...more,
      board,
    ]) as { readonly cards: readonly RawCard[]; readonly next_cursor: string | null };
    cards.push(...page.cards);
    cursor = page.next_cursor;
  } while (cursor !== null);
  return cards;
}

function readActivity(
  board: string,
  until: string,
): { readonly all: RawActivity[]; readonly coverage: ActivityPage["coverage"] } {
  const all: RawActivity[] = [];
  let to = until;
  let cursor: string | null = null;
  let coverage: ActivityPage["coverage"];
  do {
    const more: string[] = cursor === null ? [] : ["--cursor", cursor];
    const page = localswim([
      ...["activity", "list", "--view", "full", "--limit", PAGE],
      ...more,
      ...[board, FROM, to],
    ]) as ActivityPage;
    all.push(...page.activities);
    ({ coverage } = page);
    // localswim asks for the first page's own end time on every later page.
    ({ to } = coverage);
    cursor = page.next_cursor;
  } while (cursor !== null);
  return { all, coverage };
}

await main(() => {
  const args = readArgs(process.argv.slice(2), USAGE, ["data"], ["until"]);
  const folder = join(dataFolder(args.data), "boards");
  const until = readCutoff(args.until);
  // Activity is read to the present and then cut, so a card whose first move came after the cutoff
  // still shows the lane it was in before that move.
  const now = new Date(Math.floor(Date.now() / 1000) * 1000);
  const nowText = now.toISOString().replace("T", " ").replace(".000Z", "+00:00");
  mkdirSync(folder, { recursive: true });
  for (const [project, board] of BOARDS) {
    const { lanes } = localswim(["board", "get", "--view", "lanes", board]) as {
      readonly lanes: readonly { readonly id: string; readonly key: BoardLane }[];
    };
    const raw = readCards(board);
    const { all, coverage } = readActivity(board, nowText);
    const { cards, gaps } = cardsOf(raw, all, new Map(lanes.map((l) => [l.id, l.key])), until);
    const file: BoardFile = { project, until, cards };
    writeFileSync(join(folder, `${project}.json`), JSON.stringify(file));
    const moves = cards.reduce((n, c) => n + c.moves.length, 0);
    const archived = cards.filter((c) => c.archives.length > 0).length;
    const estimates = cards.filter((c) => c.estimate !== null).length;
    print(
      `${project}: ${cards.length} cards, ${moves} lane moves, ${archived} ever archived, ` +
        `${estimates} with an hour estimate, ${gaps} gaps in the move history. ` +
        `Activity complete: ${coverage.complete} (${coverage.code}).`,
    );
  }
});
