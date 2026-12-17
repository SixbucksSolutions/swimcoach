// What the suite asks of an element once it has one: a child, an attribute, its own name. Each is a use
// of a page hook, or is refused when the check cannot tell which hook it needs.
import type { AnyNode, MemberExpression } from "acorn";
import { slotOf } from "./lists.ts";
import type { Reader } from "./reader.ts";
import { placeIn, type Scope } from "./scope.ts";
import type { Step } from "./selector.ts";
import { type Place, placeAt, type Text, UNREAD_HOLE } from "./text.ts";
import {
  type ElementValue,
  hasElement,
  isElement,
  itemsOf,
  NUMBER,
  type Value,
  type Values,
} from "./values.ts";
import { ASKING, BROWSER, CHILDREN, NAMES, UNREADABLE } from "./vocabulary.ts";

/** The page's document, where a path starts. */
const PAGE: ElementValue = { kind: "element", steps: [], known: true };
/** An element the check knows nothing about. */
const SOME_ELEMENT: ElementValue = { kind: "element", steps: [], known: false };

const CUSTOM_PROPERTY = /(?<![\w-])--[A-Za-z][\w-]*/gu;
/** The same where only `var()` shows that a text is a style and not a command's flag. */
const CUSTOM_PROPERTY_IN_VAR = /(?<=var\(\s*)--[A-Za-z][\w-]*/gu;

const UNREAD_PROPERTY = new RegExp(String.raw`(?:(?<=var\(\s*)|--)${UNREAD_HOLE}`, "gu");

function elementsIn(values: Values): ElementValue[] {
  const found = values.filter((value) => isElement(value));
  if (found.length === 0) {
    return [SOME_ELEMENT];
  }
  return found;
}

/** Notes that the suite needs this element. */
function noteElement(reader: Reader, { steps, known }: ElementValue, place: Place): void {
  const [first] = steps;
  if (first === undefined) {
    return;
  }
  if (!known && first.features.every((feature) => !/^[#.]/u.test(feature))) {
    const names = first.features.join("");
    reader.refuse(place, `the check cannot tell which element \`${names}\` is asked of`);
    return;
  }
  reader.note({ place, steps });
  for (const [index, step] of steps.entries()) {
    if (step.absent.length > 0) {
      const other = { ...step, features: [...step.features, ...step.absent], absent: [] };
      reader.note({ place, steps: [...steps.slice(0, index), other] });
    }
  }
}

/** The element with more asked of it: a class, an attribute, a tag. */
function withFeatures(element: ElementValue, features: readonly string[]): ElementValue {
  const last = element.steps.at(-1);
  if (last === undefined) {
    const steps: Step[] = [{ direct: false, features, absent: [] }];
    return { kind: "element", steps, known: false };
  }
  const own = last.features.filter((feature) => feature !== "*"); // "*" says nothing once a name does.
  const all = [...new Set([...own, ...features])];
  return { ...element, steps: [...element.steps.slice(0, -1), { ...last, features: all }] };
}

function childOf(element: ElementValue, feature: string, direct: boolean): ElementValue {
  const step: Step = { direct, features: [feature], absent: [] };
  return { ...element, steps: [...element.steps, step] };
}

/** Notes every custom property in a text, each where it was written. */
function customPropertiesIn(
  reader: Reader,
  { text, marks }: Text,
  pattern = CUSTOM_PROPERTY,
): void {
  for (const { 0: name, index } of text.matchAll(pattern)) {
    reader.note({ place: placeAt(marks, index), name });
  }
  for (const { index } of text.matchAll(UNREAD_PROPERTY)) {
    const why = "the check cannot tell which custom property this is";
    reader.refuse(placeAt(marks, index), why);
  }
}

/** Looks at a text a case writes for the custom properties it asks the page for. */
function stylesIn(reader: Reader, scope: Scope, text: Text): void {
  if (scope.unit.page) {
    customPropertiesIn(reader, text);
  } else {
    customPropertiesIn(reader, text, CUSTOM_PROPERTY_IN_VAR);
  }
}

/** What a property of these values holds. */
function fieldOf(reader: Reader, values: Values, name: string, place: Place): Values {
  if (name === "page") {
    return [PAGE];
  }
  if (name === "length") {
    return NUMBER;
  }
  const found = values.flatMap((value): Values => {
    if (value.kind === "record") {
      return value.fields.get(name)?.values ?? [];
    }
    if (value.kind === "element") {
      return [partOfElement(reader, value, name, place)];
    }
    return [{ kind: "unknown", at: place }];
  });
  return reader.orUnknown(found, place);
}

function partOfElement(reader: Reader, element: ElementValue, name: string, at: Place): Value {
  const child = CHILDREN.get(name);
  if (child !== undefined) {
    const found = childOf(element, child, true);
    noteElement(reader, found, at);
    return found;
  }
  if (element.steps.length === 0 && element.known) {
    if (name === "documentElement") {
      return childOf(element, "html", false);
    }
    if (name === "body" || name === "head") {
      return childOf(element, name, false);
    }
  }
  return { kind: "unknown", at };
}

/** Whether a name of the page's window is the browser's, or one the suite gave it. */
function isKnownGlobal(reader: Reader, name: string): boolean {
  return (
    name in globalThis ||
    BROWSER.has(name) ||
    name.startsWith("__") ||
    reader.window.fields.has(name)
  );
}

/** Refuses a property that says something of the markup the check cannot follow from here. */
function checkProperty(reader: Reader, name: string, on: Values, place: Place): void {
  const inPage = hasElement(on);
  if (ASKING.has(name) || (inPage && UNREADABLE.has(name))) {
    reader.refuse(place, `the check cannot follow \`${name}\` here`);
  }
  if (NAMES.has(name) && name !== "class" && (inPage || name !== "id")) {
    reader.refuse(place, `the check cannot tell which names this \`${name}\` is held against`);
  }
  if (name.startsWith("--") && (inPage || on.some(({ kind }) => kind === "style"))) {
    reader.note({ place, name });
  }
  if (on.includes(reader.window) && !isKnownGlobal(reader, name)) {
    reader.refuse(place, `the check does not know \`window.${name}\``);
  }
}

/** The values with an unknown one taken as an element, where page script asks something of it. */
function inScript(scope: Scope, values: Values): Values {
  if (scope.unit.page && values.length > 0 && values.every(({ kind }) => kind === "unknown")) {
    return [...values, SOME_ELEMENT];
  }
  return values;
}

function receiverOf(reader: Reader, node: AnyNode, scope: Scope): Values {
  return inScript(scope, reader.evaluate(node, scope));
}

interface Property {
  /** One name when it is written out, each of its texts when it is worked out; with where it comes from. */
  readonly names: readonly { readonly name: string; readonly place: Place }[];
  /** True when it can be something the check does not know. */
  readonly unread: boolean;
}

function propertyOf(reader: Reader, node: MemberExpression, scope: Scope): Property {
  const here = placeIn(scope, node.property);
  if (!node.computed && node.property.type === "Identifier") {
    return { names: [{ name: node.property.name, place: here }], unread: false };
  }
  if (node.property.type === "PrivateIdentifier") {
    return { names: [], unread: false };
  }
  const values = reader.evaluate(node.property, scope);
  return {
    names: values.flatMap((value) => {
      if (value.kind === "text") {
        return [{ name: value.text, place: value.marks[0]?.place ?? here }];
      }
      return [];
    }),
    unread: values.some(({ kind }) => kind === "unknown"),
  };
}

function memberOf(reader: Reader, node: MemberExpression, scope: Scope): Values {
  reader.reach(scope.unit, node.property.start);
  const on = receiverOf(reader, node.object, scope);
  const { names, unread } = propertyOf(reader, node, scope);
  if (unread && on.some(({ kind }) => kind === "element" || kind === "style")) {
    const why = "the check cannot tell which property of the element this is";
    reader.refuse(placeIn(scope, node.property), why);
  }
  if (!reader.followed.has(node)) {
    for (const { name, place } of names) {
      checkProperty(reader, name, on, place);
    }
  }
  if (names.length > 0) {
    return names.flatMap(({ name, place }) => fieldOf(reader, on, name, place));
  }
  if (node.property.type === "Literal" && typeof node.property.value === "number") {
    return slotOf(on, node.property.value);
  }
  return itemsOf(on);
}

export {
  checkProperty,
  customPropertiesIn,
  elementsIn,
  fieldOf,
  inScript,
  isKnownGlobal,
  memberOf,
  noteElement,
  PAGE,
  propertyOf,
  receiverOf,
  SOME_ELEMENT,
  stylesIn,
  withFeatures,
};
