// What each piece of the language gives, as a set of values (values.ts). Everything is read whatever the
// conditions around it say, because a hook in a branch is still a hook.
import type {
  AnyNode,
  ArrayExpression,
  AssignmentExpression,
  Identifier,
  ObjectExpression,
  Property,
} from "acorn";
import { assign, bind } from "./bindings.ts";
import { callOf, newOf, overrideOf } from "./calls.ts";
import { isKnownGlobal, memberOf, PAGE, SOME_ELEMENT } from "./elements.ts";
import { listOf } from "./lists.ts";
import type { Body, Language, Reader } from "./reader.ts";
import { placeIn, type Scope } from "./scope.ts";
import { hoist, statementOf } from "./statements.ts";
import { childrenOf, DATA_HOLE, NUMBER_HOLE, UNREAD_HOLE } from "./text.ts";
import { idOf, itemsOf, NUMBER, type Values } from "./values.ts";
import { binaryOf, literalOf, templateOf } from "./writing.ts";

/** Gives a function's parameters what this call hands it. */
function bindParameters(reader: Reader, { node, scope, args }: Body): void {
  if (node.type === "Program") {
    return;
  }
  for (const [index, param] of node.params.entries()) {
    if (param.type === "RestElement") {
      const rest = listOf(reader, `${scope.id}:rest`, args.slice(index).flat());
      bind(reader, param.argument, scope, [rest]);
    } else {
      bind(reader, param, scope, args[index]);
    }
  }
}

/** Reads a function's parameters, and its body once a pass; or a whole program. */
function readBody(reader: Reader, body: Body): void {
  const { node, scope, first } = body;
  bindParameters(reader, body);
  if (!first) {
    return;
  }
  if (node.type === "Program") {
    hoist(reader, node.body, scope);
    for (const statement of node.body) {
      reader.evaluate(statement, scope);
    }
  } else if (node.body.type === "BlockStatement") {
    reader.evaluate(node.body, scope);
  } else {
    scope.returns.add(reader.evaluate(node.body, scope));
  }
}

function identifierOf(reader: Reader, node: Identifier, scope: Scope): Values {
  const at = placeIn(scope, node);
  const cell = scope.find(node.name);
  if (cell !== undefined) {
    if (cell.values.length === 0 && node.name === "page" && !scope.unit.page) {
      return [PAGE]; // Playwright's, by the name every case gives it.
    }
    return reader.orUnknown(cell.values, at);
  }
  switch (node.name) {
    case "undefined":
    case "NaN":
    case "Infinity":
    case NUMBER_HOLE:
      return NUMBER;
    case "document":
      return [PAGE];
    case "window":
    case "globalThis":
    case "self":
      return [reader.window];
    case DATA_HOLE:
      return [{ kind: "unknown", at }];
    case UNREAD_HOLE:
      reader.refuse(at, "the check cannot tell what this puts into a page script");
      return [{ kind: "unknown", at }];
    default:
      return globalOf(reader, node, scope);
  }
}

/** A name of the browser's. An element's id is one too, and MUST NOT be used so: no list would show it. */
function globalOf(reader: Reader, node: Identifier, scope: Scope): Values {
  const at = placeIn(scope, node);
  if (scope.unit.page && !isKnownGlobal(reader, node.name)) {
    reader.refuse(at, `the check does not know \`${node.name}\``);
  }
  return reader.window.fields.get(node.name)?.values ?? [{ kind: "unknown", at }];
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

/** The fields one part of an object gives it. */
function fieldsFrom(
  reader: Reader,
  property: ObjectExpression["properties"][number],
  scope: Scope,
): (readonly [string, Values])[] {
  if (property.type === "SpreadElement") {
    return reader.evaluate(property.argument, scope).flatMap((from) => {
      if (from.kind === "record") {
        return [...from.fields].map(([name, cell]) => [name, cell.values] as const);
      }
      return [];
    });
  }
  if (property.computed) {
    reader.evaluate(property.key, scope);
  }
  return [[keyText(property) ?? "", reader.evaluate(property.value, scope)]];
}

function recordOf(reader: Reader, node: ObjectExpression, scope: Scope): Values {
  const id = idOf(scope.id, node);
  const fields = node.properties
    .flatMap((property) => fieldsFrom(reader, property, scope))
    .map(([name, values]) => {
      const cell = reader.cell(`${id}:${name}`);
      cell.add(values);
      return [name, cell] as const;
    });
  return [{ kind: "record", id, fields: new Map(fields) }];
}

function arrayOf(reader: Reader, node: ArrayExpression, scope: Scope): Values {
  const id = idOf(scope.id, node);
  const items = reader.cell(`${id}:items`);
  const slots = node.elements.map((element, index) => {
    const slot = reader.cell(`${id}:${index}`);
    if (element?.type === "SpreadElement") {
      slot.add(itemsOf(reader.evaluate(element.argument, scope)));
    } else if (element !== null) {
      slot.add(reader.evaluate(element, scope));
    }
    items.add(slot.values);
    return slot;
  });
  if (node.elements.some((element) => element?.type === "SpreadElement")) {
    return [{ kind: "list", id, items, slots: undefined }];
  }
  return [{ kind: "list", id, items, slots }];
}

function assignmentOf(reader: Reader, node: AssignmentExpression, scope: Scope): Values {
  const values = reader.evaluate(node.right, scope);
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
    for (const child of childrenOf(node).filter((each) => !parts.includes(each))) {
      reader.evaluate(child, scope);
    }
    return parts.flatMap((part) => reader.evaluate(part, scope));
  }
  switch (node.type) {
    case "Literal":
      return literalOf(reader, node, scope);
    case "TemplateLiteral":
      return templateOf(reader, node, scope);
    case "Identifier":
      return identifierOf(reader, node, scope);
    case "ThisExpression":
      return [SOME_ELEMENT];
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
      reader.evaluate(node.argument, scope);
      return NUMBER;
    default:
      return statementOf(reader, node, scope);
  }
}

const language: Language = { evaluate, body: readBody };

export { language };
