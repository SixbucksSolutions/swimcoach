// Calls: those that look for something on the page (DOM and Playwright), those that give the page script to
// run, and the language's own, which pass values on.
import type { AnyNode, CallExpression, MemberExpression, NewExpression } from "acorn";
import { ask, type Asked, askedOfPage } from "./asks.ts";
import { ASKING, fieldOf, PAGE, propertyNames, receiverOf, useName } from "./elements.ts";
import { evaluate, itemsOf, listOf, unknownAt } from "./expressions.ts";
import { compared, includedIn } from "./names.ts";
import type { Reader } from "./reader.ts";
import { DATA_HOLE } from "./text.ts";
import { type FunctionValue, idOf, NUMBER, type Scope, type Value, type Values } from "./values.ts";

/** Methods that give one of a list's items, a list of them, or what was made of each. */
const ONE = new Set(["find", "findLast", "at", "pop", "shift"]);
const SAME = new Set(
  "filter slice sort toSorted reverse toReversed concat splice all values flat with first last nth and or".split(
    " ",
  ),
);
const MADE = new Set(["map", "flatMap", "from", "allInnerTexts"]);
const COUNT = new Set(
  "findIndex findLastIndex indexOf lastIndexOf count push some every includes startsWith endsWith test".split(
    " ",
  ),
);
/** The comparisons of node:assert. */
const EQUAL = new Set(["equal", "strictEqual", "notEqual", "notStrictEqual"]);
/** Calls that give back what they are given. */
const THROUGH = new Set([
  ..."Promise.all Promise.resolve Promise.race Object.freeze structuredClone Array.of".split(" "),
  ..."Object.values Set Map Array.from".split(" "),
]);

function siteOf(scope: Scope, node: AnyNode): string {
  return idOf(scope.unit.id, node);
}

function functionsIn(values: Values): FunctionValue[] {
  return values.filter((value) => value.kind === "function");
}

/** The arguments; what comes after a spread one is taken with it. */
function argumentsOf(
  reader: Reader,
  node: CallExpression | NewExpression,
  scope: Scope,
): Values[] {
  return node.arguments.map((argument) => {
    if (argument.type === "SpreadElement") {
      return itemsOf(evaluate(reader, argument.argument, scope));
    }
    return evaluate(reader, argument, scope);
  });
}

/** Calls each function among the arguments with what the called method hands it. */
function callBack(
  reader: Reader,
  args: readonly Values[],
  given: Values,
  site: string,
): Values {
  return args
    .flatMap((values) => functionsIn(values))
    .flatMap((fn) => reader.call(fn, [given, given, given], site));
}

/** A method of a list, a text or a locator. */
function methodOf(
  reader: Reader,
  name: string,
  on: Values,
  args: readonly Values[],
  node: CallExpression,
  scope: Scope,
): Values {
  const site = siteOf(scope, node);
  const unknown = unknownAt(scope, node);
  let given = itemsOf(on);
  if (given.length === 0 && reader.settled) {
    given = unknown;
  }
  const made = callBack(reader, args, given, site);
  if (COUNT.has(name)) {
    return NUMBER;
  }
  if (ONE.has(name)) {
    return given;
  }
  if (name === "entries") {
    return [pairsOf(reader, idOf(scope.id, node), given)];
  }
  const elements = on.filter(({ kind }) => kind === "element");
  if (SAME.has(name)) {
    if (elements.length > 0) {
      return elements;
    }
    return [listOf(reader, idOf(scope.id, node), [...given, ...itemsOf(args.flat())])];
  }
  if (MADE.has(name)) {
    const items = made.flatMap((value): Values => {
      if (value.kind === "list" && name === "flatMap") {
        return value.items.values;
      }
      return [value];
    });
    return [listOf(reader, idOf(scope.id, node), items)];
  }
  return unknown;
}

/** A list of [index, item] pairs. */
function pairsOf(reader: Reader, id: string, items: Values): Value {
  const slots = [reader.cell(`${id}:key`), reader.cell(`${id}:item`)];
  slots[0]?.add(NUMBER);
  slots[1]?.add(items);
  const both = reader.cell(`${id}:both`);
  both.add(slots.flatMap(({ values }) => values));
  return listOf(reader, id, [{ kind: "list", id: `${id}:pair`, items: both, slots }]);
}

/** What JSON.stringify makes of a value: a text in quotes, or data the check cannot see into. */
function dataOf(value: Value, scope: Scope, node: AnyNode): Value {
  if (value.kind === "text") {
    return { ...value, text: JSON.stringify(value.text), marks: value.marks.slice(0, 1) };
  }
  return { kind: "text", text: DATA_HOLE, marks: [{ from: 0, place: scope.unit.placeOf(node.start) }] };
}

/** A call whose name the check does not know: every function it is given is called with the unknown. */
function otherCall(
  reader: Reader,
  name: string,
  args: readonly Values[],
  node: CallExpression | NewExpression,
  scope: Scope,
): Values {
  const unknown = unknownAt(scope, node);
  const made = callBack(reader, args, unknown, siteOf(scope, node));
  if (name === "Array.from") {
    return [listOf(reader, idOf(scope.id, node), [...made, ...itemsOf(args[0] ?? [])])];
  }
  if (THROUGH.has(name)) {
    return args[0] ?? unknown;
  }
  if (name === "JSON.stringify") {
    return (args[0] ?? []).map((value) => dataOf(value, scope, node));
  }
  if (name === "Object.entries") {
    return (args[0] ?? []).flatMap((value): Values => {
      if (value.kind === "record") {
        const items = [...value.fields.values()].flatMap(({ values }) => values);
        return [pairsOf(reader, idOf(scope.id, node), items)];
      }
      return unknown;
    });
  }
  if (/^(?:Math\..*|Number|Number\..*|Boolean|Date\.now|performance\.now)$/u.test(name)) {
    return NUMBER;
  }
  return unknown;
}

