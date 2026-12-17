// What a name gets: from a declaration, a parameter, a pattern or an assignment.
import type { AnyNode, MemberExpression, ObjectPattern, Pattern } from "acorn";
import { checkProperty, fieldOf, inScript, propertyOf } from "./elements.ts";
import { slotOf } from "./lists.ts";
import type { Reader } from "./reader.ts";
import { placeIn, type Scope, unknownAt } from "./scope.ts";
import { type Cell, hasElement, type Values } from "./values.ts";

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

function bindFields(reader: Reader, pattern: ObjectPattern, scope: Scope, values: Values): void {
  for (const property of pattern.properties) {
    if (property.type === "RestElement") {
      bind(reader, property.argument, scope, values);
    } else if (property.key.type === "Identifier" && !property.computed) {
      const { name } = property.key;
      const place = placeIn(scope, property.key);
      checkProperty(reader, name, inScript(scope, values), place);
      const picked = fieldOf(reader, values, name, place);
      if (property.value.type === "AssignmentPattern") {
        const fallback = reader.evaluate(property.value.right, scope);
        bind(reader, property.value.left, scope, [...picked, ...fallback]);
      } else {
        bind(reader, property.value, scope, picked);
      }
    } else {
      reader.evaluate(property.key, scope);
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
      const fallback = reader.evaluate(pattern.right, scope);
      bind(reader, pattern.left, scope, values ?? fallback);
      break;
    }
    case "ObjectPattern":
      bindFields(reader, pattern, scope, values ?? []);
      break;
    case "ArrayPattern":
      for (const [index, element] of pattern.elements.entries()) {
        if (element?.type === "RestElement") {
          bind(reader, element.argument, scope, values);
        } else if (element !== null) {
          bind(reader, element, scope, slotOf(values ?? [], index));
        }
      }
      break;
    default:
      reader.evaluate(pattern, scope);
  }
}

/** Puts values into a field of a record or an item of a list. One put into an element is asked of it. */
function assignMember(
  reader: Reader,
  target: MemberExpression,
  scope: Scope,
  values: Values,
): void {
  const holders = reader.evaluate(target.object, scope);
  const { names } = propertyOf(reader, target, scope);
  for (const { name, place } of names.filter(() => hasElement(holders))) {
    checkProperty(reader, name, holders, place);
  }
  for (const holder of holders) {
    if (holder.kind === "list") {
      holder.items.add(values);
    } else if (holder.kind === "record") {
      for (const { name } of names) {
        fieldCell(reader, holder.fields, `${holder.id}:${name}`, name).add(values);
      }
    }
  }
}

/** Puts values into what an assignment names. */
function assign(reader: Reader, target: AnyNode, scope: Scope, values: Values): void {
  if (target.type === "Identifier") {
    (scope.find(target.name) ?? scope.declare(target.name)).add(values);
  } else if (target.type === "MemberExpression") {
    assignMember(reader, target, scope, values);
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

export { assign, bind, namesIn };
