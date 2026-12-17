// Reads a CSS selector as steps from the outermost element to the one it finds, each a set of features:
// a tag ("section"), an id ("#snd"), a class (".pc"), an attribute ("[points]", "[name=viewport]"), a
// pseudo-element ("::before") or "*". It refuses what it does not know, so that nothing is left out.

/** A hole in a text whose value is a number (text.ts). It MAY stand only where no name is. */
const HOLE = /HOLE_(?:NUMBER|UNREAD|DATA)__/u;

interface Step {
  /** True when the element MUST be a child of the step before it (">"), not only somewhere inside. */
  readonly direct: boolean;
  readonly features: readonly string[];
  /** Features the selector rules out with :not(). */
  readonly absent: readonly string[];
}

/** A selector's path; `scoped` when it starts at :scope, the element it is asked of. */
interface Path {
  readonly scoped: boolean;
  readonly steps: readonly Step[];
}

const TOKEN =
  /(?<space>\s*>\s*|\s+)|(?<comma>,)|(?<name>[#.][A-Za-z_][\w-]*|[a-z][a-z\d]*(?![\w-])|\*|::[a-z-]+)|\[(?<attribute>[a-z][a-z\d-]*)(?:=(?:"(?<quoted>[^"]*)"|'(?<single>[^']*)'|(?<bare>[\w-]+)))?\]|:(?<pseudo>[a-z-]+)(?:\((?<argument>[^()]*)\))?/uy;
/** Pseudo-classes that pick by place among siblings: they ask for no name. */
const BY_PLACE = new Set(["first-child", "last-child", "nth-child"]);

interface Draft {
  readonly paths: Path[];
  scoped: boolean;
  steps: Step[];
  direct: boolean;
  features: string[];
  absent: string[];
}

function attributeOf(groups: Record<string, string | undefined>): string {
  const value = groups.quoted ?? groups.single ?? groups.bare;
  if (value === undefined) {
    return `[${groups.attribute}]`;
  }
  return `[${groups.attribute}=${value}]`;
}

/** Ends the element being read, if there is one. */
function endStep(draft: Draft): void {
  if (draft.features.length > 0 || draft.absent.length > 0) {
    const { direct, features, absent } = draft;
    draft.steps.push({ direct, features, absent });
    draft.features = [];
    draft.absent = [];
  }
  draft.direct = false;
}

function endPath(draft: Draft, selector: string): void {
  endStep(draft);
  if (draft.steps.length === 0) {
    throw new Error(`"${selector}" names no element`);
  }
  draft.paths.push({ scoped: draft.scoped, steps: draft.steps });
  draft.steps = [];
  draft.scoped = false;
}

function readPseudo(draft: Draft, pseudo: string, argument: string | undefined): void {
  if (pseudo === "scope" && draft.steps.length === 0 && draft.features.length === 0) {
    draft.scoped = true;
  } else if (pseudo === "not" && argument !== undefined) {
    const inner = parseSelector(argument);
    for (const { steps } of inner) {
      if (steps.length !== 1) {
        throw new Error(`":not(${argument})" holds more than one element`);
      }
      draft.absent.push(...(steps[0]?.features ?? []));
    }
  } else if (!BY_PLACE.has(pseudo)) {
    throw new Error(`":${pseudo}" is not a selector this check knows`);
  }
}

function readToken(draft: Draft, groups: Record<string, string | undefined>, all: string): void {
  if (groups.space !== undefined) {
    if (draft.direct && draft.features.length === 0) {
      throw new Error(`"${all}" has two ">" with nothing between them`);
    }
    endStep(draft);
    draft.direct = groups.space.includes(">");
  } else if (groups.comma !== undefined) {
    endPath(draft, all);
  } else if (groups.name !== undefined) {
    draft.features.push(groups.name);
  } else if (groups.attribute === undefined) {
    readPseudo(draft, groups.pseudo ?? "", groups.argument);
  } else {
    draft.features.push(attributeOf(groups));
  }
}

/** Every path of a selector, one for each part of its comma list. Throws on what it cannot read. */
function parseSelector(selector: string): Path[] {
  const text = selector.trim().replaceAll(/\s*,\s*/gu, ",");
  const draft: Draft = {
    paths: [],
    scoped: false,
    steps: [],
    direct: false,
    features: [],
    absent: [],
  };
  let at = 0;
  while (at < text.length) {
    TOKEN.lastIndex = at;
    const found = TOKEN.exec(text);
    if (found?.groups === undefined) {
      throw new Error(`"${selector}" is not a selector this check can read`);
    }
    if (found.groups.pseudo !== "nth-child" && HOLE.test(found[0])) {
      throw new Error(`"${selector}" holds a name that is worked out as the case runs`);
    }
    readToken(draft, found.groups, selector);
    at += found[0].length;
  }
  endPath(draft, selector);
  return draft.paths;
}

/** One step as a selector, such as `section.page`. */
function stepText(step: Pick<Step, "features">): string {
  const tags = step.features.filter((feature) => /^[a-z*]/u.test(feature));
  const rest = step.features.filter((feature) => !tags.includes(feature));
  return [...tags, ...rest].join("");
}

/** A path as a selector, such as `#pages > section.page h2`. */
function pathText(steps: readonly Step[]): string {
  return steps
    .map((step, index) => {
      if (index === 0) {
        return stepText(step);
      }
      if (step.direct) {
        return ` > ${stepText(step)}`;
      }
      return ` ${stepText(step)}`;
    })
    .join("");
}

export type { Path, Step };
export { parseSelector, pathText, stepText };
