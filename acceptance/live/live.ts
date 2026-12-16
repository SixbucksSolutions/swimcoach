// What the live suite's cases share: the real page, open once for the whole run, and the real command.
//
// Nothing is intercepted and no clock is installed. The service stamps reports with the real time, and a
// faked page clock is what makes a UI case race its own polls (docs/qualification/webkit-host-failures.md,
// E1). The price is up to one 5 s poll (UX-232) for each thing a case waits to see.
import assert from "node:assert/strict";
import { type ExecFileException, execFile } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import process from "node:process";
import type { Page } from "playwright";
import type { Config } from "../api/config.ts";
import { type AcceptanceHarness, createHarness } from "../api/harness.ts";
import { errorCode, STATE_PATH } from "../api/transport.ts";
import { waitFor } from "../ui/cases/overview-nav.ts";
import { type CardInfo, cardsOf } from "../ui/cases/overview-probe.ts";
import { displayOf, textOf } from "../ui/cases/project-support.ts";
import { type BrowserName, contextFor, launch } from "../ui/harness.ts";

/** Every case follows this one milestone, so each step changes the card the step before it left. */
const MILESTONE = "T01";
/** Three polls and some room. The waits between looks are what count, so a slow host gets longer. */
const SEEN_WITHIN_MS = 18_000;
/** Past the command's own 15 s timeout (cli.md section 4). */
const COMMAND_LIMIT_MS = 30_000;

interface LiveOptions {
  readonly config: Config;
  readonly configPath: string;
  /** The command under test, one word each, such as ["node", "cli/swimcoach.ts"]. */
  readonly command: readonly string[];
  readonly browserName: BrowserName;
}

/** What the page shows of the suite's own milestone. Other milestones on the board are never read. */
interface Shown {
  /** Its own Card, when it has one. */
  readonly card: CardInfo | undefined;
  /** Whether GO TO KEYBOARD names it. */
  readonly keyboard: boolean;
  /** Its project display's text, when it has one. */
  readonly display: string | undefined;
}

interface Live {
  readonly page: Page;
  /** The status of every answer the page's state polls have had. */
  readonly pollStatuses: readonly number[];
  /** Every origin the page has sent a request to. */
  readonly origins: ReadonlySet<string>;
  /** Loads "/" and waits until the page has revealed itself. It stays open for the whole run. */
  open: () => Promise<void>;
  /** Runs the command on the milestone, and fails unless it exits 0. */
  run: (subcommand: "report" | "stop", flags?: readonly string[]) => Promise<void>;
  /** Looks at the page until `check` passes. */
  see: (check: (shown: Shown) => void) => Promise<void>;
  close: () => Promise<void>;
}

async function shownOf(page: Page, title: string): Promise<Shown> {
  const cards = await cardsOf(page);
  const own = cards.filter((c) => c.name === title);
  const display = displayOf(page, title);
  const displays = await display.count();
  assert.ok(own.length <= 1 && displays <= 1, `"${title}" is on the page more than once.`);
  let text: string | undefined;
  if (displays === 1) {
    text = await textOf(display);
  }
  return {
    card: own[0],
    keyboard: cards.some((c) => c.name === "GO TO KEYBOARD" && c.detail?.includes(title) === true),
    display: text,
  };
}

/** What the service itself holds, which tells a failed case which side broke. */
async function serviceSays(board: AcceptanceHarness): Promise<string> {
  try {
    const { milestones } = (await board.state()) as { milestones: { project: string }[] };
    const own = milestones.filter((m) => m.project === board.project());
    return `The service holds: ${JSON.stringify(own)}`;
  } catch (error) {
    return `The service's state cannot be read: ${(error as Error).message}`;
  }
}

