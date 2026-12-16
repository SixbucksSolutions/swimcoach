// The black-box live suite (localswim #0093): a report sent by the real command shows on the real page.
// Run it from the repository root:
//
//   node acceptance/live/run.ts --command <word> [--command <word> ...] --config <file>
//
// --command gives the command under test, one word each time: --command node --command cli/swimcoach.ts.
// --config is a file in the CLI's shape (contract/cli.md section 5). The command gets the same file, and
// the page is loaded from its url.
// --browser webkit (default) or chrome, as in the UI suite.
// --allow-remote lets it run on a service that is not on this machine. It turns a card red there.
import process from "node:process";
import { after, before, describe, it } from "node:test";
import { parseArgs } from "node:util";
import { loadConfig } from "../api/config.ts";
import { expectLiveRows } from "../ui/ledger.ts";
import { cases, type LiveCase } from "./cases.ts";
import { refusalOf } from "./guard.ts";
import { type Live, type LiveOptions, startLive } from "./live.ts";

const USAGE =
  "Usage: node acceptance/live/run.ts --command <word> [--command <word> ...] --config <file> [--browser webkit|chrome] [--allow-remote]\n";
const USAGE_ERROR = 2;
/** A case waits twice at most, so this is reached only by something that hangs. */
const LIMIT = { timeout: 120_000 };

function fail(message: string): never {
  process.stderr.write(`${message}\n${USAGE}`);
  process.exit(USAGE_ERROR);
}

function readFlags() {
  try {
    return parseArgs({
      options: {
        command: { type: "string", multiple: true, default: [] },
        config: { type: "string" },
        browser: { type: "string", default: "webkit" },
        "allow-remote": { type: "boolean", default: false },
      },
    }).values;
  } catch (error) {
    return fail((error as Error).message);
  }
}

/** Reads the command line and the config file, and refuses a service the suite MUST NOT touch. */
async function readOptions(): Promise<LiveOptions> {
  const { command, config: configPath, browser, "allow-remote": allowRemote } = readFlags();
  if (command.length === 0 || configPath === undefined) {
    fail("The flags --command and --config are required.");
  }
  if (browser !== "webkit" && browser !== "chrome") {
    fail('The flag --browser MUST be "webkit" or "chrome".');
  }
  const loaded = await loadConfig(configPath);
  if (!loaded.ok) {
    fail(loaded.message);
  }
  const refusal = refusalOf(loaded.config.url, allowRemote);
  if (refusal !== undefined) {
    fail(refusal);
  }
  return { config: loaded.config, configPath, command, browserName: browser };
}

const options = await readOptions();
let live: Live | undefined;

async function runCase(entry: LiveCase): Promise<void> {
  await entry.run(live as Live);
}

describe(`swimcoach live acceptance (${options.browserName}, ${new URL(options.config.url).host})`, () => {
  before(async () => {
    live = await startLive(options);
    await live.open();
  }, LIMIT);
  after(async () => {
    await live?.close();
  }, LIMIT);
  for (const entry of cases) {
    expectLiveRows(entry.ids, `case "${entry.title}"`);
    it(`${entry.ids.join(" ")} ${entry.title} [${entry.cites}]`, LIMIT, () => runCase(entry));
  }
});
