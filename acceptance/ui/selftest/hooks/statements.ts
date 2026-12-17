// Statements and the names they make: which cell each name of a block has, and what is put in it.
import { dirname, resolve } from "node:path";
import type {
  AnyNode,
  ExportNamedDeclaration,
  ImportDeclaration,
  ObjectPattern,
  Pattern,
} from "acorn";
import { fieldOf, pickedOut } from "./elements.ts";
import { evaluate, itemsOf, unknownAt } from "./expressions.ts";
import type { Reader } from "./reader.ts";
import { childrenOf } from "./text.ts";
import type { Cell, Scope, Values } from "./values.ts";

/** Every name a pattern makes. */
function namesIn(pattern: Pattern): string[] {
  switch (pattern.type) {
    case "Identifier":
      return [pattern.name];
    case "ObjectPattern":
      return pattern.properties.flatMap((property) => {
        if (property.type === "RestElement") {
          return namesIn(property.argument);
        }
        return namesIn(property.value);
      });
    case "ArrayPattern":
      return pattern.elements.flatMap((element) => {
        if (element === null) {
          return [];
        }
        return namesIn(element);
      });
    case "AssignmentPattern":
      return namesIn(pattern.left);
    case "RestElement":
      return namesIn(pattern.argument);
    default:
      return [];
  }
}

function importNames(reader: Reader, node: ImportDeclaration, scope: Scope): void {
  const path = resolve(dirname(scope.id), String(node.source.value));
  for (const specifier of node.specifiers) {
    const cell = scope.declare(specifier.local.name);
    if (!reader.hasModule(path)) {
      cell.add(unknownAt(scope, node));
    } else if (specifier.type === "ImportSpecifier" && specifier.imported.type === "Identifier") {
      cell.add(reader.exported(path, specifier.imported.name).values);
    } else {
      cell.add([{ kind: "record", id: path, fields: reader.exportsOf(path) }]);
    }
  }
}

/** Makes the names of a block before any of it is read, as the language does. */
function hoist(reader: Reader, statements: readonly AnyNode[], scope: Scope): void {
  for (const node of statements) {
    if (node.type === "VariableDeclaration") {
      node.declarations.flatMap(({ id }) => namesIn(id)).forEach((name) => scope.declare(name));
    } else if (node.type === "FunctionDeclaration" && node.id) {
      scope.declare(node.id.name).add([reader.meet({ kind: "function", node, scope })]);
    } else if (node.type === "ClassDeclaration" && node.id) {
      scope.declare(node.id.name).add(unknownAt(scope, node));
    } else if (node.type === "ImportDeclaration") {
      importNames(reader, node, scope);
    } else if (node.type === "ExportNamedDeclaration" && node.declaration) {
      hoist(reader, [node.declaration], scope);
    }
  }
}

function slotOf(values: Values, index: number): Values {
  return values.flatMap((value) => {
    if (value.kind === "list" && value.slots !== undefined) {
      return value.slots[index]?.values ?? [];
    }
    return itemsOf([value]);
  });
}

function bindFields(reader: Reader, pattern: ObjectPattern, scope: Scope, values: Values): void {
  for (const property of pattern.properties) {
    if (property.type === "RestElement") {
      bind(reader, property.argument, scope, values);
    } else if (property.key.type === "Identifier" && !property.computed) {
      const { name } = property.key;
      pickedOut(reader, scope, property.key);
      const picked = fieldOf(reader, values, name, scope.unit.placeOf(property.key.start));
      if (property.value.type === "AssignmentPattern") {
        const fallback = evaluate(reader, property.value.right, scope);
        bind(reader, property.value.left, scope, [...picked, ...fallback]);
      } else {
        bind(reader, property.value, scope, picked);
      }
    } else {
      evaluate(reader, property.key, scope);
      bind(reader, property.value, scope, unknownAt(scope, property.key));
    }
  }
}

/** Gives the names of a pattern what they get from these values; `undefined` when there is no value. */
function bind(reader: Reader, pattern: Pattern, scope: Scope, values: Values | undefined): void {
  switch (pattern.type) {
    case "Identifier":
      scope.declare(pattern.name).add(values ?? []);
      break;
    case "AssignmentPattern": {
      const fallback = evaluate(reader, pattern.right, scope);
      bind(reader, pattern.left, scope, values ?? fallback);
      break;
    }
    case "ObjectPattern":
      bindFields(reader, pattern, scope, values ?? []);
      break;
    case "ArrayPattern":
      pattern.elements.forEach((element, index) => {
        if (element?.type === "RestElement") {
          bind(reader, element.argument, scope, values);
        } else if (element !== null) {
          bind(reader, element, scope, slotOf(values ?? [], index));
        }
      });
      break;
    default:
      evaluate(reader, pattern, scope);
  }
}