/** A dotted name as it is written, such as `Object.entries`; "" for anything else. */
function writtenName(node: AnyNode): string {
  if (node.type === "Identifier") {
    return node.name;
  }
  if (node.type === "MemberExpression" && !node.computed && node.property.type === "Identifier") {
    const object = writtenName(node.object);
    if (object !== "") {
      return `${object}.${node.property.name}`;
    }
  }
  return "";
}

function memberCall(
  reader: Reader,
  node: CallExpression,
  callee: MemberExpression,
  scope: Scope,
): Values {
  reader.reach(scope.unit, callee.property.start);
  const name = propertyNames(reader, callee, scope).names[0] ?? "";
  const written = writtenName(callee);
  const [first, second] = node.arguments;
  if (EQUAL.has(name) && first && second) {
    compared(reader, scope, first, second);
  }
  if (callee.object.type === "MemberExpression" && name !== "length") {
    const [list] = propertyNames(reader, callee.object, scope).names;
    if (list === "classList") {
      const asked: Asked = { reader, scope, node, name: "classList", on: [] };
      const on = receiverOf(reader, callee.object.object, scope);
      return ask({ ...asked, on }, argumentsOf(reader, node, scope));
    }
  }
  const on = receiverOf(reader, callee.object, scope);
  if (name === "includes" && first) {
    includedIn(reader, scope, on, first);
  }
  const args = argumentsOf(reader, node, scope);
  if (name === "newPage") {
    return [PAGE];
  }
  const asked = { reader, scope, node, name, on };
  if (askedOfPage(asked, args)) {
    return unknownAt(scope, node);
  }
  if (name === "getComputedStyle") {
    return ask({ ...asked, on: args[0] ?? [] }, args);
  }
  if (ASKING.has(name)) {
    return ask(asked, args);
  }
  const own = functionsIn(
    on.flatMap((value) => {
      if (value.kind === "record") {
        return fieldOf(reader, [value], name, scope.unit.placeOf(node.start));
      }
      return [];
    }),
  );
  if (own.length > 0) {
    return own.flatMap((fn) => reader.call(fn, args, siteOf(scope, node)));
  }
  if (on.some(({ kind }) => kind === "list" || kind === "element")) {
    return methodOf(reader, name, on, args, node, scope);
  }
  if (written === "Object.defineProperty" && first && second) {
    replaces(reader, scope, `${writtenName(first)}.${textOf(args[1])}`, second);
  }
  if (written === "Object.assign") {
    assignFields(reader, args);
  }
  return otherCall(reader, written, args, node, scope);
}

function textOf(values: Values | undefined): string {
  const [value] = values ?? [];
  if (value?.kind === "text") {
    return value.text;
  }
  return "";
}

/** Object.assign: the first record gets every field of the others. */
function assignFields(reader: Reader, args: readonly Values[]): void {
  const [targets = [], ...sources] = args;
  for (const target of targets) {
    for (const source of sources.flat()) {
      if (target.kind === "record" && source.kind === "record") {
        for (const [name, cell] of source.fields) {
          const own = target.fields.get(name) ?? reader.cell(`${target.id}:${name}`);
          own.add(cell.values);
          target.fields.set(name, own);
        }
      }
    }
  }
}

function callOf(reader: Reader, node: CallExpression, scope: Scope): Values {
  const { callee } = node;
  if (callee.type === "MemberExpression") {
    return memberCall(reader, node, callee, scope);
  }
  const args = argumentsOf(reader, node, scope);
  if (callee.type === "Super") {
    return [];
  }
  const name = writtenName(callee);
  if (name === "getComputedStyle") {
    return ask({ reader, scope, node, name, on: args[0] ?? [] }, args);
  }
  const values = evaluate(reader, callee, scope);
  const own = functionsIn(values);
  if (own.length > 0) {
    return own.flatMap((fn) => reader.call(fn, args, siteOf(scope, node)));
  }
  if (values.length === 0) {
    return []; // A name that has no value yet; once all is read it is unknown.
  }
  if (name === "eval") {
    reader.refuse(scope.unit.placeOf(node.start), "the check cannot read what `eval` runs");
  }
  return otherCall(reader, name, args, node, scope);
}

function newOf(reader: Reader, node: NewExpression, scope: Scope): Values {
  const name = writtenName(node.callee);
  const args = argumentsOf(reader, node, scope);
  const place = scope.unit.placeOf(node.start);
  if (/(?:^|\.)\w*Event$/u.test(name)) {
    ask({ reader, scope, node, name: "dispatchEvent", on: [] }, args);
  }
  if (name === "Function") {
    reader.refuse(place, "the check cannot read what `new Function` runs");
  }
  return otherCall(reader, name, args, node, scope);
}

/** Notes a call or an object of the browser's that the suite puts its own in place of. */
function replaces(reader: Reader, scope: Scope, name: string, node: AnyNode): void {
  if (!/^(?:window\.)?__|^\.|\.$/u.test(name)) {
    useName(reader, name, scope.unit.placeOf(node.start));
  }
}

/** Notes an assignment to a browser's own method or to a global of the page. */
function overrideOf(reader: Reader, target: AnyNode, scope: Scope): void {
  const name = writtenName(target);
  if (/\.prototype\.\w+$/u.test(name) || (scope.unit.page && /^window\.\w+$/u.test(name))) {
    replaces(reader, scope, name, target);
  }
}

export { callOf, newOf, overrideOf };
