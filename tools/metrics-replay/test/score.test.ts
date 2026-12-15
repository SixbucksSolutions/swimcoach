import { describe, expect, it } from "vitest";
import type { Color, Mode, Reason, TrendBin } from "../../../src/contract.ts";
import type { Row } from "../rules.ts";
import { type ScoreName, scorePair } from "../score.ts";
import { lanes, milestone, minute } from "./made-up.ts";

interface Said {
  readonly active: number;
  readonly cap?: number;
  readonly chance?: number | null;
  readonly color?: Color;
  readonly reason?: Reason;
  readonly mode?: Mode;
  readonly bin?: TrendBin | null;
  readonly workPerHour?: number | null;
}

/** A row that says only what a score reads. */
function row(said: Said): Row {
  const verdict = {
    needs_me: null,
    stale: false,
    stalled: false,
    mode: said.mode ?? "ratio",
    color: said.color ?? "green",
    reason: said.reason ?? "on_time",
  };
  return {
    report: {
      at: minute(said.active * 60),
      active: said.active,
      cap: said.cap ?? 4,
      lanes: lanes(1, 1, 0, 1),
    },
    metrics: {
      work: null,
      clock: 0,
      rtr: null,
      too_early: false,
      trend: null,
      trend_bin: said.bin ?? null,
      projection_hours: null,
      chance_on_time: said.chance ?? null,
      call: null,
    },
    verdict,
    verdictAt: () => verdict,
    workPerHour: said.workPerHour ?? null,
  };
}

// It finished at 3.00 active hours: landed under a cap of 4, not under a cap of 2.5.
const FINISHED = milestone([], { finishActive: 3, finishClass: "by_end", endActive: 3 });
const UNKNOWN = milestone([], { finishActive: null, finishClass: "later", endActive: 3 });

function score(
  name: ScoreName,
  base: readonly Said[],
  candidate: readonly Said[] = base,
  m = FINISHED,
) {
  return scorePair(
    { milestone: m, base: base.map(row), candidate: candidate.map(row) },
    name,
    0.05,
  );
}

describe("the Brier score of the chance", () => {
  it("is the mean squared gap from what happened, over the reports both sides score", () => {
    const base: Said[] = [
      { active: 1, chance: 0.8 }, // Landed: (0.8 - 1)^2 = 0.04, candidate (0.6 - 1)^2 = 0.16.
      { active: 1, chance: 0 }, // The hours did not move, so it is not counted again.
      { active: 2, chance: 0.3, cap: 2.5 }, // Not landed: 0.09, candidate 0.5^2 = 0.25.
      { active: 2.5, chance: 0.5 }, // The candidate gives no chance here.
      { active: 2.6, chance: 0.5, mode: "count_and_time" }, // RTR is not on this card.
      { active: 3, chance: 1, color: "done", reason: "done" },
    ];
    const chances = [0.6, 0, 0.5, null, 0.5, 1];
    const candidate = base.map((r, i) => ({ ...r, chance: chances[i] ?? null }));
    const found = score("brier", base, candidate);
    expect(found?.reports).toBe(2);
    expect(found?.base).toBeCloseTo((0.04 + 0.09) / 2, 12);
    expect(found?.candidate).toBeCloseTo((0.16 + 0.25) / 2, 12);
  });

  it("leaves out an outcome that is unknown, and keeps one already over the cap", () => {
    // At the end the hours were 3.00: over a cap of 2.5, so that report did not land; inside 4, so
    // that one is unknown.
    const said = [
      { active: 1, chance: 0.5 },
      { active: 2, chance: 0.4, cap: 2.5 },
    ];
    const found = score("brier", said, said, UNKNOWN);
    expect(found?.reports).toBe(1);
    expect(found?.base).toBeCloseTo(0.16, 12);
    expect(score("brier", said.slice(0, 1), said.slice(0, 1), UNKNOWN)).toBeNull();
  });
});

