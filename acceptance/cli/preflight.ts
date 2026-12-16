// Runs before any case. On Terry's laptop the real config file sits in the home folder, and a command
// that finds that folder without HOME or USERPROFILE would reach his board: from every case if it also
// ignored --config, or fell back to the default file when --config cannot be used. So the suite first
// runs the command with an empty home, without --config and with one that does not exist. Only exit 6
// (contract/cli.md section 4) shows that it found no config file. Should it find the real one, it stops a
// "zz acceptance" milestone nobody tracks, which changes nothing.
import { eachSeries } from "../api/cases/helpers.ts";
import { PROJECT_PREFIX } from "../api/guard.ts";
import type { CaseContext } from "./types.ts";

const CONFIG_ERROR = 6;
const STOP = ["stop", "--project", `${PROJECT_PREFIX} preflight`, "--milestone", "none"];

/** Throws unless the command finds no config file. The error never shows what the command printed. */
async function provesNoConfig(cli: CaseContext): Promise<void> {
  await eachSeries([STOP, [...STOP, "--config", "no such config.json"]], async (args) => {
    const { label, code } = await cli.run(args);
    if (code !== CONFIG_ERROR) {
      throw new Error(
        `${label}: exit ${code}, not 6, with an empty home folder. It may have found a real config file, so no case was run.`,
      );
    }
  });
}

export { provesNoConfig };
