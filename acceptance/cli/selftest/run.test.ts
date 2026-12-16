// run.ts as a person starts it: the flags it needs, and its refusal to write to a service that is not on
// this machine or with a command that may find a real config file. The command here is a fake that records
// what it was started with.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import process from "node:process";
import { after, describe, it } from "node:test";
import { fileURLToPath } from "node:url";

const RUN = fileURLToPath(new URL("../run.ts", import.meta.url));
const SECRET = "selftest-secret-value-0123456789";

const folder = mkdtempSync(join(tmpdir(), "swimcoach-cli-selftest-"));
after(() => rmSync(folder, { recursive: true }));
const log = join(folder, "log");
const fake = join(folder, "fake.mjs");
// Records its arguments, then exits with the first code, or with the second when it gets a --config.
writeFileSync(
  fake,
  `import { appendFileSync } from "node:fs";
const [plain, withConfig, ...args] = process.argv.slice(2);
appendFileSync(${JSON.stringify(log)}, JSON.stringify(args) + "\\n");
process.exit(Number(args.includes("--config") ? withConfig : plain));
`,
);

/** The flags that give the fake command as the one under test. */
function fakeCommand(plain: number, withConfig: number): string[] {
  const words = [process.execPath, fake, String(plain), String(withConfig)];
  return words.flatMap((word) => ["--command", word]);
}
const COMMAND = fakeCommand(6, 6);

function configFor(url: string): string {
  const path = join(folder, "config.json");
  writeFileSync(
    path,
    JSON.stringify({ url, access_client_id: "selftest.access", access_client_secret: SECRET }),
  );
  return path;
}

/** Proves that the suite ends with exit 2 and runs no case. Returns what the command was started with. */
function refuses(args: readonly string[], why: RegExp): string[][] {
  rmSync(log, { force: true });
  const { status, stdout, stderr } = spawnSync(process.execPath, [RUN, ...args], {
    encoding: "utf8",
  });
  assert.equal(status, 2, stderr);
  assert.match(stderr, why);
  assert.ok(!`${stdout}${stderr}`.includes(SECRET), "The secret is in no output");
  assert.ok(!stdout.includes("CLI-"), "No case ran");
  if (!existsSync(log)) {
    return [];
  }
  const lines = readFileSync(log, "utf8").trim().split("\n");
  return lines.map((line) => JSON.parse(line) as string[]);
}

describe("cli/run.ts", () => {
  it("Requires the command and the config file", () => {
    const config = configFor("http://127.0.0.1:9");
    assert.deepEqual(refuses(["--config", config], /--command is required/u), []);
    assert.deepEqual(refuses(COMMAND, /--config is required/u), []);
  });

  it("Refuses a service that is not on this machine unless --allow-remote is given", () => {
    for (const url of [
      "https://swimcoach.invalid",
      "https://127.0.0.1.swimcoach.invalid",
      "http://localhost@swimcoach.invalid",
      "http://10.0.0.1:8787",
    ]) {
      const args = [...COMMAND, "--config", configFor(url)];
      assert.deepEqual(refuses(args, /--allow-remote/u), []);
    }
  });

  it("Runs no case when the command may have found a config file of its own", () => {
    const config = ["--config", configFor("http://127.0.0.1:9")];
    const stop = ["stop", "--project", "zz acceptance preflight", "--milestone", "none"];
    // Exit 3 is what a stop of that name gets from the real board.
    for (const code of [0, 3, 5, 7]) {
      const started = refuses([...fakeCommand(code, 6), ...config], /not 6/u);
      assert.deepEqual(started, [stop], "One harmless stop, and nothing after it");
    }
    const started = refuses([...fakeCommand(6, 3), ...config], /not 6/u);
    assert.deepEqual(started, [stop, [...stop, "--config", "no such config.json"]]);
  });
});
