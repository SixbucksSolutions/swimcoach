// Texts as a case writes them: a literal, a template with holes, two texts added. Page script and
// selectors are put together this way, so each part keeps the place it was written at.
import type { AnyNode, BinaryExpression, Literal, TemplateLiteral } from "acorn";
import { stylesIn } from "./elements.ts";
import { compared } from "./names.ts";
import type { Reader } from "./reader.ts";
import { placeIn, type Scope, unknownAt } from "./scope.ts";
import { joinTexts, marksOf, NUMBER_HOLE, type Text, UNREAD_HOLE } from "./text.ts";
import { NUMBER, type Value, type Values } from "./values.ts";

/** The most texts one template is worked out to; past it the check cannot tell. */
const MOST_TEXTS = 400;

function literalOf(reader: Reader, node: Literal, scope: Scope): Values {
  if (typeof node.value !== "string") {
    if (node.regex !== undefined) {
      return unknownAt(scope, node);
    }
    return NUMBER;
  }
  const raw = (node.raw ?? "").slice(1, -1);
  const marks = marksOf(scope.unit, node.start + 1, raw, node.value);
  stylesIn(reader, scope, { text: node.value, marks });
  return [{ kind: "text", text: node.value, marks }];
}

/** A value as it stands inside a longer text. */
function partOf(value: Value, scope: Scope, node: AnyNode): Text {
  switch (value.kind) {
    case "text":
      return value;
    case "number":
      return { text: NUMBER_HOLE, marks: [{ from: 0, place: placeIn(scope, node) }] };
    case "unknown":
      return { text: UNREAD_HOLE, marks: [{ from: 0, place: value.at }] };
    default:
      return { text: UNREAD_HOLE, marks: [{ from: 0, place: placeIn(scope, node) }] };
  }
}

/** Every text these parts can make, one after the other. */
function combine(parts: readonly (readonly Text[])[], otherwise: Values): Values {
  const count = parts.reduce((product, options) => product * options.length, 1);
  if (count > MOST_TEXTS) {
    return otherwise;
  }
  const texts = parts.reduce<Text[][]>(
    (made, options) => made.flatMap((before) => options.map((option) => [...before, option])),
    [[]],
  );
  return texts.map((made) => ({ kind: "text", ...joinTexts(made) }));
}

function templateOf(reader: Reader, node: TemplateLiteral, scope: Scope): Values {
  const parts = node.quasis.flatMap((quasi, index) => {
    const cooked = quasi.value.cooked ?? quasi.value.raw;
    const marks = marksOf(scope.unit, quasi.start, quasi.value.raw, cooked);
    const own = [{ text: cooked, marks }];
    const hole = node.expressions[index];
    if (hole === undefined) {
      return [own];
    }
    return [own, reader.evaluate(hole, scope).map((value) => partOf(value, scope, hole))];
  });
  const made = combine(parts, unknownAt(scope, node));
  for (const value of made) {
    if (value.kind === "text") {
      stylesIn(reader, scope, value);
    }
  }
  return made;
}

function binaryOf(reader: Reader, node: BinaryExpression, scope: Scope): Values {
  const { left, operator, right } = node;
  if (left.type === "PrivateIdentifier") {
    return reader.evaluate(right, scope);
  }
  if (["===", "!==", "==", "!="].includes(operator)) {
    compared(reader, scope, left, right);
  }
  const sides = [reader.evaluate(left, scope), reader.evaluate(right, scope)];
  if (operator !== "+" || sides.flat().every(({ kind }) => kind === "number")) {
    return NUMBER;
  }
  if (!sides.flat().some(({ kind }) => kind === "text")) {
    return unknownAt(scope, node);
  }
  return combine(
    [left, right].map((side, index) =>
      (sides[index] ?? []).map((value) => partOf(value, scope, side)),
    ),
    unknownAt(scope, node),
  );
}

export { binaryOf, literalOf, templateOf };
