// Runs the real service on this machine, for the black-box suites (README.md):
//
//   node tools/local-service/run.ts [--test-clock]
//   node tools/local-service/run.ts [--test-clock] -- <command> [arguments]
//
// With a command, it runs the command with "--config <file>" added at the end, then stops the
// service and exits with the command's own status. Without one, it prints where the config file is
// once the service answers, and runs until it is stopped.

import { spawn } from "node:child_process";
import { once } from "node:events";
import process from "node:process";
import { parseArgs } from "node:util";
import { startLocalService } from "./service.ts";

const USAGE =
  // biome-ignore lint/security/noSecrets: the usage line, not a secret.
  "Usage: node tools/local-service/run.ts [--test-clock] [-- <command> [arguments]]\n";

function fail(what: string, error: unknown): never {
  process.stderr.write(`${what}: ${error instanceof Error ? error.message : String(error)}\n`);
  process.exit(1);
}

function readArgs(): { testClock: boolean; command: string[] } {
  try {
    const { values, positionals } = parseArgs({
      options: { "test-clock": { type: "boolean", default: false } },
      allowPositionals: true,
    });
    return { testClock: values["test-clock"], command: positionals };
  } catch (error) {
    process.stderr.write(USAGE);
    return fail("The arguments cannot be read", error);
  }
}

/** Runs the command with the config file and returns its exit status: 1 when a signal ended it. */
async function run([program = "", ...args]: readonly string[], config: string): Promise<number> {
  const child = spawn(program, [...args, "--config", config], { stdio: "inherit" });
  process.on("exit", () => child.kill());
  const [status] = (await once(child, "exit")) as [number | null];
  return status ?? 1;
}

const { testClock, command } = readArgs();
const configPath = await startLocalService(testClock).catch((error: unknown) =>
  fail("The local service did not start", error),
);
if (command.length === 0) {
  process.stdout.write(`Ready. Config file: ${configPath}\n`);
} else {
  const status = await run(command, configPath).catch((error: unknown) =>
    fail("The command did not run", error),
  );
  process.exit(status);
}
