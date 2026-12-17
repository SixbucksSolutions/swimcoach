// Calls: those that ask something of the page (asks.ts), those of a function of the suite's own, and those of
// the language, which only pass values on (methods.ts).
import type { AnyNode, CallExpression, MemberExpression, NewExpression } from "acorn";
import { ask, askedOfPage, type Call, sends, waits } from "./asks.ts";
import { fieldOf, PAGE, propertyOf, receiverOf } from "./elements.ts";
import { assignFields, COUNT, functionsIn, languageCall, methodOf } from "./methods.ts";
import { compared, includedIn } from "./names.ts";
import type { Reader } from "./reader.ts";
import { placeIn, type Scope, unknownAt } from "./scope.ts";
import { hasElement, idOf, itemsOf, type Values } from "./values.ts";
import { ASKING } from "./vocabulary.ts";

/** The comparisons of node:assert. */
const EQUAL = new Set(["equal", "notEqual", "notStrictEqual", "strictEqual"]);

/** What the language itself holds calls in. */
const OF_LANGUAGE = /^(?:Array|Date|JSON|Math|Number|Object|Promise)\./u;

/** The arguments; a spread one stands for each thing it can hold. */
function argumentsOf(reader: Reader, node: CallExpression | NewExpression, scope: Scope): Values[] {
  return node.arguments.map((argument) => {
    if (argument.type === "SpreadElement") {
      return itemsOf(reader.evaluate(argument.argument, scope));
    }
    return reader.evaluate(argument, scope);
  });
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

/** Calls the suite's own functions among these values; undefined when there is none. */
function ownCall({ reader, scope, node }: Call, fns: Values, args: Values[]): Values | undefined {
  const own = functionsIn(fns);
  if (own.length === 0) {
    return undefined;
  }
  return own.flatMap((fn) => reader.call(fn, args, idOf(scope.unit.id, node)));
}

/** The functions records hold under this name, such as `g.look` or an imported module's. */
function heldBy({ reader, scope, node, name, on }: Call): Values {
  return on.flatMap((value) => {
    if (value.kind === "record") {
      return fieldOf(reader, [value], name, placeIn(scope, node));
    }
    return [];
  });
}

/** The comparisons that hold an element's own name against a text. */
function readNames({ reader, scope, node, name, on }: Call): void {
  const [first, second] = node.arguments;
  if (EQUAL.has(name) && first && second) {
    compared(reader, scope, first, second);
  }
  if (name === "includes" && first) {
    includedIn(reader, scope, on, first);
  }
}

/** Reads the call of a method whose name is worked out as the case runs. */
function computedName(reader: Reader, callee: MemberExpression, scope: Scope, on: Values): string {
  const { names, unread } = propertyOf(reader, callee, scope);
  const [first, ...more] = names;
  if (hasElement(on) && (unread || more.length > 0)) {
    reader.refuse(placeIn(scope, callee.property), "the check cannot tell what is called here");
  }
  return first?.name ?? "";
}

/** `e.classList.contains("half")`: what the list is of, or undefined for any other call. */
function classListOf(
  reader: Reader,
  { object }: MemberExpression,
  scope: Scope,
): Values | undefined {
  if (
    object.type === "MemberExpression" &&
    object.property.type === "Identifier" &&
    object.property.name === "classList"
  ) {
    return receiverOf(reader, object.object, scope);
  }
  return undefined;
}

function memberCall(reader: Reader, node: CallExpression, scope: Scope): Values {
  const callee = node.callee as MemberExpression;
  reader.reach(scope.unit, callee.property.start);
  const classes = classListOf(reader, callee, scope);
  if (classes !== undefined) {
    const call: Call = { reader, scope, node, name: "classList", on: classes };
    return ask(call, argumentsOf(reader, node, scope));
  }
  const on = receiverOf(reader, callee.object, scope);
  const call: Call = { reader, scope, node, name: computedName(reader, callee, scope, on), on };
  readNames(call);
  const args = argumentsOf(reader, node, scope);
  return answerOf(call, args, writtenName(callee));
}

/** What a method gives, by the first of these that knows it. */
function answerOf(call: Call, args: Values[], written: string): Values {
  const { scope, node, name, on } = call;
  if (name === "newPage") {
    return [PAGE];
  }
  if (askedOfPage(call, args)) {
    return unknownAt(scope, node);
  }
  if (name === "addEventListener") {
    waits(call, args);
  }
  if (ASKING.has(name) || name === "getComputedStyle") {
    return ask(call, args);
  }
  const own = ownCall(call, heldBy(call), args);
  if (own !== undefined) {
    return own;
  }
  const isMethod = on.some(({ kind }) => kind === "list" || kind === "element") || COUNT.has(name);
  if (isMethod && !OF_LANGUAGE.test(written)) {
    return methodOf(call, args);
  }
  return objectCall({ ...call, name: written }, args);
}

/** The calls of Object that change what it is given, then every other call of the language. */
function objectCall(call: Call, args: readonly Values[]): Values {
  const { reader, scope, node, name } = call;
  const [first, second] = node.arguments;
  if (name === "Object.defineProperty" && first && second) {
    for (const key of args[1] ?? []) {
      if (key.kind === "text") {
        replaces(reader, scope, `${writtenName(first)}.${key.text}`, second);
      }
    }
  }
  if (name === "Object.assign") {
    assignFields(reader, args);
  }
  return languageCall(call, args);
}

function callOf(reader: Reader, node: CallExpression, scope: Scope): Values {
  const { callee } = node;
  if (callee.type === "MemberExpression") {
    return memberCall(reader, node, scope);
  }
  const args = argumentsOf(reader, node, scope);
  if (callee.type === "Super") {
    return [];
  }
  const call: Call = { reader, scope, node, name: writtenName(callee), on: [] };
  if (call.name === "getComputedStyle") {
    return ask(call, args);
  }
  const values = reader.evaluate(callee, scope);
  if (values.length === 0) {
    return []; // A name that has no value yet; once all is read it is unknown.
  }
  if (call.name === "eval") {
    reader.refuse(placeIn(scope, node), "the check cannot read what `eval` runs");
  }
  return ownCall(call, values, args) ?? languageCall(call, args);
}

function newOf(reader: Reader, node: NewExpression, scope: Scope): Values {
  const call: Call = { reader, scope, node, name: writtenName(node.callee), on: [] };
  reader.evaluate(node.callee, scope);
  const args = argumentsOf(reader, node, scope);
  if (/(?:^|\.)\w*Event$/u.test(call.name)) {
    sends(call, args);
  }
  if (call.name === "Function") {
    reader.refuse(placeIn(scope, node), "the check cannot read what `new Function` runs");
  }
  return languageCall(call, args);
}

/** Notes a call or an object of the browser's that the suite puts its own in place of. */
function replaces(reader: Reader, scope: Scope, name: string, node: AnyNode): void {
  if (!/^(?:window\.)?__|^\.|\.$/u.test(name)) {
    reader.note({ place: placeIn(scope, node), name });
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
