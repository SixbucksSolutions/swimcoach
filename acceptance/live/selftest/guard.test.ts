// The live suite turns a card red, so it MUST refuse a board that is not on this machine before it
// sends or loads anything. Nothing here needs a service or a browser.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import process from "node:process";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { refusalOf } from "../guard.ts";

const RUN = fileURLToPath(new URL("../run.ts", import.meta.url));
const SECRET = "selftest-secret-value-0123456789";
const LOCAL = ["http://127.0.0.1:8787", "http://localhost:1/", "http://[::1]:8787", "http://127.1"];
const REMOTE = [
  "https://swimcoach.example.workers.dev",
  "http://localhost.example.com",
  "http://127.0.0.1.example.com",
  "http://127.0.0.1@example.com",
  "http://example.com/127.0.0.1",
  "http://0.0.0.0:8787",
  "http://192.168.1.10:8787",
];

describe("The live suite's guard", () => {
  it("lets a service on this machine through", () => {
    for (const url of LOCAL) {
      assert.equal(refusalOf(url, false), undefined, url);
    }
  });

  it("refuses every other host, unless --allow-remote is given", () => {
    for (const url of REMOTE) {
      assert.match(refusalOf(url, false) ?? "", /--allow-remote/u, url);
      assert.equal(refusalOf(url, true), undefined, url);
    }
  });

  it("stops the run before the command or the browser starts", () => {
    const dir = mkdtempSync(join(tmpdir(), "swimcoach-live-selftest-"));
    try {
      const config = join(dir, "config.json");
      const ran = join(dir, "ran");
      writeFileSync(
        config,
        JSON.stringify({
          url: "https://board.invalid",
          access_client_id: "selftest-id.access",
          access_client_secret: SECRET,
        }),
      );
      const script = `require("node:fs").writeFileSync(${JSON.stringify(ran)}, "")`;
      const words = [process.execPath, "-e", script].map((word) => `--command=${word}`);
      const { status, stdout, stderr } = spawnSync(
        process.execPath,
        [RUN, ...words, "--config", config],
        { encoding: "utf8" },
      );
      assert.equal(status, 2, stderr);
      assert.match(stderr, /board\.invalid is not on this machine/u);
      assert.equal(stdout, "", "No case was registered, so no browser started.");
      assert.equal(existsSync(ran), false, "The command never ran.");
      assert.ok(!stderr.includes(SECRET));
    } finally {
      rmSync(dir, { recursive: true });
    }
  });
});
