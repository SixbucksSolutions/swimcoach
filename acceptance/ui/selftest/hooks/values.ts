// What the check knows about a value as it reads the suite without running it. A value is a set: every
// text a name can hold, every element a locator can mean. What it cannot work out is "unknown", with
// the place it came from, so a selector that depends on it is refused there and never passed over.
import type {
  AnonymousFunctionDeclaration,
  ArrowFunctionExpression,
  FunctionDeclaration,
  FunctionExpression,
} from "acorn";
import type { Step } from "./selector.ts";
import type { Place, Text, Unit } from "./text.ts";

type FunctionNode =
  | AnonymousFunctionDeclaration
  | ArrowFunctionExpression
  | FunctionDeclaration
  | FunctionExpression;

interface TextValue extends Text {
  readonly kind: "text";
}

/** An element of the page, by the path of selectors that led to it. */
interface ElementValue {
  readonly kind: "element";
  readonly steps: readonly Step[];
  /** False when the path starts at an element the check does not know, such as `this`. */
  readonly known: boolean;
}

interface ListValue {
  readonly kind: "list";
  readonly id: string;
  readonly items: Cell;
  /** Each item on its own, for a list written out item by item. */
  readonly slots: readonly Cell[] | undefined;
}

interface RecordValue {
  readonly kind: "record";
  readonly id: string;
  readonly fields: Map<string, Cell>;
}

interface FunctionValue {
  readonly kind: "function";
  readonly node: FunctionNode;
  readonly scope: Scope;
}

type Value =
  | TextValue
  | ElementValue
  | ListValue
  | RecordValue
  | FunctionValue
  | { readonly kind: "number" }
  | { readonly kind: "style" }
  | { readonly kind: "unknown"; readonly at: Place };
type Values = readonly Value[];

const NUMBER: Values = [{ kind: "number" }];
/** More than this many different values in one place are taken as unknown, so the reading always ends. */
const MOST_VALUES = 600;

function keyOf(value: Value): string {
  switch (value.kind) {
    case "text": {
      const place = value.marks[0]?.place;
      return `text:${place?.file}:${place?.line}:${value.text}`;
    }
    case "element":
      return `element:${value.known}:${JSON.stringify(value.steps)}`;
    case "list":
    case "record":
      return `${value.kind}:${value.id}`;
    case "function":
      return `function:${value.scope.id}:${value.node.start}`;
    default:
      return value.kind;
  }
}

/** An id for what a node makes in this scope. A call starts where what it is called on does, so both ends count. */
function idOf(scope: string, { start, end }: { start: number; end: number }): string {
  return `${scope}:${start}-${end}`;
}

function placeOf(value: Value): Place | undefined {
  if (value.kind === "text") {
    return value.marks[0]?.place;
  }
  return undefined;
}

/** Tells the reader that something new was learned, so it MUST read the suite once more. */
interface Progress {
  changed: boolean;
  /** How many scopes there are; each inner one is named by its number. */
  scopes: number;
}

/** Everything one name can hold. It only grows. */
class Cell {
  readonly #values = new Map<string, Value>();
  readonly #progress: Progress;

  constructor(progress: Progress) {
    this.#progress = progress;
  }

  get values(): Values {
    return [...this.#values.values()];
  }

  add(values: Values): void {
    for (const value of values) {
      const kept = this.#kept(value);
      const key = keyOf(kept);
      if (!this.#values.has(key)) {
        this.#values.set(key, kept);
        this.#progress.changed = true;
      }
    }
  }

  #kept(value: Value): Value {
    const at = placeOf(value);
    if (this.#values.size >= MOST_VALUES && at !== undefined) {
      return { kind: "unknown", at };
    }
    return value;
  }
}

/** The names of one block or function. A function has one for each place that calls it. */
class Scope {
  readonly id: string;
  readonly unit: Unit;
  readonly #outer: Scope | undefined;
  readonly #progress: Progress;
  readonly #names = new Map<string, Cell>();
  readonly #inner = new Map<string, Scope>();
  readonly returns: Cell;
  /** The scope of the function, the script or the module this block is in. */
  readonly home: Scope;

  constructor(id: string, unit: Unit, progress: Progress, outer?: Scope, home?: Scope) {
    this.id = id;
    this.unit = unit;
    this.#progress = progress;
    this.#outer = outer;
    this.returns = new Cell(progress);
    this.home = home ?? this;
  }

  /** The scope of a block in this one. */
  inner(key: string): Scope {
    return this.#within(key, this.unit, this.home);
  }

  /** The scope of a function this one holds, or of a page script. */
  own(key: string, unit = this.unit): Scope {
    return this.#within(key, unit);
  }

  #within(key: string, unit: Unit, home?: Scope): Scope {
    const found = this.#inner.get(key);
    if (found !== undefined) {
      return found;
    }
    this.#progress.scopes += 1;
    const made = new Scope(`#${this.#progress.scopes}`, unit, this.#progress, this, home);
    this.#inner.set(key, made);
    return made;
  }

  declare(name: string): Cell {
    const cell = this.#names.get(name) ?? new Cell(this.#progress);
    this.#names.set(name, cell);
    return cell;
  }

  /** Gives a name the cell of another module's name. */
  link(name: string, cell: Cell): void {
    this.#names.set(name, cell);
  }

  find(name: string): Cell | undefined {
    return this.#names.get(name) ?? this.#outer?.find(name);
  }
}

export type {
  ElementValue,
  FunctionNode,
  FunctionValue,
  ListValue,
  Progress,
  RecordValue,
  TextValue,
  Value,
  Values,
};
export { Cell, idOf, NUMBER, Scope };
