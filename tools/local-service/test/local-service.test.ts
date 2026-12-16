import { spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import { existsSync } from "node:fs";
import { join } from "node:path";
import process from "node:process";
import { describe, expect, it } from "vitest";

const RUN = join(import.meta.dirname, "..", "run.ts");
const PROBE = join(import.meta.dirname, "probe.ts");
const READY = /^Ready\. Config file: (?<path>.+)\n$/u;
/** A start takes about a second; a busy runner gets much longer. */
const TIMEOUT_MS = 60_000;

describe("the local service", () => {
  it("runs a command behind its sign-in and exits with the command's status", {
    timeout: TIMEOUT_MS,
  }, () => {
    const { status, stdout } = spawnSync(process.execPath, [RUN, "--", process.execPath, PROBE], {
      encoding: "utf8",
    });
    const { configPath, ...statuses } = JSON.parse(stdout) as { configPath: string };
    expect(statuses).toEqual({
      noToken: 302,
      wrongSecret: 403,
      rightToken: 200,
      forgedWithoutToken: 302,
      // The Worker answers 401 to "a.b.c", so 200 means the stand-in replaced it.
      forgedWithToken: 200,
    });
    expect(status).toBe(7);
    expect(existsSync(configPath)).toBe(false);
  });

  // Windows has no SIGTERM: a kill there ends the process before any exit handler runs.
  it.skipIf(process.platform === "win32")(
    "removes its config file when it is stopped",
    {
      timeout: TIMEOUT_MS,
    },
    async () => {
      const service = spawn(process.execPath, [RUN]);
      const [line] = (await once(service.stdout, "data")) as [Buffer];
      const configPath = READY.exec(line.toString("utf8"))?.groups?.path ?? "";
      const whileRunning = existsSync(configPath);
      service.kill("SIGTERM");
      await once(service, "exit");
      // biome-ignore lint/suspicious/noMisplacedAssertion: Biome does not know it.skipIf() as a test.
      expect([whileRunning, existsSync(configPath)]).toEqual([true, false]);
    },
  );
});
