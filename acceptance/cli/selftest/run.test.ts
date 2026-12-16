// run.ts as a person starts it: the flags it needs, and its refusal to write to a service that is not on
// this machine. The command given here records that it ran, and never does.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import process from "node:process";
import { after, describe, it } from "node:test";
import { fileURLToPath } from "node:url";

const RUN = fileURLToPath(new URL("../run.ts", import.meta.url));
const SECRET = "selftest-secret-value-0123456789";

const folder = mkdtempSync(join(tmpdir(), "swimcoach-cli-selftest-"));
after(() => rmSync(folder, { recursive: true }));
const ran = join(folder, "ran");
const recorder = join(folder, "recorder.mjs");
writeFileSync(
  recorder,
  `import { writeFileSync } from "node:fs";\nwriteFileSync(${JSON.stringify(ran)}, "");\n`,
);
const COMMAND = ["--command", process.execPath, "--command", recorder];

function configFor(url: string): string {
  const path = join(folder, "config.json");
  writeFileSync(
    path,
    JSON.stringify({ url, access_client_id: "selftest.access", access_client_secret: SECRET }),
  );
  return path;
}

/** Runs the suite with these arguments and proves that it refused them and started nothing. */
function refuses(args: readonly string[], why: RegExp): void {
  const { status, stdout, stderr } = spawnSync(process.execPath, [RUN, ...args], {
    encoding: "utf8",
  });
  assert.equal(status, 2, stderr);
  assert.match(stderr, why);
  assert.ok(!`${stdout}${stderr}`.includes(SECRET), "The secret is in no output");
  assert.ok(!existsSync(ran), "The command did not run");
}

describe("cli/run.ts", () => {
  it("Requires the command and the config file", () => {
    refuses(["--config", configFor("http://127.0.0.1:9")], /--command is required/u);
    refuses(COMMAND, /--config is required/u);
  });

  it("Refuses a service that is not on this machine unless --allow-remote is given", () => {
    for (const url of [
      "https://swimcoach.invalid",
      "https://127.0.0.1.swimcoach.invalid",
      "http://localhost@swimcoach.invalid",
      "http://10.0.0.1:8787",
    ]) {
      refuses([...COMMAND, "--config", configFor(url)], /--allow-remote/u);
    }
  });
});
