// What the suite asks of an element once it has one: a child, an attribute, its own name. Each is a use
// of a page hook, or is refused when the check cannot tell which hook it needs.
import type { AnyNode, Identifier, MemberExpression } from "acorn";
import { evaluate, itemsOf } from "./expressions.ts";
import type { Reader } from "./reader.ts";
import type { Step } from "./selector.ts";
import { type Place, type Text, UNREAD_HOLE } from "./text.ts";
import { type ElementValue, NUMBER, type Scope, type Value, type Values } from "./values.ts";

/** The page's document, where a path starts. */
const PAGE: ElementValue = { kind: "element", steps: [], known: true };
/** An element the check knows nothing about. */
const SOME_ELEMENT: ElementValue = { kind: "element", steps: [], known: false };

/** Every way to look for an element or to ask for a part of one. Each MUST be a call, so it can be read. */
const ASKING = new Set([
  ..."querySelector querySelectorAll closest matches webkitMatchesSelector getElementById".split(" "),
  ..."getElementsByClassName getElementsByTagName getElementsByName locator frameLocator".split(" "),
  ..."waitForSelector getByRole getByLabel getByTestId getByTitle getByAltText".split(" "),
  ..."getByPlaceholder getAttribute hasAttribute getPropertyValue evaluate evaluateAll".split(" "),
  ..."evaluateHandle addInitScript waitForFunction dispatchEvent addStyleTag".split(" "),
  ..."addScriptTag setContent $ $$ $eval $$eval dragAndDrop insertAdjacentHTML".split(" "),
  ..."createTreeWalker createNodeIterator getAttributeNode getAttributeNames".split(" "),
]);
/** What gives markup, or walks it, with no name the check could hold against the list. */
const UNREADABLE = new Set([
  ..."innerHTML outerHTML attributes dataset shadowRoot parentElement parentNode".split(" "),
  ..."nextSibling previousSibling nextElementSibling previousElementSibling".split(" "),
  ..."ariaLabel ariaHidden role classList".split(" "),
]);
/** The children of an element: "*" for elements, "::text" for a text node of its own. */
const CHILDREN: ReadonlyMap<string, string> = new Map([
  ["children", "*"],
  ["childElementCount", "*"],
  ["firstElementChild", "*"],
  ["lastElementChild", "*"],
  ["childNodes", "::text"],
  ["firstChild", "::text"],
  ["lastChild", "::text"],
]);
/** An element's own name, as a property and as an attribute. */
const NAMES: ReadonlyMap<string, "class" | "id" | "tag"> = new Map([
  ["className", "class"],
  ["class", "class"],
  ["id", "id"],
  ["tagName", "tag"],
  ["nodeName", "tag"],
  ["localName", "tag"],
]);
const CUSTOM_PROPERTY = /(?<![\w-])--[A-Za-z][\w-]*/gu;

function elementsIn(values: Values): ElementValue[] {
  const found = values.filter((value) => value.kind === "element");
  if (found.length === 0) {
    return [SOME_ELEMENT];
  }
  return found;
}

