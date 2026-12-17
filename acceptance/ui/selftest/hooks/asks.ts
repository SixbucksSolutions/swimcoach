// The calls that ask something of the page, each read as the page hooks it needs.
import type { CallExpression, NewExpression } from "acorn";
import {
  customPropertiesIn,
  elementsIn,
  noteElement,
  SOME_ELEMENT,
  withFeatures,
} from "./elements.ts";
import type { Reader } from "./reader.ts";
import { placeIn, type Scope, unknownAt } from "./scope.ts";
import { parseSelector } from "./selector.ts";
import type { Place, Text } from "./text.ts";
import { type ElementValue, hasElement, idOf, isElement, NUMBER, type Values } from "./values.ts";
import { BROWSER_EVENTS, SHORTCUTS, TAKES_TEXT } from "./vocabulary.ts";

/** One call, with what it is made on. */
interface Call {
  readonly reader: Reader;
  readonly scope: Scope;
  readonly node: CallExpression | NewExpression;
  readonly name: string;
  readonly on: Values;
}

type Answer = (call: Call, args: readonly Values[]) => Values;

interface PlacedText extends Text {
  readonly place: Place;
}

function unknownHere({ scope, node }: Call): Values {
  return unknownAt(scope, node);
}

/** The texts among these values, with the place each was written. */
function textsIn({ scope, node }: Call, values: Values): PlacedText[] {
  return values.flatMap((value) => {
    if (value.kind === "text") {
      return [{ ...value, place: value.marks[0]?.place ?? placeIn(scope, node) }];
    }
    return [];
  });
}

/** Each text an argument can be; anything else it can be is refused, at the place it comes from. */
function textsOf(call: Call, values: Values | undefined): PlacedText[] {
  const { reader, scope, node, name } = call;
  const why = `the check cannot tell what \`${name}\` is given here`;
  if (values === undefined || values.length === 0) {
    reader.refuse(placeIn(scope, node), why);
    return [];
  }
  for (const value of values) {
    if (value.kind === "unknown") {
      reader.refuse(value.at, why);
    } else if (value.kind !== "text") {
      reader.refuse(placeIn(scope, node), why);
    }
  }
  return textsIn(call, values);
}

/** Every element a selector can mean, asked of each of these. */
function found(call: Call, on: readonly ElementValue[], text: PlacedText): Values {
  try {
    return parseSelector(text.text).flatMap(({ steps }) =>
      on.map((from) => {
        const element = { ...from, steps: [...from.steps, ...steps] };
        noteElement(call.reader, element, text.place);
        return element;
      }),
    );
  } catch (error) {
    call.reader.refuse(text.place, (error as Error).message);
    return [];
  }
}

function bySelector(call: Call, args: readonly Values[]): Values {
  const on = elementsIn(call.on);
  return textsOf(call, args[0]).flatMap((text) => found(call, on, text));
}

/** `matches` and `closest` look outward, so what they are called on says nothing about the path. */
function outward(call: Call, args: readonly Values[]): Values {
  return textsOf(call, args[0]).flatMap((text) => found(call, [SOME_ELEMENT], text));
}

/** The selector each lookup by a name stands for. */
// biome-ignore-start lint/security/noSecrets: names of the DOM's, which read as high entropy.
const SELECTORS: ReadonlyMap<string, (name: string) => string> = new Map([
  ["getByLabel", (label) => `[aria-label="${label}"]`],
  ["getByRole", (role) => `[role="${role}"]`],
  ["getByTestId", (id) => `[data-testid="${id}"]`],
  ["getByTitle", (title) => `[title="${title}"]`],
  ["getElementById", (id) => `#${id}`],
  ["getElementsByClassName", (names) => `.${names.trim().split(/\s+/u).join(".")}`],
  ["getElementsByTagName", (tag) => tag],
]);
// biome-ignore-end lint/security/noSecrets: the names end here.

function byName(call: Call, args: readonly Values[]): Values {
  const on = elementsIn(call.on);
  const selector = SELECTORS.get(call.name) ?? String;
  return textsOf(call, args[0]).flatMap((text) =>
    found(call, on, { ...text, text: selector(text.text) }),
  );
}

function byAttribute(call: Call, args: readonly Values[]): Values {
  const { reader, on, node } = call;
  for (const { text, place } of textsOf(call, args[0])) {
    if (text !== "class" && text !== "id") {
      for (const element of elementsIn(on)) {
        noteElement(reader, withFeatures(element, [`[${text}]`]), place);
      }
    } else if (!reader.followed.has(node)) {
      reader.refuse(place, `the check cannot tell which names this \`${text}\` is held against`);
    }
  }
  return unknownHere(call);
}

function ofClassList(call: Call, args: readonly Values[]): Values {
  for (const { text, place } of args.flatMap((values) => textsOf(call, values))) {
    for (const element of elementsIn(call.on)) {
      noteElement(call.reader, withFeatures(element, [`.${text}`]), place);
    }
  }
  return NUMBER;
}

/** getComputedStyle: its first argument is the element, its second a pseudo-element of it. */
function ofStyle(call: Call, args: readonly Values[]): Values {
  const [on = [], ...pseudo] = args;
  for (const { text, place } of pseudo.flatMap((values) => textsOf(call, values))) {
    for (const element of elementsIn(on)) {
      noteElement(call.reader, withFeatures(element, [text]), place);
    }
  }
  return [{ kind: "style" }];
}

