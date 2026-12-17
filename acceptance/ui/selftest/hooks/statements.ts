// Statements: the names each block makes, and what a module takes from and gives to the others.
import { dirname, resolve } from "node:path";
import type {
  AnonymousClassDeclaration,
  AnonymousFunctionDeclaration,
  AnyNode,
  ClassDeclaration,
  ExportNamedDeclaration,
  FunctionDeclaration,
  ImportDeclaration,
} from "acorn";
import { bind, namesIn } from "./bindings.ts";
import type { Reader } from "./reader.ts";
import { type Scope, unknownAt } from "./scope.ts";
import { childrenOf } from "./text.ts";
import { itemsOf, type Values } from "./values.ts";

type NamedDeclaration =
  | AnonymousClassDeclaration
  | AnonymousFunctionDeclaration
  | ClassDeclaration
  | FunctionDeclaration;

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
    switch (node.type) {
      case "VariableDeclaration":
        for (const name of node.declarations.flatMap(({ id }) => namesIn(id))) {
          scope.declare(name);
        }
        break;
      case "FunctionDeclaration":
      case "ClassDeclaration":
        hoistNamed(reader, node, scope);
        break;
      case "ImportDeclaration":
        importNames(reader, node, scope);
        break;
      case "ExportNamedDeclaration":
        hoist(
          reader,
          [node.declaration].filter((made) => made !== null && made !== undefined),
          scope,
        );
        break;
      default:
    }
  }
}

function hoistNamed(reader: Reader, node: NamedDeclaration, scope: Scope): void {
  if (node.id === null) {
    return;
  }
  const cell = scope.declare(node.id.name);
  if (node.type === "ClassDeclaration") {
    cell.add(unknownAt(scope, node));
  } else {
    cell.add([reader.meet({ kind: "function", node, scope })]);
  }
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
    reader.evaluate(declaration, scope);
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
const BLOCKS = new Set([
  "BlockStatement",
  "CatchClause",
  "ForInStatement",
  "ForOfStatement",
  "ForStatement",
  "StaticBlock",
  "SwitchStatement",
]);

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
  for (const node of nodes) {
    reader.evaluate(node, scope);
  }
}

/** Reads a statement, or an expression that has no values of its own. */
function statementOf(reader: Reader, node: AnyNode, scope: Scope): Values {
  switch (node.type) {
    case "ReturnStatement":
      if (node.argument) {
        scope.home.returns.add(reader.evaluate(node.argument, scope));
      }
      break;
    case "VariableDeclarator":
      if (node.init) {
        bind(reader, node.id, scope, reader.evaluate(node.init, scope));
      }
      break;
    case "ForOfStatement":
    case "ForInStatement": {
      const inner = innerOf(reader, node, scope);
      const items = itemsOf(reader.evaluate(node.right, scope));
      if (node.left.type === "VariableDeclaration") {
        for (const { id } of node.left.declarations) {
          bind(reader, id, inner, items);
        }
      }
      reader.evaluate(node.body, inner);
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
        reader.evaluate(node.value, scope);
      }
      break;
    default:
      readAll(reader, childrenOf(node), innerOf(reader, node, scope));
      return unknownAt(scope, node);
  }
  return unknownAt(scope, node);
}

export { hoist, statementOf };
