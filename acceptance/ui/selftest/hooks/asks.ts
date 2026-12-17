// The calls that ask something of the page, each read as the page hooks it needs.
import type { CallExpression, NewExpression } from "acorn";
import {
  customPropertiesIn,
  elementsIn,
  SOME_ELEMENT,
  useElement,
  useName,
  withFeatures,
} from "./elements.ts";
import type { Reader } from "./reader.ts";
import { parseSelector } from "./selector.ts";
import type { Place, Text } from "./text.ts";
import { type ElementValue, idOf, NUMBER, type Scope, type Value, type Values } from "./values.ts";

interface Asked {
  readonly reader: Reader;
  readonly scope: Scope;
  readonly node: CallExpression | NewExpression;
  readonly name: string;
  /** What the call is made on. */
  readonly on: Values;
}

type Answer = (asked: Asked, args: readonly Values[]) => Values;

function placeOf({ scope, node }: Asked): Place {
  return scope.unit.placeOf(node.start);
}

function unknownHere(asked: Asked): Value {
  return { kind: "unknown", at: placeOf(asked) };
}

/** Each text an argument can be; anything else it can be is refused, at the place it comes from. */
function textsOf(asked: Asked, values: Values | undefined): (Text & { place: Place })[] {
  const { reader } = asked;
  if (values === undefined || values.length === 0) {
    reader.refuse(placeOf(asked), `the check cannot tell what \`${asked.name}\` is given here`);
    return [];
  }
  return values.flatMap((value) => {
    if (value.kind === "text") {
      return [{ ...value, place: value.marks[0]?.place ?? placeOf(asked) }];
    }
    let place = placeOf(asked);
    if (value.kind === "unknown") {
      place = value.at;
    }
    reader.refuse(place, `the check cannot tell what \`${asked.name}\` is given here`);
    return [];
  });
}

/** Every element a selector can mean, asked of each of these. */
function found(asked: Asked, on: readonly ElementValue[], text: Text & { place: Place }): Values {
  try {
    return parseSelector(text.text).flatMap(({ steps }) =>
      on.map((from) => {
        const element = { ...from, steps: [...from.steps, ...steps] };
        useElement(asked.reader, element, text.place);
        return element;
      }),
    );
  } catch (error) {
    asked.reader.refuse(text.place, (error as Error).message);
    return [];
  }
}

const bySelector: Answer = (asked, args) => {
  const on = elementsIn(asked.on);
  return textsOf(asked, args[0]).flatMap((text) => found(asked, on, text));
};

/** `matches` and `closest` look outward, so what they are called on says nothing about the path. */
const outward: Answer = (asked, args) =>
  textsOf(asked, args[0]).flatMap((text) => found(asked, [SOME_ELEMENT], text));

/** A lookup by one name, such as a class or an attribute's value, as the selector it stands for. */
function byName(selector: (name: string) => string): Answer {
  return (asked, args) =>
    textsOf(asked, args[0]).flatMap((text) =>
      found(asked, elementsIn(asked.on), { ...text, text: selector(text.text) }),
    );
}

const byAttribute: Answer = (asked, args) => {
  const { reader, on } = asked;
  for (const { text, place } of textsOf(asked, args[0])) {
    if ((text === "class" || text === "id") && !reader.followed.has(asked.node)) {
      reader.refuse(place, `the check cannot tell which names this \`${text}\` is held against`);
    } else if (text !== "class" && text !== "id") {
      for (const element of elementsIn(on)) {
        useElement(reader, withFeatures(element, [`[${text}]`]), place);
      }
    }
  }
  return [unknownHere(asked)];
};

const ofClassList: Answer = (asked, args) => {
  for (const { text, place } of args.flatMap((values) => textsOf(asked, values))) {
    for (const element of elementsIn(asked.on)) {
      useElement(asked.reader, withFeatures(element, [`.${text}`]), place);
    }
  }
  return NUMBER;
};

/** getComputedStyle: its first argument is the element, its second a pseudo-element of it. */
const ofStyle: Answer = (asked, args) => {
  if (args.length > 1) {
    for (const { text, place } of textsOf(asked, args[1])) {
      for (const element of elementsIn(asked.on)) {
        useElement(asked.reader, withFeatures(element, [text]), place);
      }
    }
  }
  return [{ kind: "style" }];
};

