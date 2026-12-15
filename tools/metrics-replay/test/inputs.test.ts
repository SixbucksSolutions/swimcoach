import { mkdtempSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { cardsOf, epoch, estimateOf, laneAt, lanesAt, type RawActivity } from "../board.ts";
import { dataFolder, REPO, readArgs, readCutoff, UsageError } from "../cli.ts";
import { livesOf } from "../history.ts";
import { TODAYS_NUMBERS } from "../numbers.ts";
import { TODAYS_RULES } from "../rules.ts";
import { minutesOf, quantile, runAll, shareOf, timeShares } from "../shares.ts";
import { lanes, milestone, minute } from "./made-up.ts";

describe("the board's history", () => {
  const keys = new Map([
    ["lane-a", "ready_for_work"],
    ["lane-b", "in_progress"],
    ["lane-c", "completed"],
  ] as const);
  const raw = {
    id: "card-1",
    ticket: 7,
    created_at: "2026-12-01 10:00:00+00:00",
    lane_id: "lane-c",
    description: "Estimate: about 1.5 hours.",
  };
  function event(revision: number, time: string, rest: Partial<RawActivity>): RawActivity {
    return {
      at: `2026-12-01 ${time}:00+00:00`,
      revision,
      resource_type: "card",
      resource_id: "card-1",
      field: "lane_id",
      ...rest,
    };
  }
  // Newest first, as localswim lists them.
  const activity = [
    event(5, "14:00", { before: "lane-b", after: "lane-c" }),
    event(4, "13:00", { field: "archived", before: true, after: false }),
    event(3, "12:00", { field: "archived", before: false, after: true }),
    event(2, "11:00", { before: "lane-a", after: "lane-b" }),
  ];

  it("gives a card's lane at any moment, and leaves an archived card out of the counts", () => {
    const { cards, gaps } = cardsOf([raw], activity, keys, epoch("2026-12-01T15:00:00Z"));
    expect(gaps).toBe(0);
    const [only] = cards;
    if (only === undefined) {
      throw new Error("No card.");
    }
    function at(time: string): number {
      return epoch(`2026-12-01T${time}:00Z`);
    }
    expect(["09:59", "10:00", "11:00", "12:30", "14:00"].map((t) => laneAt(only, at(t)))).toEqual([
      null,
      "ready_for_work",
      "in_progress",
      "in_progress",
      "completed",
    ]);
    expect(["11:30", "12:30", "13:30"].map((t) => lanesAt(cards, at(t)).in_progress)).toEqual([
      1, 0, 1,
    ]);
    expect(only.estimate).toBe(1.5);
  });

  it("knows nothing after the cutoff, and counts a missing move", () => {
    const [early] = cardsOf([raw], activity, keys, epoch("2026-12-01T10:30:00Z")).cards;
    expect([early?.firstLane, early?.moves, early?.archives]).toEqual(["ready_for_work", [], []]);
    const holed = activity.map((a) => (a.revision === 5 ? { ...a, before: "lane-a" } : a));
    expect(cardsOf([raw], holed, keys, epoch("2026-12-01T15:00:00Z")).gaps).toBe(1);
  });

  it("reads an estimate in hours or minutes, or none", () => {
    expect(estimateOf("**Estimate:** 2 hours")).toBe(2);
    expect(estimateOf("Estimate: 45 minutes")).toBe(0.75);
    expect(estimateOf("No number here")).toBeNull();
  });
});

describe("scripts/milestones.json, commit by commit", () => {
  function listing(...entries: readonly (readonly [string, number])[]): string {
    return JSON.stringify({
      milestones: entries.map(([name, cap]) => ({
        name,
        start: "2026-12-01T10:00:00Z",
        cap_hours: cap,
        tickets: [1],
      })),
    });
  }

  it("follows a cap change, an end, and a name that comes back", () => {
    const found = livesOf("made-up", [
      { at: 100, text: listing(["v1", 2]) },
      { at: 200, text: listing(["v1", 3], ["v1-T01", 1]) },
      { at: 300, text: listing(["v1-T01", 1]) },
      { at: 400, text: listing(["v1", 4]) },
    ]);
    const shortly = found.map((m) => [
      m.name,
      m.lives.map((l) => [l.versions.map((v) => [v.at, v.cap]), l.end]),
    ]);
    expect(shortly).toEqual([
      [
        "v1",
        [
          [
            [
              [100, 2],
              [200, 3],
            ],
            300,
          ],
          [[[400, 4]], null],
        ],
      ],
      [
        "v1-T01",
        [
          [
            [
              [200, 1],
              [300, 1],
            ],
            400,
          ],
        ],
      ],
    ]);
  });
});

describe("the command line", () => {
  it("names what is missing or unknown", () => {
    expect(() => readArgs([], "run.ts --data FOLDER", ["data"])).toThrow(
      "Missing --data.\nUsage: run.ts --data FOLDER",
    );
    expect(() => readArgs(["--dta", "x"], "run.ts", ["data"])).toThrow(UsageError);
    expect(readArgs(["--data", "x"], "run.ts", ["data"], ["until"])).toEqual({ data: "x" });
  });

  it("refuses a data folder inside the repository, by name or through a link", () => {
    expect(() => dataFolder(REPO)).toThrow("outside the repository");
    expect(() => dataFolder(join(REPO, "tools/new/data"))).toThrow("outside the repository");
    const outside = mkdtempSync(join(tmpdir(), "metrics-replay-"));
    symlinkSync(join(REPO, "tools"), join(outside, "link"));
    expect(() => dataFolder(join(outside, "link/data"))).toThrow("outside the repository");
    expect(dataFolder(join(outside, "data")).endsWith("/data")).toBe(true);
  });

  it("refuses a cutoff that is not a time", () => {
    expect(() => readCutoff("yesterday")).toThrow("Not a time: yesterday");
    expect(readCutoff("2026-12-15T20:30:00Z")).toBe(1_797_366_600);
  });
});

describe("time shares", () => {
  // One card, so the mode is count and time, under a cap of 0.5 hours. Reports at minutes 0, 10 and 20
  // and the end at 25. Minutes 0 to 9 are under budget (0.1 hours), 10 to 19 over it (0.6), and from 20
  // the card is done, which is left out: 10 of 20 minutes each, and one change of color.
  const m = milestone(
    [
      { at: minute(0), active: 0.1, cap: 0.5, lanes: lanes(0, 1, 0, 0) },
      { at: minute(10), active: 0.6, cap: 0.5, lanes: lanes(0, 1, 0, 0) },
      { at: minute(20), active: 0.6, cap: 0.5, lanes: lanes(0, 0, 0, 1) },
    ],
    { end: minute(25) },
  );
  const runs = runAll([m], TODAYS_RULES, TODAYS_NUMBERS);

  it("count each minute before done", () => {
    expect(runs.flatMap(minutesOf)).toHaveLength(25);
    const shares = timeShares(runs);
    expect([shares.minutes, shares.changesPerMilestone]).toEqual([20, 1]);
    expect([shareOf(shares, "green"), shareOf(shares, "yellow/over_budget")]).toEqual([0.5, 0.5]);
  });

  it("take a quantile from the sorted values", () => {
    expect([0.5, 0.9].map((q) => quantile([3, 1, 2, 4], q))).toEqual([3, 4]);
  });
});
