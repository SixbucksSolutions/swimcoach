// What each piece of the language gives, as a set of values (values.ts). Everything is read whatever the
// conditions around it say, because a hook in a branch is still a hook.
import type {
  AnyNode,
  ArrayExpression,
  AssignmentExpression,
  BinaryExpression,
  Identifier,
  Literal,
  ObjectExpression,
  Program,
  Property,
  TemplateLiteral,
} from "acorn";
import { callOf, newOf, overrideOf } from "./calls.ts";
import { memberOf, textInPage } from "./elements.ts";
import { compared } from "./names.ts";
import { assign, bind, hoist, statementOf } from "./statements.ts";
import { childrenOf, DATA_HOLE, joinTexts, marksOf, NUMBER_HOLE, type Text, UNREAD_HOLE } from "./text.ts";
import type { Reader } from "./reader.ts";
import { type FunctionNode, idOf, NUMBER, type Scope, type Value, type Values } from "./values.ts";

/** The most texts one template is worked out to; past it the check cannot tell. */
const MOST_TEXTS = 400;

function unknownAt(scope: Scope, node: AnyNode): Values {
  return [{ kind: "unknown", at: scope.unit.placeOf(node.start) }];
}

/** Reads a function's parameters, and its body once a pass; or a whole program. */
function evaluateBody(
  reader: Reader,
  node: FunctionNode | Program,
  scope: Scope,
  args: readonly Values[],
  once: () => boolean,
): void {
  if (node.type === "Program") {
    if (once()) {
      hoist(reader, node.body, scope);
      node.body.forEach((statement) => evaluate(reader, statement, scope));
    }
    return;
  }
  node.params.forEach((param, index) => {
    if (param.type === "RestElement") {
      const rest = reader.cell(`${scope.id}:rest`);
      rest.add(args.slice(index).flat());
      bind(reader, param.argument, scope, [listOf(reader, `${scope.id}:rest`, rest.values)]);
    } else {
      bind(reader, param, scope, args[index]);
    }
  });
  if (once()) {
    if (node.body.type === "BlockStatement") {
      evaluate(reader, node.body, scope);
    } else {
      scope.returns.add(evaluate(reader, node.body, scope));
    }
  }
}

function listOf(reader: Reader, id: string, values: Values): Value {
  const items = reader.cell(`${id}:items`);
  items.add(values);
  return { kind: "list", id, items, slots: undefined };
}

function literalOf(reader: Reader, node: Literal, scope: Scope): Values {
  if (typeof node.value !== "string") {
    if (node.regex !== undefined) {
      return unknownAt(scope, node);
    }
    return NUMBER;
  }
  const place = scope.unit.placeOf(node.start);
  textInPage(reader, scope, { text: node.value, marks: [{ from: 0, place }] });
  return [{ kind: "text", text: node.value, marks: [{ from: 0, place }] }];
}

/** A value as it stands inside a longer text. */
function partOf(value: Value, scope: Scope, node: AnyNode): Text {
  if (value.kind === "text") {
    return value;
  }
  let text = UNREAD_HOLE;
  if (value.kind === "number") {
    text = NUMBER_HOLE;
  }
  let place = scope.unit.placeOf(node.start);
  if (value.kind === "unknown") {
    place = value.at;
  }
  return { text, marks: [{ from: 0, place }] };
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
    const marks = marksOf(quasi.value.raw, cooked, scope.unit.placeOf(quasi.start));
    const own = [{ text: cooked, marks }];
    const hole = node.expressions[index];
    if (hole === undefined) {
      return [own];
    }
    return [own, evaluate(reader, hole, scope).map((value) => partOf(value, scope, hole))];
  });
  const made = combine(parts, unknownAt(scope, node));
  for (const value of made) {
    if (value.kind === "text") {
      textInPage(reader, scope, value);
    }
  }
  return made;
}

function identifierOf(reader: Reader, node: Identifier, scope: Scope): Values {
  const place = scope.unit.placeOf(node.start);
  const cell = scope.find(node.name);
  if (cell !== undefined) {
    return reader.orUnknown(cell.values, place);
  }
  switch (node.name) {
    case "undefined":
    case "NaN":
    case "Infinity":
    case NUMBER_HOLE:
      return NUMBER;
    case "document":
      return [{ kind: "element", steps: [], known: true }];
    case "window":
    case "globalThis":
    case "self":
      return [reader.window];
    case DATA_HOLE:
      return [{ kind: "unknown", at: place }];
    case UNREAD_HOLE:
      reader.refuse(place, "the check cannot tell what this puts into a page script");
      return [{ kind: "unknown", at: place }];
    default:
      return reader.window.fields.get(node.name)?.values ?? [{ kind: "unknown", at: place }];
  }
}

function keyText(property: Property): string | undefined {
  if (property.key.type === "Identifier" && !property.computed) {
    return property.key.name;
  }
  if (property.key.type === "Literal") {
    return String(property.key.value);
  }
  return undefined;
}

