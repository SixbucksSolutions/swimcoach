// Holds the browser and live suites to the list of page hooks in contract/page-hooks.md, and proves the check
// can see: a hook that is not on the list is refused in each way a case can ask for it (localswim #0097).
import assert from "node:assert/strict";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, sep } from "node:path";
import { after, afterEach, before, describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { checkHooks } from "./hooks/check.ts";
import { HEADER, PLANTS } from "./plants.ts";

const ACCEPTANCE = fileURLToPath(new URL("../../", import.meta.url));
const LIST = fileURLToPath(new URL("../../../contract/page-hooks.md", import.meta.url));
const PLANTED = "ui/cases/planted.ts";

/** A planted line as a function of its own, with its note after it. */
function planted(code: string, index: number): string {
  const [body, note = ""] = code.split("// ");
  return `export async function plant${index}(page: Page) { ${body} } // ${note}`;
}

/** The findings that name this line of the planted module. */
function onLine(findings: readonly string[], line: number): string[] {
  const place = `acceptance/${PLANTED}:${line}: `;
  return findings.filter((finding) => finding.startsWith(place));
}

describe("Page hooks", () => {
  let folder = "";
  let list = "";

  before(() => {
    folder = mkdtempSync(join(tmpdir(), "page-hooks-"));
    list = join(folder, "page-hooks.md");
    for (const suite of ["ui", "live"]) {
      cpSync(join(ACCEPTANCE, suite), join(folder, suite), {
        recursive: true,
        filter: (path) => !path.split(sep).includes("selftest"),
      });
    }
  });

  afterEach(() => {
    rmSync(join(folder, PLANTED), { force: true });
  });

  after(() => {
    rmSync(folder, { recursive: true, force: true });
  });

  it("finds every hook the suites use on the list, and every hook on the list in use", () => {
    assert.deepEqual(checkHooks(ACCEPTANCE, LIST), []);
  });

  it("refuses each planted hook with its file, its line and its name, and nothing else", () => {
    const lines = PLANTS.map(([code], index) => planted(code, index));
    writeFileSync(join(folder, PLANTED), [...HEADER, ...lines].join("\n"));
    const findings = checkHooks(folder, LIST);
    const missed = PLANTS.flatMap(([code, says], index) => {
      const found = onLine(findings, HEADER.length + index + 1);
      if (found.some((finding) => finding.includes(says))) {
        return [];
      }
      return [{ code, says, found }];
    });
    assert.deepEqual(missed, []);
    const elsewhere = findings.filter((finding) => !finding.includes(PLANTED));
    assert.deepEqual(elsewhere, []);
  });

  it("reports a row that nothing uses, and one inside an element that has no row", () => {
    const row = "| `--slot` |";
    const text = readFileSync(LIST, "utf8");
    assert.ok(text.includes(row), "The list has the row this test adds to.");
    const more = ["--planted", ".cards .planted", ".planted > b"].map(
      (hook) => `| \`${hook}\` | |`,
    );
    writeFileSync(list, text.replace(row, `${more.join("\n")}\n${row}`));
    assert.deepEqual(checkHooks(folder, list), [
      "The list: nothing in the suite uses `--planted`; remove its row.",
      "The list: nothing in the suite uses `.cards .planted`; remove its row.",
      "The list: nothing in the suite uses `.planted > b`; remove its row.",
    ]);
  });
});
