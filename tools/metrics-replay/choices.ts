// The numbers to pick, their candidates and scores, in the order of "How the numbers are picked" in
// docs/planning/v0.08-metrics-data.md, and the bench that scores one against another.

import { compare, type Difference, type Evidence, type Half, judge, pick } from "./decide.ts";
import { HALF_LINE } from "./findings.ts";
import type { Kind, Milestone } from "./model.ts";
import { type Numbers, TODAYS_NUMBERS, WHOLE } from "./numbers.ts";
import type { Row } from "./row.ts";
import { DECIDED_RULES, type Rules, runMilestone } from "./rules.ts";
import { type ScoreName, scorePair } from "./score.ts";

const KINDS: readonly Kind[] = ["release", "turn"];
const HALVES: readonly Half[] = ["pick", "check"];
const KIND_NAMES: Readonly<Record<Kind, string>> = { release: "Releases", turn: "Turns" };
const HALF_NAMES: Readonly<Record<Half, string>> = { pick: "Pick half", check: "Check half" };

interface Choice {
  readonly key: keyof Numbers;
  readonly label: string;
  readonly score: ScoreName;
  readonly candidates: readonly number[];
}

/** In the order they are picked. */
const CHOICES: readonly Choice[] = [
  {
    key: "lookBack",
    label: "Look-back, active minutes",
    score: "brier",
    candidates: [60, 120, 240, WHOLE],
  },
  {
    key: "onTime",
    label: "On time from this chance",
    score: "card_cost",
    candidates: [0.6, 0.7, 0.8, 0.9],
  },
  {
    key: "late",
    label: "Running late to this chance",
    score: "card_cost",
    candidates: [0.1, 0.2, 0.3, 0.4],
  },
  {
    key: "stall",
    label: "Stall, active minutes",
    score: "card_cost",
    candidates: [30, 45, 60, 90, 120],
  },
  {
    key: "history",
    label: "Too early: history, active minutes",
    score: "card_cost",
    candidates: [15, 30, 45, 60],
  },
  {
    key: "block",
    label: "Too early: share of the cap used",
    score: "card_cost",
    candidates: [0.05, 0.1, 0.15, 0.2, 0.25],
  },
  {
    key: "samples",
    label: "Too early: samples in the look-back",
    score: "card_cost",
    candidates: [2, 4, 6],
  },
  { key: "plain", label: "Arrow, plain step", score: "arrow_plain", candidates: [0.05, 0.1, 0.15] },
  {
    key: "sharp",
    label: "Arrow, sharp step",
    score: "arrow_sharp",
    candidates: [0.2, 0.3, 0.4, 0.5],
  },
];

/** Runs each milestone once per set of numbers. */
class Bench {
  readonly milestones: readonly Milestone[];
  readonly #rules: Rules;
  readonly #runs = new Map<string, readonly Row[]>();

  constructor(milestones: readonly Milestone[], rules: Rules = DECIDED_RULES) {
    this.milestones = milestones;
    this.#rules = rules;
  }

  #rows(i: number, numbers: Numbers): readonly Row[] {
    const key = `${i} ${JSON.stringify(numbers)}`;
    const known = this.#runs.get(key);
    if (known !== undefined) {
      return known;
    }
    const rows = runMilestone(this.milestones[i] as Milestone, this.#rules, numbers);
    this.#runs.set(key, rows);
    return rows;
  }

  /** How the candidate's numbers score against the base's, by half and kind. */
  evidence(base: Numbers, candidate: Numbers, score: ScoreName): Evidence {
    const found = this.milestones.flatMap((milestone, i) => {
      const pair = { milestone, base: this.#rows(i, base), candidate: this.#rows(i, candidate) };
      const scored = scorePair(pair, score, base.plain);
      if (scored === null) {
        return [];
      }
      return [{ kind: milestone.kind, inPick: (milestone.end as number) < HALF_LINE, scored }];
    });
    function of(half: Half, kind: Kind): Difference | null {
      const some = found.filter((f) => f.kind === kind && f.inPick === (half === "pick"));
      return compare(some.map((f) => f.scored));
    }
    return {
      pick: { release: of("pick", "release"), turn: of("pick", "turn") },
      check: { release: of("check", "release"), turn: of("check", "turn") },
    };
  }
}

/** Another way to read the rule, or the data, where the text leaves room. */
interface OtherReading {
  readonly label: string;
  readonly bench: Bench;
  readonly eitherWill?: boolean;
  /** Numbers after the cutoffs are picked with only the look-back and the cutoffs in force. */
  readonly apart?: boolean;
}

function picksUnder({ bench, eitherWill, apart }: OtherReading): Numbers {
  let picked = TODAYS_NUMBERS;
  let inForce = TODAYS_NUMBERS;
  for (const { key, score, candidates } of CHOICES) {
    const others = inForce;
    const chosen = pick(TODAYS_NUMBERS[key], candidates, (candidate, over) => {
      const base = { ...others, [key]: over };
      return judge(bench.evidence(base, { ...base, [key]: candidate }, score), eitherWill).beats;
    });
    picked = { ...picked, [key]: chosen };
    if (!apart || key === "lookBack" || key === "onTime" || key === "late") {
      inForce = picked;
    }
  }
  return picked;
}

export {
  Bench,
  CHOICES,
  type Choice,
  HALF_NAMES,
  HALVES,
  KIND_NAMES,
  KINDS,
  type OtherReading,
  picksUnder,
};