function recordOf(reader: Reader, node: ObjectExpression, scope: Scope): Values {
  const id = idOf(scope.id, node);
  const fields = new Map(
    [...node.properties].flatMap((property) => {
      const value = evaluateProperty(reader, property, scope);
      if (property.type === "SpreadElement") {
        return value.flatMap((from) => {
          if (from.kind !== "record") {
            return [];
          }
          return [...from.fields].map(([name, cell]) => [name, cell.values] as const);
        });
      }
      return [[keyText(property) ?? "", value] as const];
    }),
  );
  const cells = [...fields].map(([name, values]) => {
    const cell = reader.cell(`${id}:${name}`);
    cell.add(values);
    return [name, cell] as const;
  });
  return [{ kind: "record", id, fields: new Map(cells) }];
}

function evaluateProperty(
  reader: Reader,
  property: ObjectExpression["properties"][number],
  scope: Scope,
): Values {
  if (property.type === "SpreadElement") {
    return evaluate(reader, property.argument, scope);
  }
  if (property.computed) {
    evaluate(reader, property.key, scope);
  }
  return evaluate(reader, property.value, scope);
}

function arrayOf(reader: Reader, node: ArrayExpression, scope: Scope): Values {
  const id = idOf(scope.id, node);
  const items = reader.cell(`${id}:items`);
  const slots = node.elements.map((element, index) => {
    const slot = reader.cell(`${id}:${index}`);
    if (element?.type === "SpreadElement") {
      slot.add(itemsOf(evaluate(reader, element.argument, scope)));
    } else if (element !== null) {
      slot.add(evaluate(reader, element, scope));
    }
    items.add(slot.values);
    return slot;
  });
  if (node.elements.some((element) => element?.type === "SpreadElement")) {
    return [{ kind: "list", id, items, slots: undefined }];
  }
  return [{ kind: "list", id, items, slots }];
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

function binaryOf(reader: Reader, node: BinaryExpression, scope: Scope): Values {
  const { left, operator, right } = node;
  if (left.type === "PrivateIdentifier") {
    return evaluate(reader, right, scope);
  }
  if (["===", "!==", "==", "!="].includes(operator)) {
    compared(reader, scope, left, right);
  }
  const sides = [evaluate(reader, left, scope), evaluate(reader, right, scope)];
  if (operator !== "+" || !sides.flat().some(({ kind }) => kind === "text")) {
    return NUMBER;
  }
  return combine(
    [left, right].map((side, index) =>
      (sides[index] ?? []).map((value) => partOf(value, scope, side)),
    ),
    unknownAt(scope, node),
  );
}

function assignmentOf(reader: Reader, node: AssignmentExpression, scope: Scope): Values {
  const values = evaluate(reader, node.right, scope);
  overrideOf(reader, node.left, scope);
  assign(reader, node.left, scope, values);
  return values;
}

/** The plain expressions, which pass on what their parts give. */
function partsOf(node: AnyNode): AnyNode[] | undefined {
  switch (node.type) {
    case "AwaitExpression":
    case "SpreadElement":
      return [node.argument];
    case "ChainExpression":
    case "ParenthesizedExpression":
      return [node.expression];
    case "ConditionalExpression":
      return [node.consequent, node.alternate];
    case "LogicalExpression":
      return [node.left, node.right];
    case "SequenceExpression":
      return node.expressions.slice(-1);
    default:
      return undefined;
  }
}

/** Reads a node and gives its values; a statement gives none. */
function evaluate(reader: Reader, node: AnyNode, scope: Scope): Values {
  const parts = partsOf(node);
  if (parts !== undefined) {
    childrenOf(node)
      .filter((child) => !parts.includes(child))
      .forEach((child) => evaluate(reader, child, scope));
    return parts.flatMap((part) => evaluate(reader, part, scope));
  }
  switch (node.type) {
    case "Literal":
      return literalOf(reader, node, scope);
    case "TemplateLiteral":
      return templateOf(reader, node, scope);
    case "Identifier":
      return identifierOf(reader, node, scope);
    case "ThisExpression":
      return [{ kind: "element", steps: [], known: false }];
    case "MemberExpression":
      return memberOf(reader, node, scope);
    case "CallExpression":
      return callOf(reader, node, scope);
    case "NewExpression":
      return newOf(reader, node, scope);
    case "ArrowFunctionExpression":
    case "FunctionExpression":
      return [reader.meet({ kind: "function", node, scope })];
    case "ObjectExpression":
      return recordOf(reader, node, scope);
    case "ArrayExpression":
      return arrayOf(reader, node, scope);
    case "BinaryExpression":
      return binaryOf(reader, node, scope);
    case "AssignmentExpression":
      return assignmentOf(reader, node, scope);
    case "UnaryExpression":
    case "UpdateExpression":
      evaluate(reader, node.argument, scope);
      return NUMBER;
    default:
      return statementOf(reader, node, scope);
  }
}

export { evaluate, evaluateBody, itemsOf, listOf, unknownAt };