/** Puts values into what an assignment names. */
function assign(reader: Reader, target: AnyNode, scope: Scope, values: Values): void {
  if (target.type === "Identifier") {
    (scope.find(target.name) ?? scope.declare(target.name)).add(values);
  } else if (target.type === "MemberExpression") {
    const { property, computed } = target;
    for (const record of evaluate(reader, target.object, scope)) {
      if (record.kind === "record" && property.type === "Identifier" && !computed) {
        fieldCell(reader, record.fields, `${record.id}:${property.name}`, property.name).add(values);
      } else if (record.kind === "list") {
        record.items.add(values);
      }
    }
    if (computed) {
      evaluate(reader, property, scope);
    }
  } else if (target.type === "ArrayPattern" || target.type === "ObjectPattern") {
    for (const name of namesIn(target)) {
      scope.find(name)?.add(unknownAt(scope, target));
    }
  }
}

function fieldCell(reader: Reader, fields: Map<string, Cell>, id: string, name: string): Cell {
  const cell = fields.get(name) ?? reader.cell(id);
  fields.set(name, cell);
  return cell;
}

function exportOf(reader: Reader, node: ExportNamedDeclaration, scope: Scope): void {
  const { declaration } = node;
  const names = node.specifiers.map(({ local, exported }) => [local, exported] as const);
  for (const [local, exported] of names) {
    if (local.type === "Identifier" && exported.type === "Identifier") {
      reader.exported(scope.id, exported.name).add(scope.find(local.name)?.values ?? []);
    }
  }
  if (declaration) {
    evaluate(reader, declaration, scope);
    let made: string[] = [];
    if (declaration.type === "VariableDeclaration") {
      made = declaration.declarations.flatMap(({ id }) => namesIn(id));
    } else if (declaration.id) {
      made = [declaration.id.name];
    }
    for (const name of made) {
      reader.exported(scope.id, name).add(scope.find(name)?.values ?? []);
    }
  }
}

/** The nodes that hold names of their own. */
const BLOCKS = new Set(
  "BlockStatement StaticBlock ForStatement ForInStatement ForOfStatement SwitchStatement CatchClause".split(
    " ",
  ),
);

/** The scope a node's own names go in: a new one for a loop, a block or a catch. */
function innerOf(reader: Reader, node: AnyNode, scope: Scope): Scope {
  if (!BLOCKS.has(node.type)) {
    return scope;
  }
  const inner = scope.inner(`${node.type}${node.start}`);
  if (node.type === "BlockStatement" || node.type === "StaticBlock") {
    hoist(reader, node.body, inner);
  } else if (node.type === "ForStatement" && node.init) {
    hoist(reader, [node.init], inner);
  } else if (node.type === "SwitchStatement") {
    hoist(
      reader,
      node.cases.flatMap(({ consequent }) => consequent),
      inner,
    );
  } else if (node.type === "CatchClause" && node.param) {
    bind(reader, node.param, inner, unknownAt(scope, node.param));
  }
  return inner;
}

function readAll(reader: Reader, nodes: readonly AnyNode[], scope: Scope): void {
  nodes.forEach((node) => evaluate(reader, node, scope));
}

/** Reads a statement, or an expression that has no values of its own. */
function statementOf(reader: Reader, node: AnyNode, scope: Scope): Values {
  switch (node.type) {
    case "ReturnStatement":
      if (node.argument) {
        scope.home.returns.add(evaluate(reader, node.argument, scope));
      }
      break;
    case "VariableDeclarator":
      if (node.init) {
        bind(reader, node.id, scope, evaluate(reader, node.init, scope));
      }
      break;
    case "ForOfStatement":
    case "ForInStatement": {
      const inner = innerOf(reader, node, scope);
      const items = itemsOf(evaluate(reader, node.right, scope));
      if (node.left.type === "VariableDeclaration") {
        node.left.declarations.forEach(({ id }) => bind(reader, id, inner, items));
      }
      evaluate(reader, node.body, inner);
      break;
    }
    case "ImportDeclaration":
      break;
    case "ExportNamedDeclaration":
      exportOf(reader, node, scope);
      break;
    case "FunctionDeclaration":
      if (node.id === null) {
        reader.meet({ kind: "function", node, scope }); // The others were met with their block.
      }
      break;
    case "ClassDeclaration":
    case "ClassExpression":
      readAll(reader, childrenOf(node.body), scope);
      break;
    case "MethodDefinition":
    case "PropertyDefinition":
      if (node.value) {
        evaluate(reader, node.value, scope);
      }
      break;
    default:
      readAll(reader, childrenOf(node), innerOf(reader, node, scope));
      return unknownAt(scope, node);
  }
  return unknownAt(scope, node);
}

export { assign, bind, hoist, statementOf };