/** Script for the page: a text of it, or a function, which gets the element it is run on first. */
function runs(call: Call, args: readonly Values[]): Values {
  const { reader, scope, node, on } = call;
  const [script = [], ...rest] = args;
  const functions = script.filter((value) => value.kind === "function");
  if (functions.length === 0 || functions.length < script.length) {
    const texts = script.filter(({ kind }) => kind !== "function");
    for (const text of textsOf(call, texts)) {
      reader.script(text);
    }
  }
  for (const text of rest.flatMap((values) => textsIn(call, values))) {
    customPropertiesIn(reader, text);
  }
  for (const fn of functions) {
    reader.call(fn, handedTo(on, rest), idOf(scope.unit.id, node));
  }
  return unknownHere(call);
}

/** What a function run in the page is given: the element it is run on, if it is run on one, and the argument. */
function handedTo(on: Values, rest: readonly Values[]): readonly Values[] {
  const elements = elementsIn(on).filter((element) => !isPage(element));
  if (elements.length === 0) {
    return rest;
  }
  if (hasElement(on)) {
    return [elements, ...rest];
  }
  return [[...elements, ...(rest[0] ?? [])], ...rest]; // It MAY be the page or an element.
}

function isPage({ known, steps }: ElementValue): boolean {
  return known && steps.length === 0;
}

function ofCustomProperty(call: Call, args: readonly Values[]): Values {
  for (const text of textsOf(call, args[0])) {
    customPropertiesIn(call.reader, text);
  }
  return unknownHere(call);
}

/** An event sent by its name. One made with `new` was read where it was made. */
function sends(call: Call, args: readonly Values[]): Values {
  const [event = []] = args;
  if (call.node.type === "NewExpression" || textsIn(call, event).length > 0) {
    for (const { text, place } of textsOf(call, event)) {
      call.reader.note({ place, name: text });
    }
  }
  return unknownHere(call);
}

/** An event waited for, which is a page hook only when the browser does not send it itself. */
function waits(call: Call, args: readonly Values[]): void {
  for (const { text, place } of textsOf(call, args[0])) {
    if (!BROWSER_EVENTS.has(text)) {
      call.reader.note({ place, name: text });
    }
  }
}

function refused(call: Call): Values {
  const place = placeIn(call.scope, call.node);
  call.reader.refuse(place, `the check cannot read \`${call.name}\`; look with a selector`);
  return unknownHere(call);
}

const ANSWERS: ReadonlyMap<string, Answer> = new Map([
  ["$", bySelector],
  ["$$", bySelector],
  ["addInitScript", runs],
  ["classList", ofClassList],
  ["closest", outward],
  ["dispatchEvent", sends],
  ["evaluate", runs],
  ["evaluateAll", runs],
  ["evaluateHandle", runs],
  ["getAttribute", byAttribute],
  ["getComputedStyle", ofStyle],
  ["getPropertyValue", ofCustomProperty],
  ["hasAttribute", byAttribute],
  ["locator", bySelector],
  ["matches", outward],
  ["querySelector", bySelector],
  ["querySelectorAll", bySelector],
  ["setProperty", ofCustomProperty],
  ["waitForFunction", runs],
  ["waitForSelector", bySelector],
  ...[...SELECTORS.keys()].map((name): [string, Answer] => [name, byName]),
]);

/** Whether a shortcut is asked of the page: for sure, or going by what it is given. */
function isShortcut({ on, name, scope, ...call }: Call, args: readonly Values[]): boolean {
  if (scope.unit.page || !SHORTCUTS.has(name)) {
    return false;
  }
  if (hasElement(on)) {
    return on.some((value) => isElement(value) && isPage(value));
  }
  const texts = args.filter((values) => textsIn({ on, name, scope, ...call }, values).length > 0);
  return texts.length > 1 || (texts.length > 0 && !TAKES_TEXT.has(name));
}

/** Reads a shortcut asked of the page itself. Returns false when the call is something else. */
function askedOfPage(call: Call, args: readonly Values[]): boolean {
  const { name } = call;
  if (!isShortcut(call, args)) {
    return false;
  }
  const elements = bySelector(call, args);
  if (name === "getAttribute") {
    byAttribute({ ...call, on: elements }, args.slice(1));
  } else if (name === "dispatchEvent") {
    sends(call, args.slice(1));
  }
  return true;
}

/** Reads a call that asks something of the page, and gives the elements it finds. */
function ask(call: Call, args: readonly Values[]): Values {
  // In the page itself, `document.evaluate` takes an XPath and not a script.
  const isPath = call.name === "evaluate" && (call.scope.unit.page || onDocument(call));
  if (isPath) {
    return refused(call);
  }
  return (ANSWERS.get(call.name) ?? refused)(call, args);
}

function onDocument({ node }: Call): boolean {
  const { callee } = node;
  return (
    callee.type === "MemberExpression" &&
    callee.object.type === "Identifier" &&
    callee.object.name === "document"
  );
}

export type { Call };
export { ask, askedOfPage, sends, waits };
