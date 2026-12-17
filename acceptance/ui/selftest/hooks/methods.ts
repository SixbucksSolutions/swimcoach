// The language's own calls: the methods of a list, a text or a locator, and functions such as
// Object.entries. They ask nothing of the page; what matters is where the values they are given go.
import type { AnyNode } from "acorn";
import type { Call } from "./asks.ts";
import { listOf, pairsOf } from "./lists.ts";
import type { Reader } from "./reader.ts";
import { placeIn, type Scope, unknownAt } from "./scope.ts";
import { DATA_HOLE } from "./text.ts";
import {
  type FunctionValue,
  idOf,
  isElement,
  itemsOf,
  NUMBER,
  type Value,
  type Values,
} from "./values.ts";

/** Methods that give one of a list's items. */
const ONE = new Set(["at", "find", "findLast", "pop", "shift"]);
/** Methods that give a list of the same items, or the same locator narrowed. */
const SAME = new Set([
  "all",
  "and",
  "concat",
  "filter",
  "first",
  "flat",
  "last",
  "nth",
  "or",
  "reverse",
  "slice",
  "sort",
  "splice",
  "toReversed",
  "toSorted",
  "values",
  "with",
]);
/** Methods that give a list of what a function makes of each item. */
const MADE = new Set(["flatMap", "map"]);
/** Methods that give a number or a yes or no, whatever they are called on. */
const COUNT: ReadonlySet<string> = new Set([
  "count",
  "endsWith",
  "every",
  "findIndex",
  "findLastIndex",
  "includes",
  "indexOf",
  "lastIndexOf",
  "push",
  "some",
  "startsWith",
  "test",
]);
/** Calls that give back what they are given. */
const THROUGH = new Set([
  "Map",
  "Object.freeze",
  "Object.values",
  "Promise.all",
  "Promise.race",
  "Promise.resolve",
  "Set",
  "structuredClone",
]);
const COUNTED = /^(?:Math\..*|Number|Number\..*|Boolean|Date\.now|performance\.now)$/u;

function functionsIn(values: Values): FunctionValue[] {
  return values.filter((value) => value.kind === "function");
}

/** Calls each function among the arguments with what the called method hands it. */
function callBack({ reader, scope, node }: Call, args: readonly Values[], given: Values): Values {
  return args
    .flatMap((values) => functionsIn(values))
    .flatMap((fn) => reader.call(fn, [given, given, given], idOf(scope.unit.id, node)));
}

/** A list written `Object.values(record)` or the like holds what the record's fields hold. */
function fieldsOf(values: Values): Values {
  return values.flatMap((value) => {
    if (value.kind === "record") {
      return [...value.fields.values()].flatMap((cell) => cell.values);
    }
    return [];
  });
}

function madeList(name: string, made: Values): Values {
  if (name === "flatMap") {
    return made.flatMap((value) => {
      if (value.kind === "list") {
        return value.items.values;
      }
      return [value];
    });
  }
  return made;
}

/** A method of a list, a text or a locator. */
function methodOf(call: Call, args: readonly Values[]): Values {
  const { reader, scope, node, name, on } = call;
  const id = idOf(scope.id, node);
  let given = itemsOf(on);
  if (given.length === 0 && reader.settled) {
    given = unknownAt(scope, node);
  }
  const made = callBack(call, args, given);
  if (COUNT.has(name)) {
    return pushed(call, args);
  }
  if (ONE.has(name)) {
    return given;
  }
  if (name === "entries") {
    return [pairsOf(reader, id, given)];
  }
  const elements = on.filter((value) => isElement(value));
  if (SAME.has(name) && elements.length > 0) {
    return elements;
  }
  if (SAME.has(name)) {
    return [listOf(reader, id, [...given, ...itemsOf(args.flat())])];
  }
  if (MADE.has(name)) {
    return [listOf(reader, id, madeList(name, made))];
  }
  return unknownAt(scope, node);
}

/** A count; and `push` adds to the list it is called on. */
function pushed({ name, on }: Call, args: readonly Values[]): Values {
  if (name === "push") {
    for (const list of on) {
      if (list.kind === "list") {
        list.items.add(args.flat());
      }
    }
  }
  return NUMBER;
}

/** What JSON.stringify makes of a value: a text in quotes, or data the check cannot see into. */
function dataOf(value: Value, scope: Scope, node: AnyNode): Value {
  if (value.kind === "text") {
    return { ...value, text: JSON.stringify(value.text), marks: value.marks.slice(0, 1) };
  }
  return { kind: "text", text: DATA_HOLE, marks: [{ from: 0, place: placeIn(scope, node) }] };
}

/** A call by its written name. One the check does not know gets its functions called with the unknown. */
function languageCall(call: Call, args: readonly Values[]): Values {
  const { reader, scope, node, name } = call;
  const [first = []] = args;
  const id = idOf(scope.id, node);
  const unknown = unknownAt(scope, node);
  const made = callBack(call, args, unknown);
  if (COUNTED.test(name)) {
    return NUMBER;
  }
  switch (name) {
    case "Array.from":
      return [listOf(reader, id, [...made, ...itemsOf(first)])];
    case "JSON.stringify":
      return first.map((value) => dataOf(value, scope, node));
    case "Object.entries":
      return [pairsOf(reader, id, [...fieldsOf(first), ...itemsOf(first)])];
    case "Object.values":
      return [listOf(reader, id, [...fieldsOf(first), ...itemsOf(first)])];
    default:
      if (THROUGH.has(name) && args.length > 0) {
        return first;
      }
      return unknown;
  }
}

/** Object.assign: the first record gets every field of the others. */
function assignFields(reader: Reader, args: readonly Values[]): void {
  const [targets = [], ...sources] = args;
  const fields = sources.flat().flatMap((source) => {
    if (source.kind === "record") {
      return [...source.fields];
    }
    return [];
  });
  for (const target of targets) {
    if (target.kind === "record") {
      for (const [name, { values }] of fields) {
        const own = target.fields.get(name) ?? reader.cell(`${target.id}:${name}`);
        own.add(values);
        target.fields.set(name, own);
      }
    }
  }
}

export { assignFields, COUNT, functionsIn, languageCall, methodOf };
