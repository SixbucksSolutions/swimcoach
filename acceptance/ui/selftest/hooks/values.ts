// What the check knows about a value as it reads the suite without running it. A value is a set: every
// text a name can hold, every element a locator can mean. What it cannot work out is "unknown", with
// the place it came from, so a selector that depends on it is refused there and never passed over.
import type {
  AnonymousFunctionDeclaration,
  ArrowFunctionExpression,
  FunctionDeclaration,
  FunctionExpression,
} from "acorn";
import type { Scope } from "./scope.ts";
import type { Step } from "./selector.ts";
import type { Place, Text } from "./text.ts";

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

/** What a loop over these values, or a call for each of them, gets. */
function itemsOf(values: Values): Values {
  return values.flatMap((value) => {
    if (value.kind === "list") {
      return value.items.values;
    }
    if (value.kind === "element" || value.kind === "unknown") {
      return [value];
    }
    return [];
  });
}

function isElement(value: Value): value is ElementValue {
  return value.kind === "element";
}

function hasElement(values: Values): boolean {
  return values.some((value) => isElement(value));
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
export { Cell, hasElement, idOf, isElement, itemsOf, NUMBER };