/** Notes that the suite needs this element. */
function useElement(reader: Reader, { steps, known }: ElementValue, place: Place): void {
  const [first] = steps;
  if (first === undefined) {
    return;
  }
  if (!known && first.features.every((feature) => !/^[#.]/u.test(feature))) {
    const names = first.features.join("");
    reader.refuse(place, `the check cannot tell which element \`${names}\` is asked of`);
    return;
  }
  reader.use({ place, steps });
  for (const [index, step] of steps.entries()) {
    if (step.absent.length > 0) {
      const other = { ...step, features: [...step.features, ...step.absent], absent: [] };
      reader.use({ place, steps: [...steps.slice(0, index), other] });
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
  const all = [...new Set([...last.features, ...features])];
  return { ...element, steps: [...element.steps.slice(0, -1), { ...last, features: all }] };
}

function childOf(element: ElementValue, features: readonly string[], direct = true): ElementValue {
  return { ...element, steps: [...element.steps, { direct, features, absent: [] }] };
}

/** Notes a name of its own, such as `--slot`. */
function useName(reader: Reader, name: string, place: Place): void {
  reader.use({ place, name });
}

/** Notes every custom property in a text the page runs or is given. */
function customPropertiesIn(reader: Reader, text: string, place: Place): void {
  for (const [name] of text.matchAll(CUSTOM_PROPERTY)) {
    useName(reader, name, place);
  }
  if (text.includes(`var(${UNREAD_HOLE}`) || text.includes(`--${UNREAD_HOLE}`)) {
    reader.refuse(place, "the check cannot tell which custom property this is");
  }
}

function textInPage(reader: Reader, scope: Scope, text: Text): void {
  const place = text.marks[0]?.place;
  if (scope.unit.page && place !== undefined) {
    customPropertiesIn(reader, text.text, place);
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
    const found = childOf(element, [child]);
    useElement(reader, found, at);
    return found;
  }
  if (element.steps.length === 0 && element.known) {
    if (name === "documentElement") {
      return childOf(element, ["html"], false);
    }
    if (name === "body" || name === "head") {
      return childOf(element, [name], false);
    }
  }
  return { kind: "unknown", at };
}

/** Refuses a way to ask that is taken out of its object, because its calls can no longer be followed. */
function pickedOut(reader: Reader, scope: Scope, { name, start }: Identifier): void {
  if (ASKING.has(name) || UNREADABLE.has(name) || name === "className" || name === "tagName") {
    reader.refuse(scope.unit.placeOf(start), `the check cannot follow \`${name}\` here`);
  }
}

/**
 * The names a property can have: one when it is written out, each of its texts when it is worked out.
 * `unread` when it can be something the check does not know.
 */
function propertyNames(
  reader: Reader,
  node: MemberExpression,
  scope: Scope,
): { names: string[]; unread: boolean } {
  if (!node.computed && node.property.type === "Identifier") {
    return { names: [node.property.name], unread: false };
  }
  if (node.property.type === "PrivateIdentifier") {
    return { names: [], unread: false };
  }
  const values = evaluate(reader, node.property, scope);
  return {
    names: values.flatMap((value) => {
      if (value.kind === "text") {
        return [value.text];
      }
      return [];
    }),
    unread: values.some(({ kind }) => kind === "unknown"),
  };
}

function checkProperty(reader: Reader, name: string, on: Values, place: Place): void {
  const inPage = on.some(({ kind }) => kind === "element");
  if (ASKING.has(name) || (inPage && UNREADABLE.has(name))) {
    reader.refuse(place, `the check cannot follow \`${name}\` here`);
  }
  if (NAMES.has(name) && name !== "class" && (inPage || name !== "id")) {
    reader.refuse(place, `the check cannot tell which names this \`${name}\` is held against`);
  }
  if (name.startsWith("--")) {
    useName(reader, name, place);
  }
}

/** An element in page script; elsewhere only what the check knows to be one. */
function receiverOf(reader: Reader, node: AnyNode, scope: Scope): Values {
  const values = evaluate(reader, node, scope);
  if (scope.unit.page && values.length > 0 && values.every(({ kind }) => kind === "unknown")) {
    return [...values, SOME_ELEMENT];
  }
  return values;
}

function memberOf(reader: Reader, node: MemberExpression, scope: Scope): Values {
  const place = scope.unit.placeOf(node.property.start);
  reader.reach(scope.unit, node.property.start);
  const on = receiverOf(reader, node.object, scope);
  const { names, unread } = propertyNames(reader, node, scope);
  if (unread && on.some(({ kind }) => kind === "element" || kind === "style")) {
    reader.refuse(place, "the check cannot tell which property of the element this is");
  }
  if (!reader.followed.has(node)) {
    names.forEach((name) => checkProperty(reader, name, on, place));
  }
  if (names.length > 0) {
    return names.flatMap((name) => fieldOf(reader, on, name, place));
  }
  if (node.property.type === "Literal" && typeof node.property.value === "number") {
    const { value: index } = node.property;
    return on.flatMap((value) => {
      if (value.kind === "list" && value.slots !== undefined) {
        return value.slots[index]?.values ?? [];
      }
      return itemsOf([value]);
    });
  }
  return itemsOf(on);
}

export {
  ASKING,
  childOf,
  customPropertiesIn,
  elementsIn,
  fieldOf,
  memberOf,
  NAMES,
  PAGE,
  pickedOut,
  propertyNames,
  receiverOf,
  SOME_ELEMENT,
  textInPage,
  useElement,
  useName,
  withFeatures,
};
