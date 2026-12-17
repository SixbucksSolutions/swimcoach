// The names a piece of the suite can see: a module's, a function's for one of its callers, a block's.
import type { Place, Unit } from "./text.ts";
import { Cell, type Progress, type Values } from "./values.ts";

interface Around {
  readonly outer?: Scope;
  readonly home?: Scope | undefined;
}

/** The names of one block or function. A function has one for each place that calls it. */
class Scope {
  readonly id: string;
  readonly unit: Unit;
  readonly #outer: Scope | undefined;
  readonly #progress: Progress;
  readonly #names = new Map<string, Cell>();
  readonly #inner = new Map<string, Scope>();
  readonly returns: Cell;
  /** The scope of the function, the script or the module this block is in. */
  readonly home: Scope;

  constructor(id: string, unit: Unit, progress: Progress, around: Around = {}) {
    this.id = id;
    this.unit = unit;
    this.#progress = progress;
    this.#outer = around.outer;
    this.returns = new Cell(progress);
    this.home = around.home ?? this;
  }

  /** The scope of a block in this one. */
  inner(key: string): Scope {
    return this.#within(key, this.unit, this.home);
  }

  /** The scope of a function this one holds, or of a page script. */
  own(key: string, unit = this.unit): Scope {
    return this.#within(key, unit);
  }

  #within(key: string, unit: Unit, home?: Scope): Scope {
    const found = this.#inner.get(key);
    if (found !== undefined) {
      return found;
    }
    this.#progress.scopes += 1;
    const made = new Scope(`#${this.#progress.scopes}`, unit, this.#progress, {
      outer: this,
      home,
    });
    this.#inner.set(key, made);
    return made;
  }

  declare(name: string): Cell {
    const cell = this.#names.get(name) ?? new Cell(this.#progress);
    this.#names.set(name, cell);
    return cell;
  }

  find(name: string): Cell | undefined {
    return this.#names.get(name) ?? this.#outer?.find(name);
  }
}

/** The unknown, as what a node of this scope gives. */
function unknownAt(scope: Scope, node: { readonly start: number }): Values {
  return [{ kind: "unknown", at: placeIn(scope, node) }];
}

function placeIn(scope: Scope, node: { readonly start: number }): Place {
  return scope.unit.placeOf(node.start);
}

export { placeIn, Scope, unknownAt };
