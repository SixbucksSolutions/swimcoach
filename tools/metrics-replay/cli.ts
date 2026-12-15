// Arguments, files and printed tables for the replay tool's programs.

import { existsSync, readFileSync, realpathSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import process from "node:process";
import { parseArgs } from "node:util";

const REPO = resolve(import.meta.dirname, "../..");

/** The same cutoff as the first measurement: nothing after it is read. */
const CUTOFF = "2026-12-15T20:30:00Z";

/** Where the projects live: their board IDs, which are names and not secrets. */
const BOARDS: ReadonlyMap<string, string> = new Map([
  ["agentspace", "c74ddc68-9c3a-4434-8435-563c596d3229"],
  ["ItineraryWatch", "0f5ee483-43ae-4600-ab80-bc54f28f87ed"],
  ["MileageDollarTracker", "1b4fa946-1b22-493d-8927-df805bb07f22"],
  ["swimcoach", "62728944-eac7-482c-bd46-4d8f206e5381"],
]);

/** An error whose message is meant for the person running the tool. */
class UsageError extends Error {}

function print(line = ""): void {
  process.stdout.write(`${line}\n`);
}

/** Runs a program, turning a UsageError into one plain line and exit 2. */
async function main(run: () => Promise<void> | void): Promise<void> {
  try {
    await run();
  } catch (error) {
    if (!(error instanceof UsageError)) {
      throw error;
    }
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 2;
  }
}

/** The nearest folder at or above `path` that exists, with links followed. */
function realFolder(path: string): string {
  let folder = path;
  while (!existsSync(folder)) {
    folder = dirname(folder);
  }
  return join(realpathSync(folder), relative(folder, path));
}

/**
 * The command line's named arguments, each of which takes a value. `required` ones MUST be given;
 * anything else on the line is refused.
 */
function readArgs<const R extends string, const O extends string = never>(
  argv: readonly string[],
  usage: string,
  required: readonly R[],
  optional: readonly O[] = [],
): Record<R, string> & Partial<Record<O, string>> {
  const names = [...required, ...optional];
  let values: Record<string, unknown>;
  try {
    ({ values } = parseArgs({
      args: [...argv],
      options: Object.fromEntries(names.map((n) => [n, { type: "string" as const }])),
      strict: true,
      allowPositionals: false,
    }));
  } catch (error) {
    throw new UsageError(`${(error as Error).message}\nUsage: ${usage}`, { cause: error });
  }
  for (const name of required) {
    if (!values[name]) {
      throw new UsageError(`Missing --${name}.\nUsage: ${usage}`);
    }
  }
  return values as Record<R, string> & Partial<Record<O, string>>;
}

/** The data folder, refused when it is inside this repository: raw data MUST NOT be committed. */
function dataFolder(path: string): string {
  const folder = realFolder(resolve(path));
  const inside = relative(realpathSync(REPO), folder);
  if (inside === "" || !(inside.startsWith("..") || resolve(inside) === inside)) {
    throw new UsageError(`The data folder MUST be outside the repository: ${folder}`);
  }
  return folder;
}

/** The cutoff in whole seconds since the epoch. */
function readCutoff(text: string | undefined): number {
  const ms = Date.parse(text ?? CUTOFF);
  if (Number.isNaN(ms)) {
    throw new UsageError(`Not a time: ${text}. Give it as ${CUTOFF}.`);
  }
  return Math.floor(ms / 1000);
}

/** A JSON file an earlier step wrote. */
function readStep<T>(folder: string, file: string, madeBy: string): T {
  const path = join(folder, file);
  if (!existsSync(path)) {
    throw new UsageError(`Missing ${path}. Run ${madeBy} first.`);
  }
  return JSON.parse(readFileSync(path, "utf8")) as T;
}

export {
  BOARDS,
  CUTOFF,
  dataFolder,
  main,
  print,
  REPO,
  readArgs,
  readCutoff,
  readStep,
  UsageError,
};