/** Runs the command under test, away from any real config file: its home folder is an empty one. */
async function runCommand(
  options: LiveOptions,
  home: string,
  args: readonly string[],
): Promise<void> {
  const [program = "", ...words] = options.command;
  // biome-ignore lint/style/noProcessEnv: the command needs the caller's PATH; only its home folder changes
  const env = { ...process.env, HOME: home, USERPROFILE: home };
  const all = [...words, ...args, "--config", options.configPath];
  const limits = { env, timeout: COMMAND_LIMIT_MS };
  const [error, output] = await new Promise<[ExecFileException | null, string]>((done) => {
    execFile(program, all, limits, (failure, stdout, stderr) => {
      done([failure, `${stdout}${stderr}`]);
    });
  });
  assert.equal(error, null, `The command failed (exit ${error?.code}) on "${args[0]}": ${output}`);
}

/** Notes what the page asks, what it is answered and what it throws. Call it before the page loads. */
function watch(page: Page): Pick<Live, "pollStatuses" | "origins"> & { errors: string[] } {
  const seen = { pollStatuses: [] as number[], origins: new Set<string>(), errors: [] as string[] };
  page.on("pageerror", (error) => seen.errors.push(error.message));
  page.on("request", (request) => {
    const { protocol, origin } = new URL(request.url());
    if (protocol !== "data:") {
      seen.origins.add(origin);
    }
  });
  page.on("response", (response) => {
    if (new URL(response.url()).pathname === STATE_PATH) {
      seen.pollStatuses.push(response.status());
    }
  });
  return seen;
}

/** Looks at the page until `check` passes, or fails with what it last said and what each side knows. */
async function see(look: () => Promise<void>, context: () => Promise<string>): Promise<void> {
  let last: unknown;
  const held = await waitFor(async () => {
    try {
      await look();
      return true;
    } catch (error) {
      last = error;
      return false;
    }
  }, SEEN_WITHIN_MS);
  if (!held) {
    throw new Error(`${(last as Error).message}\n${await context()}`, { cause: last });
  }
}

/**
 * Opens the page and gets the command ready. Call `close` whatever happens: it stops the milestone with
 * the suite's own request, since what the suite added MUST go even when the command is broken.
 */
async function startLive(options: LiveOptions): Promise<Live> {
  const { config, browserName } = options;
  const url = config.url.replace(/\/+$/u, "");
  const board = createHarness({ config, suite: "clock-free" });
  const names = ["--project", board.project(), "--milestone", MILESTONE];
  const title = `${board.project()} ${MILESTONE}`;
  const home = await mkdtemp(join(tmpdir(), "swimcoach-live-"));
  const browser = await launch(browserName);
  const headers = {
    "CF-Access-Client-Id": config.accessClientId,
    "CF-Access-Client-Secret": config.accessClientSecret,
  };
  const page = await (await contextFor(browser, { url, headers }, "phone")).newPage();
  const { errors, ...seen } = watch(page);
  return {
    ...seen,
    async open() {
      const answer = await page.goto(`${url}/`);
      assert.equal(answer?.status(), 200, "The service did not serve the page.");
      await page.locator("html.loading").waitFor({ state: "detached" });
    },
    page,
    run: (subcommand, flags = []) => runCommand(options, home, [subcommand, ...names, ...flags]),
    see: (check) =>
      see(
        async () => check(await shownOf(page, title)),
        async () =>
          [
            await serviceSays(board),
            `The page's last ${STATE_PATH}: ${seen.pollStatuses.at(-1) ?? "never asked"}`,
            `Errors on the page: ${errors.join("; ") || "none"}`,
          ].join("\n"),
      ),
    async close() {
      try {
        const reply = await board.stop(board.project(), MILESTONE);
        const gone = reply.status === 200 || errorCode(reply) === "not_tracked";
        assert.ok(gone, `"${title}" could not be stopped: status ${reply.status}.`);
      } finally {
        await browser.close();
        await rm(home, { recursive: true, force: true });
      }
    },
  };
}

export type { Live, LiveOptions, Shown };
export { startLive };