describe("the cost of what the card says", () => {
  it("is 0 for right, 1 for wrong and 0.3 for undecided, and leaves red out", () => {
    function cost(said: Omit<Said, "active">): number | undefined {
      return score("card_cost", [{ active: 1, ...said }])?.base;
    }
    expect(cost({ reason: "on_time" })).toBe(0);
    expect(cost({ reason: "on_time", cap: 2.5 })).toBe(1);
    expect(cost({ reason: "running_late", color: "yellow" })).toBe(1);
    expect(cost({ reason: "running_late", color: "yellow", cap: 2.5 })).toBe(0);
    expect(cost({ reason: "toss_up", color: "yellow" })).toBe(0.3);
    expect(cost({ reason: "stalled", color: "yellow" })).toBe(0.3);
    expect(cost({ reason: "too_early", color: "gray" })).toBe(0.3);
    expect(cost({ reason: "needs_terry", color: "red" })).toBeUndefined();
  });

  it("averages over the reports of the milestone", () => {
    // Right, wrong, undecided: (0 + 1 + 0.3) / 3.
    const found = score("card_cost", [
      { active: 1 },
      { active: 2, cap: 2.5 },
      { active: 2.5, reason: "stalled", color: "yellow" },
    ]);
    expect(found?.base).toBeCloseTo(1.3 / 3, 12);
  });
});

describe("the arrow", () => {
  // Work per active hour, so RTR is four times it under a cap of 4. From 1.00 to 2.00 hours RTR goes
  // from 1.00 to 1.04: up, by less than the plain step of 0.05. On the way, at 1.50, it was 1.08.
  function rising(bin: TrendBin): Said[] {
    return [
      { active: 1, workPerHour: 0.25, bin },
      { active: 1.5, workPerHour: 0.27 },
      { active: 2, workPerHour: 0.26 },
    ];
  }
  function plain(bin: TrendBin): number | undefined {
    return score("arrow_plain", rising(bin))?.base;
  }
  function sharp(bin: TrendBin): number | undefined {
    return score("arrow_sharp", rising(bin))?.base;
  }

  it("is right when RTR goes its way over the next 60 active minutes", () => {
    expect([plain("up"), plain("sharp_up")]).toEqual([0, 0]);
    expect([plain("down"), plain("sharp_down")]).toEqual([1, 1]);
    expect(plain("flat")).toBe(0.3);
  });

  it("earns its sharp when RTR moves the plain step again within them", () => {
    // It was up 0.08 at 1.50, which is at least 0.05.
    expect([sharp("sharp_up"), sharp("sharp_down"), sharp("up")]).toEqual([0, 1, 0.3]);
    expect(sharp("flat")).toBeUndefined();
    const little = rising("sharp_up").map((r) =>
      r.active === 1.5 ? { ...r, workPerHour: 0.26 } : r,
    );
    expect(score("arrow_sharp", little)?.base).toBe(1);
  });

  it("is not scored with under 60 active minutes left", () => {
    const short = rising("up").slice(0, 2);
    expect(score("arrow_plain", short)).toBeNull();
    expect(score("arrow_sharp", short)).toBeNull();
  });

  it("reads both ends against the cap in force at the arrow", () => {
    // The cap doubles at 2.00 hours, which doubles RTR on the card. Work per hour fell, so it is down.
    const raised = [
      { active: 1, workPerHour: 0.25, bin: "down" as const },
      { active: 2, workPerHour: 0.2, cap: 8 },
    ];
    expect(score("arrow_plain", raised)?.base).toBe(0);
    // Work per hour rose by 0.01: 0.04 of RTR under the cap of 4 at the arrow, under the plain step,
    // though 0.08 under the cap of 8 that came later.
    const little = [
      { active: 1, workPerHour: 0.25, bin: "sharp_up" as const },
      { active: 2, workPerHour: 0.26, cap: 8 },
    ];
    expect(score("arrow_sharp", little)?.base).toBe(1);
  });
});