/** Script for the page: a text of it, or a function, which gets the element it is run on first. */
const runs: Answer = (asked, args) => {
  const { reader, scope, node, on } = asked;
  const [script = [], ...rest] = args;
  const functions = script.filter((value) => value.kind === "function");
  if (functions.length === 0 || functions.length < script.length) {
    const texts = script.filter(({ kind }) => kind !== "function");
    textsOf(asked, texts).forEach((text) => reader.script(text));
  }
  for (const { text, place } of rest.flatMap((values) =>
    values.flatMap((value) => {
      if (value.kind === "text") {
        return [{ text: value.text, place: value.marks[0]?.place ?? placeOf(asked) }];
      }
      return [];
    }),
  )) {
    customPropertiesIn(reader, text, place);
  }
  const elements = elementsIn(on).filter((element) => element.steps.length > 0 || !element.known);
  for (const fn of functions) {
    const site = idOf(scope.unit.id, node);
    if (elements.length > 0) {
      reader.call(fn, [elements, ...rest], site);
    } else {
      reader.call(fn, rest, site);
    }
  }
  return [unknownHere(asked)];
};

const ofCustomProperty: Answer = (asked, args) => {
  for (const { text, place } of textsOf(asked, args[0])) {
    customPropertiesIn(asked.reader, text, place);
  }
  return [unknownHere(asked)];
};

const sends: Answer = (asked, args) => {
  const [event] = args;
  // An event made with `new` was read where it was made.
  if (event?.some(({ kind }) => kind === "text")) {
    textsOf(asked, event).forEach(({ text, place }) => useName(asked.reader, text, place));
  } else if (asked.node.type === "NewExpression") {
    textsOf(asked, event);
  }
  return [unknownHere(asked)];
};

const refused: Answer = (asked) => {
  asked.reader.refuse(placeOf(asked), `the check cannot read \`${asked.name}\`; use a locator`);
  return [unknownHere(asked)];
};

const ANSWERS: ReadonlyMap<string, Answer> = new Map([
  ["querySelector", bySelector],
  ["querySelectorAll", bySelector],
  ["locator", bySelector],
  ["waitForSelector", bySelector],
  ["$", bySelector],
  ["$$", bySelector],
  ["matches", outward],
  ["closest", outward],
  ["getElementById", byName((id) => `#${id}`)],
  ["getElementsByClassName", byName((names) => `.${names.trim().split(/\s+/u).join(".")}`)],
  ["getElementsByTagName", byName((tag) => tag)],
  ["getByRole", byName((role) => `[role="${role}"]`)],
  ["getByLabel", byName((label) => `[aria-label="${label}"]`)],
  ["getByTestId", byName((id) => `[data-testid="${id}"]`)],
  ["getByTitle", byName((title) => `[title="${title}"]`)],
  ["getAttribute", byAttribute],
  ["hasAttribute", byAttribute],
  ["classList", ofClassList],
  ["getComputedStyle", ofStyle],
  ["getPropertyValue", ofCustomProperty],
  ["evaluate", runs],
  ["evaluateAll", runs],
  ["evaluateHandle", runs],
  ["addInitScript", runs],
  ["waitForFunction", runs],
  ["dispatchEvent", sends],
]);

/** Playwright's shortcuts: asked of the page itself, each takes a selector first. */
const SHORTCUTS = new Set([
  ..."click dblclick tap hover focus check uncheck press type fill selectOption setChecked".split(" "),
  ..."dispatchEvent innerText innerHTML textContent inputValue isVisible isHidden isEnabled".split(" "),
  ..."isDisabled isChecked isEditable getAttribute setInputFiles".split(" "),
]);

/** Reads a shortcut asked of the page itself. Returns false when the call is something else. */
function askedOfPage(asked: Asked, args: readonly Values[]): boolean {
  const { on, name, scope } = asked;
  const isPage = on.some((value) => value.kind === "element" && value.known && !value.steps.length);
  if (scope.unit.page || !isPage || !SHORTCUTS.has(name)) {
    return false;
  }
  const elements = bySelector(asked, args);
  if (name === "getAttribute") {
    byAttribute({ ...asked, on: elements }, args.slice(1));
  } else if (name === "dispatchEvent") {
    sends(asked, args.slice(1));
  }
  return true;
}

/** Reads a call that asks something of the page, and gives the elements it finds. */
function ask(asked: Asked, args: readonly Values[]): Values {
  return (ANSWERS.get(asked.name) ?? refused)(asked, args);
}

export type { Asked };
export { ask, askedOfPage };
