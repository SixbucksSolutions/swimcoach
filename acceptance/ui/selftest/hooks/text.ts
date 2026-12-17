// The suite's source as the check reads it: every module parsed, and every text in it with the file and
// line each part was written on, because page script is put together from parts in several files.
import { readdirSync, readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { join, relative, sep } from "node:path";
import { type AnyNode, type Program, parse } from "acorn";

interface Place {
  readonly file: string;
  readonly line: number;
}

/** From this offset of a text on, its characters were written at this place. */
interface Mark {
  readonly from: number;
  readonly place: Place;
}

/** A text a case writes, such as a selector or page script, and where it was written. */
interface Text {
  readonly text: string;
  readonly marks: readonly Mark[];
}

/** One parsed piece of source: a module of the suite, or a page script one of its texts holds. */
interface Unit {
  readonly id: string;
  readonly program: Program;
  /** True for page script, which runs in the page and reads its elements. */
  readonly page: boolean;
  readonly placeOf: (offset: number) => Place;
}

/** What a hole in a template becomes when its value is a number, and when the check cannot tell. */
const NUMBER_HOLE = "HOLE_NUMBER__";
const UNREAD_HOLE = "HOLE_UNREAD__";
/** The same for what JSON.stringify makes, which is never code. */
const DATA_HOLE = "HOLE_DATA__";
/** One escape of a template literal, or one plain character. */
const CHARACTER = /\\(?:u\{[^}]*\}|u.{4}|x..|\r?\n|[\s\S])|[\s\S]/gu;

function placeAt(marks: readonly Mark[], offset: number): Place {
  const mark = marks.findLast(({ from }) => from <= offset) ?? marks[0];
  if (mark === undefined) {
    throw new Error("A text has no mark.");
  }
  return mark.place;
}

/**
 * The marks of a text written at this offset of a unit: one for its start and one for each character that
 * comes from another place. A character written as an escape takes more of the unit than of the text.
 */
function marksOf(unit: Unit, start: number, raw: string, cooked: string): Mark[] {
  const written = [...raw.matchAll(CHARACTER)].filter(([character]) => character !== "\\\n");
  const marks: Mark[] = [{ from: 0, place: unit.placeOf(start) }];
  let last = marks[0]?.place;
  for (const [from, { index }] of written.entries()) {
    // In a module only a new line is another place, so the characters of one need no look.
    if (from < cooked.length && (unit.page || raw[index - 1] === "\n")) {
      const place = unit.placeOf(start + index);
      if (place.file !== last?.file || place.line !== last.line) {
        marks.push({ from, place });
        last = place;
      }
    }
  }
  return marks;
}

function joinTexts(parts: readonly Text[]): Text {
  let text = "";
  const marks: Mark[] = [];
  for (const part of parts) {
    const from = text.length;
    marks.push(...part.marks.map((mark) => ({ from: from + mark.from, place: mark.place })));
    text += part.text;
  }
  return { text, marks };
}

function parseProgram(source: string, sourceType: "module" | "script"): Program {
  return parse(source, { ecmaVersion: "latest", sourceType, allowReturnOutsideFunction: true });
}

/** A page script parsed. Throws when it is not JavaScript. */
function pageUnit({ text, marks }: Text, id: string): Unit {
  return {
    id,
    program: parseProgram(text, "script"),
    page: true,
    placeOf: (offset) => placeAt(marks, offset),
  };
}

interface Module {
  readonly unit: Unit;
  readonly path: string;
  readonly lines: readonly string[];
}

function moduleAt(path: string, root: string): Module {
  const source = readFileSync(path, "utf8");
  const file = relative(root, path).split(sep).join("/");
  const starts = [0, ...[...source.matchAll(/\n/gu)].map(({ index }) => index + 1)];
  return {
    unit: {
      id: file,
      program: parseProgram(stripTypeScriptTypes(source), "module"),
      page: false,
      placeOf: (offset) => ({ file, line: starts.findLastIndex((start) => start <= offset) + 1 }),
    },
    path,
    lines: source.split("\n"),
  };
}

/** Every module of these folders, tests of the suite itself left out. */
function modulesIn(folders: readonly string[], root: string): Module[] {
  return folders.flatMap((folder) =>
    readdirSync(join(root, folder), { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile() && /\.[cm]?[jt]s$/u.test(entry.name))
      .map((entry) => join(entry.parentPath, entry.name))
      .filter((path) => !relative(root, path).split(sep).includes("selftest"))
      .sort((a, b) => a.localeCompare(b))
      .map((path) => moduleAt(path, root)),
  );
}

/** Whether a value of a syntax tree's field is a node of the tree. */
function isNode(value: unknown): value is AnyNode {
  return typeof value === "object" && value !== null && "type" in value && "start" in value;
}

/** The nodes directly under a node. */
function childrenOf(node: AnyNode): AnyNode[] {
  return Object.values(node)
    .flat()
    .filter((value) => isNode(value));
}

export type { Module, Place, Text, Unit };
export {
  childrenOf,
  DATA_HOLE,
  joinTexts,
  marksOf,
  modulesIn,
  NUMBER_HOLE,
  pageUnit,
  placeAt,
  UNREAD_HOLE,
};
