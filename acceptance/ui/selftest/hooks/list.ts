// The list of page hooks as data, read from the tables of contract/page-hooks.md, so the document is the
// one definition. A row whose header is "Hook" holds a custom property or an element, written as the
// element it is inside and then itself: `.nm > b`. The rows make a tree, and a selector MUST fit it.
import { parseSelector, pathText, type Step } from "./selector.ts";

interface ElementRow {
  readonly text: string;
  readonly step: Step;
  readonly parent: Step | undefined;
}

interface HookList {
  readonly elements: readonly ElementRow[];
  /** Custom properties, events the suite sends and browser calls it replaces, by their names. */
  readonly names: ReadonlySet<string>;
}

/** The first cell of a row, when it is one name in backquotes. */
const ROW = /^\| `(?<name>[^`]+)` \|/u;
const HEADER = /^\| (?<kind>Hook|Event|Replaced) \|/u;

function elementRow(text: string): ElementRow {
  const [path, ...more] = parseSelector(text);
  const step = path?.steps.at(-1);
  if (path === undefined || step === undefined || more.length > 0 || path.steps.length > 2) {
    throw new Error(`The row \`${text}\` MUST be one element, after at most the one it is inside.`);
  }
  let parent: Step | undefined;
  if (path.steps.length === 2) {
    [parent] = path.steps;
  }
  return { text, step, parent };
}

/** Reads the document. Throws on a row it cannot use and on a row given twice. */
function readList(markdown: string): HookList {
  const elements: ElementRow[] = [];
  const names = new Set<string>();
  const seen = new Set<string>();
  let kind: string | undefined;
  for (const line of markdown.split(/\r?\n/u)) {
    if (!line.startsWith("|")) {
      kind = undefined;
    }
    kind = HEADER.exec(line)?.groups?.kind ?? kind;
    const name = ROW.exec(line)?.groups?.name;
    if (kind !== undefined && name !== undefined) {
      if (seen.has(name)) {
        throw new Error(`The row \`${name}\` is in the list twice.`);
      }
      seen.add(name);
      if (kind === "Hook" && !name.startsWith("--")) {
        elements.push(elementRow(name));
      } else {
        names.add(name);
      }
    }
  }
  return { elements, names };
}

/** Whether a feature asked for is among those a row gives. `[x]` asks for the attribute, whatever it says. */
function gives(row: ElementRow, feature: string): boolean {
  return (
    row.step.features.includes(feature) ||
    (/^\[[a-z-]+\]$/u.test(feature) &&
      row.step.features.some((given) => given.startsWith(`${feature.slice(0, -1)}=`)))
  );
}

function satisfies(row: ElementRow, step: Pick<Step, "features">): boolean {
  return step.features.every((feature) => gives(row, feature));
}

function isWider(row: ElementRow, than: ElementRow): boolean {
  return (
    row !== than &&
    row.step.features.length < than.step.features.length &&
    row.step.features.every((feature) => than.step.features.includes(feature))
  );
}

/** Fits selectors to the list's tree. */
class HookTree {
  readonly #rows: readonly ElementRow[];

  constructor(list: HookList) {
    this.#rows = list.elements;
  }

  /** The rows of the element a row is inside. A row with none of its own takes those of the wider row. */
  #outer(row: ElementRow): { direct: boolean; rows: readonly ElementRow[] } {
    const { parent } = row;
    if (parent !== undefined) {
      return { direct: row.step.direct, rows: this.#rows.filter((r) => satisfies(r, parent)) };
    }
    const wider = this.#rows.filter((r) => isWider(r, row) && r.parent !== undefined);
    const outer = wider.map((r) => this.#outer(r));
    return {
      direct: outer.length > 0 && outer.every(({ direct }) => direct),
      rows: outer.flatMap(({ rows }) => rows),
    };
  }

  /** The rows a path passes through to end at this one, or none when it does not fit. */
  #fit(steps: readonly Step[], row: ElementRow): ElementRow[] | undefined {
    const step = steps.at(-1);
    if (step === undefined || !satisfies(row, step)) {
      return undefined;
    }
    const before = steps.slice(0, -1);
    if (before.length === 0) {
      return [row];
    }
    const rest = this.#fitOuter(before, row, step.direct);
    if (rest === undefined) {
      return undefined;
    }
    return [row, ...rest];
  }

  #fitOuter(steps: readonly Step[], row: ElementRow, direct: boolean): ElementRow[] | undefined {
    const outer = this.#outer(row);
    if (direct && !outer.direct) {
      return undefined;
    }
    for (const candidate of outer.rows) {
      let fit = this.#fit(steps, candidate);
      if (fit === undefined && !direct) {
        fit = this.#fitOuter(steps, candidate, false);
      }
      if (fit !== undefined) {
        return fit;
      }
    }
    return undefined;
  }

  /** The rows a path uses, or why it does not fit the list. */
  resolve(steps: readonly Step[]): { rows: ElementRow[] } | { problem: string } {
    const fits = this.#rows.flatMap((row) => {
      const rows = this.#fit(steps, row);
      if (rows === undefined) {
        return [];
      }
      return [{ row, rows }];
    });
    const widest = fits.filter(({ row }) => !fits.some((other) => isWider(other.row, row)));
    const [only, ...more] = widest;
    if (only === undefined) {
      return { problem: this.#missing(steps) };
    }
    if (more.length > 0) {
      const all = widest.map(({ row }) => `\`${row.text}\``).join(", ");
      return { problem: `\`${pathText(steps)}\` could be any of ${all}; say which` };
    }
    return { rows: only.rows };
  }

  /** The shortest true thing to say about a path that fits nowhere. */
  #missing(steps: readonly Step[]): string {
    for (const [index, step] of steps.entries()) {
      const unknown = step.features.find((f) => !this.#rows.some((row) => gives(row, f)));
      if (unknown !== undefined) {
        return `\`${unknown}\` is not on the list`;
      }
      const path = steps.slice(0, index + 1);
      if (!this.#rows.some((row) => this.#fit(path, row) !== undefined)) {
        return `\`${pathText(path.slice(-2))}\` is not on the list`;
      }
    }
    return `\`${pathText(steps)}\` is not on the list`;
  }

  /** The rows no use needs: neither used, nor what a used row is inside. */
  unused(used: ReadonlySet<ElementRow>): ElementRow[] {
    const needed = new Set<ElementRow>();
    const add = (row: ElementRow): void => {
      if (!needed.has(row)) {
        needed.add(row);
        const { parent } = row;
        if (parent !== undefined) {
          const outer = this.#rows.filter((r) => satisfies(r, parent));
          outer.filter((r) => !outer.some((other) => isWider(other, r))).forEach(add);
        }
      }
    };
    used.forEach(add);
    return this.#rows.filter((row) => !needed.has(row));
  }

  /** The rows whose outer element has no row of its own. */
  orphans(): ElementRow[] {
    return this.#rows.filter(
      ({ parent }) => parent !== undefined && !this.#rows.some((r) => satisfies(r, parent)),
    );
  }
}

export type { ElementRow, HookList };
export { HookTree, readList };
