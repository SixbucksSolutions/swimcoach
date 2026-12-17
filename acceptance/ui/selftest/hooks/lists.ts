// Lists as the check knows them: what they hold, and each item on its own where the case writes it out.
import type { Reader } from "./reader.ts";
import { NUMBER, type Value, type Values } from "./values.ts";

/** A list of which only the items are known, not their order. */
function listOf(reader: Reader, id: string, values: Values): Value {
  const items = reader.cell(`${id}:items`);
  items.add(values);
  return { kind: "list", id, items, slots: undefined };
}

/** A list of [index, item] pairs. */
function pairsOf(reader: Reader, id: string, items: Values): Value {
  const index = reader.cell(`${id}:index`);
  const item = reader.cell(`${id}:item`);
  const both = reader.cell(`${id}:both`);
  index.add(NUMBER);
  item.add(items);
  both.add([...index.values, ...item.values]);
  const pair: Value = { kind: "list", id: `${id}:pair`, items: both, slots: [index, item] };
  return listOf(reader, id, [pair]);
}

/** What stands at one place of these lists; every item where the order is not known. */
function slotOf(values: Values, index: number): Values {
  return values.flatMap((value) => {
    if (value.kind === "list") {
      if (value.slots === undefined) {
        return value.items.values;
      }
      return value.slots[index]?.values ?? [];
    }
    if (value.kind === "element" || value.kind === "unknown") {
      return [value];
    }
    return [];
  });
}

export { listOf, pairsOf, slotOf };
