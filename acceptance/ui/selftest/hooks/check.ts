// Holds the browser suite to the list of page hooks (contract/page-hooks.md): every name the suite looks
// for MUST be on it, every row MUST be used, and what the check cannot read MUST be said beside it.
import { readFileSync } from "node:fs";
import type { AnyNode } from "acorn";
import { language } from "./expressions.ts";
import { type HookList, HookTree, readList } from "./list.ts";
import { Reader, type Use } from "./reader.ts";
import { parseSelector } from "./selector.ts";
import { childrenOf, type Module, modulesIn, type Place, type Unit } from "./text.ts";
import { ASKING } from "./vocabulary.ts";

/** The folders of acceptance/ that open the page. */
const FOLDERS = ["ui", "live"];
/**
 * What a case says beside a line the check cannot read: the hooks it needs, and why. For example
 * `// Page hooks: .gone-note (the only class a case looks for among the moves)`, or `none` and why.
 */
const NOTE = /\/\/ Page hooks: (?<hooks>.+?) \((?<why>.+)\)$/u;
const ANY_NOTE = /\bpage hooks?:/iu;
const COMMENT = /^\s*(?:\/\/|\/?\*)/u;

interface Note {
  readonly place: Place;
  readonly hooks: readonly string[];
  /** The lines it speaks for: its own, and the next that is not a comment. */
  readonly lines: readonly number[];
  needed: boolean;
}

/** Everything wrong, as a person reads it. */
type Findings = Set<string>;

function at({ file, line }: Place): string {
  return `acceptance/${file}:${line}`;
}

function notesIn({ unit, lines }: Module, findings: Findings): Note[] {
  return lines.flatMap((text, index) => {
    const groups = NOTE.exec(text)?.groups;
    const place = { file: unit.id, line: index + 1 };
    if (groups?.hooks === undefined) {
      if (ANY_NOTE.test(text) && COMMENT.test(text)) {
        findings.add(`${at(place)}: write \`// Page hooks: <hooks, or none> (<why>)\`.`);
      }
      return [];
    }
    let next = index + 1;
    while (COMMENT.test(lines[next] ?? "")) {
      next += 1;
    }
    let hooks = groups.hooks.split(", ");
    if (groups.hooks === "none") {
      hooks = [];
    }
    return [{ place, hooks, lines: [index + 1, next + 1], needed: false }];
  });
}

/** The uses a note names. */
function usesOf(note: Note, findings: Findings): Use[] {
  return note.hooks.flatMap((hook): Use[] => {
    if (hook.startsWith("--")) {
      return [{ place: note.place, name: hook }];
    }
    try {
      return parseSelector(hook).map(({ steps }) => ({ place: note.place, steps }));
    } catch (error) {
      findings.add(`${at(note.place)}: ${(error as Error).message}.`);
      return [];
    }
  });
}

function nodesIn(node: AnyNode): AnyNode[] {
  return [node, ...childrenOf(node).flatMap((child) => nodesIn(child))];
}

/** Every call or property that asks something of the page MUST have been read; none is passed over. */
function unreached(unit: Unit, reader: Reader, findings: Findings): void {
  for (const node of nodesIn(unit.program)) {
    if (
      node.type === "MemberExpression" &&
      node.property.type === "Identifier" &&
      ASKING.has(node.property.name) &&
      !reader.reached.has(`${unit.id}:${node.property.start}`)
    ) {
      const place = unit.placeOf(node.property.start);
      findings.add(`${at(place)}: the check did not reach this \`${node.property.name}\`.`);
    }
  }
}

/** The rows a use needs. One that is not on the list, or does not fit it, is a finding. */
function rowsOf(use: Use, list: HookList, tree: HookTree, findings: Findings): string[] {
  if ("name" in use) {
    if (!list.names.has(use.name)) {
      findings.add(`${at(use.place)}: \`${use.name}\` is not on the list.`);
    }
    return [use.name];
  }
  const result = tree.resolve(use.steps);
  if ("problem" in result) {
    findings.add(`${at(use.place)}: ${result.problem}.`);
    return [];
  }
  return result.rows.map(({ text }) => text);
}

function holdToList(uses: readonly Use[], markdown: string, findings: Findings): void {
  const list = readList(markdown);
  const tree = new HookTree(list);
  const used = new Set(uses.flatMap((use) => rowsOf(use, list, tree, findings)));
  for (const { text } of tree.orphans()) {
    findings.add(`The list: \`${text}\` is inside an element that has no row.`);
  }
  const unusedNames = [...list.names].filter((name) => !used.has(name));
  for (const name of [...tree.unused(used), ...unusedNames]) {
    findings.add(`The list: nothing in the suite uses \`${name}\`; remove its row.`);
  }
}

/** Reads the suite in this acceptance folder against this list. Returns what is wrong, if anything. */
function checkHooks(acceptance: string, listPath: string): string[] {
  const findings: Findings = new Set();
  const modules = modulesIn(FOLDERS, acceptance);
  const reader = new Reader(modules, language);
  reader.read();
  const notes = modules.flatMap((module) => notesIn(module, findings));
  for (const { place, why } of reader.refusals.values()) {
    const note = notes.find(
      ({ place: { file }, lines }) => file === place.file && lines.includes(place.line),
    );
    if (note === undefined) {
      findings.add(`${at(place)}: ${why}.`);
    } else {
      note.needed = true;
    }
  }
  for (const { place } of notes.filter(({ needed }) => !needed)) {
    findings.add(`${at(place)}: the check can read this line, so its note MUST go.`);
  }
  for (const unit of [...modules.map((module) => module.unit), ...reader.scripts.values()]) {
    unreached(unit, reader, findings);
  }
  const uses = [...reader.uses.values(), ...notes.flatMap((note) => usesOf(note, findings))];
  holdToList(uses, readFileSync(listPath, "utf8"), findings);
  return [...findings].sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
}

export { checkHooks };
