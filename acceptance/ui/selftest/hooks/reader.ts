// Reads the suite without running it, until nothing new is learned: which texts reach a call that looks
// for something on the page, and on which element. expressions.ts knows the language, calls.ts the calls.
import type { AnyNode, Program } from "acorn";
import { Scope } from "./scope.ts";
import type { Step } from "./selector.ts";
import { type Module, type Place, pageUnit, type Text, type Unit } from "./text.ts";
import {
  Cell,
  type FunctionNode,
  type FunctionValue,
  type Progress,
  type RecordValue,
  type Value,
  type Values,
} from "./values.ts";

/** One use of a page hook: an element by its path, or a name of its own (a property, an event, a call). */
type Use = { readonly place: Place } & (
  | { readonly steps: readonly Step[] }
  | { readonly name: string }
);

/** A function called with these values, or a whole program. */
interface Body {
  readonly node: FunctionNode | Program;
  readonly scope: Scope;
  readonly args: readonly Values[];
  /** True the first time in a pass: what a body says does not change within one. */
  readonly first: boolean;
}

/** What is read for: the values a case gives, then those nothing gives, then the uses to note. */
type Stage = "given" | "noted" | "settled";

/** What each piece of the language means (expressions.ts). */
interface Language {
  readonly evaluate: (reader: Reader, node: AnyNode, scope: Scope) => Values;
  readonly body: (reader: Reader, body: Body) => void;
}

interface Refusal {
  readonly place: Place;
  readonly why: string;
}

/** A pass over the suite adds to what is known; this many without an end means the check itself is wrong. */
const MOST_PASSES = 100;
/** Where a function that nothing calls is called from. */
const NOWHERE = "nowhere";

class Reader {
  readonly uses = new Map<string, Use>();
  readonly refusals = new Map<string, Refusal>();
  /** Every call and property the reading reached, by unit and offset (coverage.ts). */
  readonly reached = new Set<string>();
  /** Reads of an element's own name that the expression around them compares with a text. */
  readonly followed = new WeakSet<object>();
  readonly scripts = new Map<string, Unit>();
  readonly window: RecordValue;
  readonly #language: Language;
  readonly #progress: Progress = { changed: true, scopes: 0 };
  readonly #pageScope: Scope;
  readonly #modules: readonly { module: Module; scope: Scope }[];
  readonly #exports = new Map<string, Map<string, Cell>>();
  readonly #cells = new Map<string, Cell>();
  /** The functions met in this pass, and those of them something called. */
  #functions = new Map<string, FunctionValue>();
  #called = new Set<string>();
  /** The functions read in this pass, called or not. */
  #read = new Set<string>();
  #bodies = new Set<string>();
  #stage: Stage = "given";

