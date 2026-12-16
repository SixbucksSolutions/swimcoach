// The black-box suite for the `swimcoach` command (localswim #0092). Run it from the repository root:
//
//   node acceptance/cli/run.ts --command <word> [--command <word> ...] --config <file> [--allow-remote]
//
// --command is the command under test, one word each time: --command node --command cli/swimcoach.ts.
// --config is a running service's config file, in the CLI's shape (contract/cli.md section 5).
import { mkdtempSync, rmSync, statSync } from "node:fs";
import { availableParallelism, tmpdir } from "node:os";
import { join, resolve } from "node:path";
import process from "node:process";
import { after, describe, it } from "node:test";
import { parseArgs } from "node:util";
import { loadConfig } from "../api/config.ts";
import { createHarness } from "../api/harness.ts";
import { cases } from "./cases/index.ts";
import { openCase } from "./context.ts";
import { provesNoConfig } from "./preflight.ts";
import type { CliCase } from "./types.ts";

const USAGE =
  "Usage: node acceptance/cli/run.ts --command <word> [--command <word> ...] --config <file> [--allow-remote]\n";
const USAGE_ERROR = 2;
const LOOPBACK: readonly string[] = ["127.0.0.1", "[::1]", "localhost"];
const CASE_TIMEOUT_MS = 120_000;
/** Enough that the 15 s time-out case runs beside all the others. */
const MIN_PARALLEL = 3;
const MAX_PARALLEL = 6;

function fail(message: string): never {
  process.stderr.write(`${message}\n${USAGE}`);
  process.exit(USAGE_ERROR);
}

/** A word that names a file here becomes absolute, because the suite runs the command elsewhere. */
function resolveWord(word: string): string {
  if (statSync(word, { throwIfNoEntry: false })?.isFile() === true) {
    return resolve(word);
  }
  return word;
}

function parseFlags(): { command: string[]; config: string; allowRemote: boolean } {
  try {
    const { values } = parseArgs({
      options: {
        command: { type: "string", multiple: true, default: [] },
        config: { type: "string" },
        "allow-remote": { type: "boolean", default: false },
      },
      strict: true,
    });
    if (values.command.length === 0) {
      fail("The flag --command is required.");
    }
    if (values.config === undefined) {
      fail("The flag --config is required.");
    }
    return {
      command: values.command.map(resolveWord),
      config: resolve(values.config),
      allowRemote: values["allow-remote"],
    };
  } catch (error) {
    // parseArgs' own message names the offending flag and never quotes a file.
    return fail((error as Error).message);
  }
}

const flags = parseFlags();
const loaded = await loadConfig(flags.config);
if (!loaded.ok) {
  fail(loaded.message);
}
const { config } = loaded;
const { host, hostname } = new URL(config.url);
const local = LOOPBACK.includes(hostname);
if (!(local || flags.allowRemote)) {
  fail(
    `The service at ${host} is not on this machine. Give --allow-remote to write to it all the same.`,
  );
}

const root = mkdtempSync(join(tmpdir(), "swimcoach-cli-suite-"));
process.on("exit", () => {
  try {
    rmSync(root, { recursive: true, force: true, maxRetries: 5 });
  } catch {
    // A virus scanner can hold a file open on Windows. That says nothing about the command.
    process.stderr.write(`Warning: the temporary folder ${root} could not be removed.\n`);
  }
});
process.once("SIGINT", () => process.exit(130));
process.once("SIGTERM", () => process.exit(143));
// The clock-free harness refuses to write anything that could touch Terry's own cards (api/guard.ts).
const api = createHarness({ config, suite: "clock-free" });
const service = { config: flags.config, url: config.url, api };

async function runCase(entry: Pick<CliCase, "id" | "run">): Promise<void> {
  const { command } = flags;
  const serviceSecret = config.accessClientSecret;
  const opened = await openCase({ id: entry.id, root, command, service, serviceSecret });
  try {
    await entry.run(opened.cli);
  } finally {
    await opened.close();
  }
}

/** False runs the case; a sentence skips it and says why. */
function skipReason(entry: CliCase): string | false {
  if (local || entry.localOnly === undefined) {
    return false;
  }
  return entry.localOnly;
}

// This MUST finish before any case starts, so it is not a case itself.
await runCase({ id: "preflight", run: provesNoConfig }).catch((error: Error) => {
  fail(error.message);
});

const concurrency = Math.min(MAX_PARALLEL, Math.max(MIN_PARALLEL, availableParallelism()));
describe(`swimcoach command acceptance (run ${api.runId})`, { concurrency }, () => {
  after(() => api.cleanup());
  for (const entry of cases) {
    const options = { skip: skipReason(entry), timeout: CASE_TIMEOUT_MS };
    it(`${entry.id} ${entry.title} [${entry.cites}]`, options, () => runCase(entry));
  }
});
