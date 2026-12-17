// An element's own name, read by the suite and held against a text: `this.id === "health"`,
// `["SCRIPT", "STYLE"].includes(e.tagName)`, `assert.equal(await flag.getAttribute("class"), "flag me")`.
import type { AnyNode } from "acorn";
import { elementsIn, NAMES, receiverOf, useElement, withFeatures } from "./elements.ts";
import { evaluate, itemsOf } from "./expressions.ts";
import type { Reader } from "./reader.ts";
import type { Scope, Values } from "./values.ts";

type Kind = "class" | "id" | "tag";

interface NameRead {
  readonly kind: Kind;
  readonly node: AnyNode;
  readonly of: AnyNode;
}

/** The read itself, without what only passes it on. */
function bare(node: AnyNode): AnyNode {
  switch (node.type) {
    case "AwaitExpression":
      return bare(node.argument);
    case "ParenthesizedExpression":
    case "ChainExpression":
      return bare(node.expression);
    case "LogicalExpression":
      return bare(node.left);
    default:
      return node;
  }
}

/** The read of an element's own name that an expression is, if it is one. */
function nameRead(expression: AnyNode): NameRead | undefined {
  const node = bare(expression);
  if (node.type === "MemberExpression" && node.property.type === "Identifier") {
    const kind = NAMES.get(node.property.name);
    if (kind !== undefined && !node.computed && node.object.type !== "Super") {
      return { kind, node, of: node.object };
    }
  }
  if (node.type === "CallExpression" && node.callee.type === "MemberExpression") {
    const { object, property } = node.callee;
    const [asked] = node.arguments;
    if (
      property.type === "Identifier" &&
      property.name === "getAttribute" &&
      asked?.type === "Literal" &&
      (asked.value === "class" || asked.value === "id") &&
      object.type !== "Super"
    ) {
      return { kind: asked.value, node, of: object };
    }
  }
  return undefined;
}

function featuresOf(kind: Kind, name: string): string[] {
  if (kind === "tag") {
    return [name.toLowerCase()];
  }
  if (kind === "id") {
    return [`#${name}`];
  }
  return name.split(/\s+/u).flatMap((part) => {
    if (part === "") {
      return [];
    }
    return [`.${part}`];
  });
}

/** Notes each name a read is held against. Returns false when the expression reads no name. */
function heldAgainst(reader: Reader, scope: Scope, expression: AnyNode, texts: Values): boolean {
  const read = nameRead(expression);
  if (read === undefined) {
    return false;
  }
  const on = receiverOf(reader, read.of, scope);
  if (read.kind === "id" && !on.some(({ kind }) => kind === "element")) {
    return false;
  }
  reader.followed.add(read.node);
  for (const value of texts) {
    if (value.kind === "text") {
      const place = value.marks[0]?.place ?? scope.unit.placeOf(expression.start);
      const features = featuresOf(read.kind, value.text);
      if (features.length > 0) {
        elementsIn(on).forEach((element) =>
          useElement(reader, withFeatures(element, features), place),
        );
      }
    } else if (value.kind !== "number") {
      const place = scope.unit.placeOf(expression.start);
      reader.refuse(place, "the check cannot tell what this name is held against");
    }
  }
  return true;
}

/** A comparison of two sides, either of which MAY read a name. */
function compared(reader: Reader, scope: Scope, left: AnyNode, right: AnyNode): void {
  for (const [read, text] of [
    [left, right],
    [right, left],
  ] as const) {
    if (nameRead(read) !== undefined) {
      heldAgainst(reader, scope, read, evaluate(reader, text, scope));
    }
  }
}

/** `list.includes(name)`. */
function includedIn(reader: Reader, scope: Scope, list: Values, read: AnyNode): void {
  heldAgainst(reader, scope, read, itemsOf(list));
}

export { compared, includedIn };