  constructor(modules: readonly Module[], language: Language) {
    const [first] = modules;
    if (first === undefined) {
      throw new Error("There is no module to read.");
    }
    this.#language = language;
    this.window = { kind: "record", id: "window", fields: new Map() };
    this.#pageScope = new Scope("page", first.unit, this.#progress);
    this.#modules = modules.map((module) => ({
      module,
      scope: new Scope(module.path, module.unit, this.#progress),
    }));
  }

  /** True once the first reading is over, when a name with no value at all is one the check cannot read. */
  get settled(): boolean {
    return this.#stage !== "given";
  }

  /** What a node gives in this scope. */
  evaluate(node: AnyNode, scope: Scope): Values {
    return this.#language.evaluate(this, node, scope);
  }

  cell(id: string): Cell {
    const found = this.#cells.get(id) ?? new Cell(this.#progress);
    this.#cells.set(id, found);
    return found;
  }

  exported(path: string, name: string): Cell {
    const names = this.exportsOf(path);
    const found = names.get(name) ?? new Cell(this.#progress);
    names.set(name, found);
    return found;
  }

  exportsOf(path: string): Map<string, Cell> {
    const names = this.#exports.get(path) ?? new Map<string, Cell>();
    this.#exports.set(path, names);
    return names;
  }

  hasModule(path: string): boolean {
    return this.#modules.some(({ module }) => module.path === path);
  }

  /** The values, or "unknown" for a name that nothing ever gave one. */
  orUnknown(values: Values, at: Place): Values {
    if (values.length === 0 && this.settled) {
      return [{ kind: "unknown", at }];
    }
    return values;
  }

  note(use: Use): void {
    if (this.#stage === "noted") {
      this.uses.set(JSON.stringify(use), use);
    }
  }

  refuse(place: Place, why: string): void {
    if (this.#stage === "noted") {
      this.refusals.set(`${place.file}:${place.line}:${why}`, { place, why });
    }
  }

  reach(unit: Unit, offset: number): void {
    this.reached.add(`${unit.id}:${offset}`);
  }

  /** Notes a function, so that one nothing calls is still read. */
  meet(fn: FunctionValue): Value {
    this.#functions.set(`${fn.scope.unit.id}:${fn.node.start}`, fn);
    return fn;
  }

  /** What a function gives back when this place calls it with these values. */
  call(fn: FunctionValue, args: readonly Values[], site: string): Values {
    const { node, scope } = fn;
    const key = `${scope.unit.id}:${node.start}`;
    this.#read.add(key);
    if (site !== NOWHERE) {
      this.#called.add(key);
    }
    const own = scope.own(`${site}>${node.start}`);
    this.#language.body(this, { node, scope: own, args, first: this.#isFirst(own) });
    return own.returns.values;
  }

  #isFirst(scope: Scope): boolean {
    const first = !this.#bodies.has(scope.id);
    this.#bodies.add(scope.id);
    return first;
  }

  /** Reads a text the page runs. */
  script(text: Text): void {
    const place = text.marks[0]?.place;
    if (place === undefined) {
      throw new Error("A page script has no place.");
    }
    try {
      const unit = this.scripts.get(text.text) ?? pageUnit(text, `page ${this.scripts.size + 1}`);
      this.scripts.set(text.text, unit);
      this.#readProgram(unit, this.#pageScope.own(unit.id, unit));
    } catch (error) {
      if (!(error instanceof SyntaxError)) {
        throw error;
      }
      this.refuse(place, `this page script cannot be read: ${error.message}`);
    }
  }

  #readProgram(unit: Unit, scope: Scope): void {
    this.#language.body(this, {
      node: unit.program,
      scope,
      args: [],
      first: this.#isFirst(scope),
    });
  }

  #pass(): void {
    const calledBefore = this.#called;
    this.#read = new Set();
    this.#progress.changed = false;
    this.#functions = new Map();
    this.#called = new Set();
    this.#bodies = new Set();
    for (const { module, scope } of this.#modules) {
      this.#readProgram(module.unit, scope);
    }
    let next = this.#uncalled(calledBefore);
    while (next !== undefined) {
      this.call(next, [], NOWHERE);
      next = this.#uncalled(calledBefore);
    }
  }

  /**
   * A function that nothing has called yet in this pass, such as a case's `run`. One that something called
   * in the pass before comes last, because its caller MAY only not have been read yet.
   */
  #uncalled(calledBefore: ReadonlySet<string>): FunctionValue | undefined {
    const left = [...this.#functions].filter(([key]) => !this.#read.has(key));
    const [, next] = left.find(([key]) => !calledBefore.has(key)) ?? left[0] ?? [];
    return next;
  }

  #untilStill(): void {
    for (let pass = 0; pass < MOST_PASSES; pass += 1) {
      this.#pass();
      if (!this.#progress.changed) {
        return;
      }
    }
    throw new Error(`The suite could not be read in ${MOST_PASSES} passes.`);
  }

  /** Reads the whole suite: first what has a value, then what has none, then once more to note it all. */
  read(): void {
    this.#untilStill();
    this.#stage = "settled";
    this.#untilStill();
    this.#stage = "noted";
    this.#pass();
  }
}

export type { Body, Language, Refusal, Use };
export { Reader };
