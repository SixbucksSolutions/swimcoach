import { describe, expect, it } from "vitest";
import { landed } from "../outcome.ts";
import { AS_FIRST_VERSION, AS_REPORTED, classOf, replayName } from "../reporter.ts";
import { byTicket, card, life, minute, START } from "./made-up.ts";

const UNTIL = minute(100_000);

/** Each report as [minute, active hours, cap, "ready/progress/terry/review/completed"]. */
function shortly(m: ReturnType<typeof replayName>[number] | undefined): unknown[] {
  return (m?.reports ?? []).map((r) => [
    (r.at - minute(0)) / 60,
    r.active,
    r.cap,
    Object.values(r.lanes).join("/"),
  ]);
}

describe("one milestone, poll by poll", () => {
  // Three cards. The cap is 2 hours, raised to 4 at minute 30. The milestone ends at minute 90.
  //   Card 1: In Progress from before the start, Ready For Review at minute 12.
  //   Card 2: In Progress at 20, Ready For Review at 27.
  //   Card 3: Needs Terry at 33, In Progress at 53, Ready For Review at 83.
  const cards = [
    card(1, "in_progress", [[12, "ready_for_review"]]),
    card(2, "ready_for_work", [
      [20, "in_progress"],
      [27, "ready_for_review"],
    ]),
    card(3, "ready_for_work", [
      [33, "needs_terry_action"],
      [53, "in_progress"],
      [83, "ready_for_review"],
    ]),
  ];
  const version = { at: minute(0), start: START, cap: 2, tickets: [1, 2, 3], seed: null };
  const [played] = replayName(
    {
      project: "made-up",
      name: "v1",
      lives: [{ versions: [version, { ...version, at: minute(30), cap: 4 }], end: minute(90) }],
    },
    byTicket(cards),
    UNTIL,
  );

  it("reports when the reporter would have, with its hours", () => {
    // A poll adds one minute when a card is In Progress at that poll; the first poll adds nothing.
    //   Card 1 runs the clock at polls 1 to 11: 11 minutes.
    //   Card 2 at polls 20 to 26: 7 more, 18 in all.
    //   Card 3 at polls 53 to 82: 30 more, 48 in all. Nothing runs from 27 to 52: that is the pause.
    // Reports: 0 is the first; 10 is the 10-minute heartbeat (10 min = 0.17 h). The change at 12 is
    // only 2 minutes later, so it waits for 15 (11 min = 0.18). The change at 20 is 5 minutes later
    // (12 min = 0.20), at 27 is 7 (18 min = 0.30), at 33 is 6, with the cap now 4. 43 is a heartbeat in
    // the pause, still 0.30. 53 is 10 minutes later (19 min = 0.32), then heartbeats at 63 (29 min =
    // 0.48) and 73 (39 min = 0.65), and the change at 83 (48 min = 0.80). 93 is past the end.
    expect(shortly(played)).toEqual([
      [0, 0, 2, "2/1/0/0/0"],
      [10, 0.17, 2, "2/1/0/0/0"],
      [15, 0.18, 2, "2/0/0/1/0"],
      [20, 0.2, 2, "1/1/0/1/0"],
      [27, 0.3, 2, "1/0/0/2/0"],
      [33, 0.3, 4, "0/0/1/2/0"],
      [43, 0.3, 4, "0/0/1/2/0"],
      [53, 0.32, 4, "0/1/0/2/0"],
      [63, 0.48, 4, "0/1/0/2/0"],
      [73, 0.65, 4, "0/1/0/2/0"],
      [83, 0.8, 4, "0/0/0/3/0"],
    ]);
  });

  it("finishes with its last card, at 0.80 hours", () => {
    expect(played?.finishActive).toBe(0.8);
    expect(played?.finishClass).toBe("by_end");
    expect(played?.endActive).toBe(0.8);
  });
});

describe("a last card that finishes after the end", () => {
  function ending(finish: number): ReturnType<typeof replayName>[number] {
    const only = card(1, "in_progress", [[finish, "ready_for_review"]]);
    const [m] = replayName(
      { project: "made-up", name: "v1", lives: [life(0, 20, [1])] },
      byTicket([only]),
      UNTIL,
    );
    if (m === undefined) {
      throw new Error("Nothing was replayed.");
    }
    return m;
  }

  it("settles the outcome when it is a few minutes later", () => {
    // The end is minute 20 and the card finishes at 24. Polls 1 to 19 make 19 minutes by the end
    // (0.3167, sent as 0.32). The clock is followed on: polls 20 to 23 make 23 minutes (0.3833, 0.38).
    const m = ending(24);
    expect(m.reports.map((r) => r.at)).toEqual([minute(0), minute(10)]);
    expect([m.endActive, m.finishActive, m.finishClass]).toEqual([0.32, 0.38, "within_10_min"]);
    // At or under the cap is landed, so 0.38 is in and 0.37 is out, though 0.32 was inside it.
    expect([0.38, 0.37].map((cap) => landed(m, cap))).toEqual([true, false]);
    // The last report cannot say: 0.32 is not over 0.37, so the earlier rule left it out.
    expect(landed(m, 0.37, "last_report")).toBeNull();
  });

  it("leaves the outcome unknown when it is hours later, unless it was already over", () => {
    // Finished at minute 200: 180 minutes, so 3 hours, after the end. At the end the clock read 0.32.
    const m = ending(200);
    expect([m.finishActive, m.finishClass, m.finishedAfterHours]).toEqual([null, "later", 3]);
    expect(landed(m, 1)).toBeNull();
    expect(landed(m, 0.32)).toBeNull();
    expect(landed(m, 0.31)).toBe(false);
    // The first version took the last report's hours, 10 minutes = 0.17, as the finish.
    expect(landed(m, 0.17, "first_version")).toBe(true);
    expect(landed(m, 0.16, "first_version")).toBe(false);
  });

  it("is still running at the cutoff when it has no end", () => {
    const [m] = replayName(
      { project: "made-up", name: "v1", lives: [life(0, null, [1])] },
      byTicket([card(1, "ready_for_review")]),
      minute(15),
    );
    expect(m?.reports).toHaveLength(2);
    expect(m?.finishClass).toBeNull();
    expect(m && landed(m, 100)).toBeNull();
  });

  it("sorts the finish by how long after the end it came", () => {
    const end = minute(0);
    const after = [0, 10, 11, 120, 121].map((n) => classOf(minute(n), end));
    expect(after).toEqual(["by_end", "within_10_min", "within_2_h", "within_2_h", "later"]);
    expect(classOf(null, end)).toBe("never");
  });
});

describe("where the hours start", () => {
  const running = byTicket([card(1, "in_progress")]);
  function first(project: string, l: ReturnType<typeof life>[], options = AS_REPORTED) {
    return replayName({ project, name: "v1", lives: l }, running, UNTIL, options).map((m) => [
      m.reports.map((r) => r.active),
      m.endActive,
    ]);
  }

  it("counts wall-clock time from the start to the first poll, or takes the seed", () => {
    // First listed 30 minutes after its start: 0.50 at once, and 5 more polls make 35 min = 0.58.
    expect(first("made-up", [life(30, 36, [1])])).toEqual([[[0.5], 0.58]]);
    const seeded = life(30, 36, [1]);
    const versions = seeded.versions.map((v) => ({ ...v, seed: 1.32 }));
    expect(first("made-up", [{ ...seeded, versions }])[0]?.[0]).toEqual([1.32]);
  });

  it("carries a name's hours into its next life, with at most 2 minutes for the gap", () => {
    // The first life ends at minute 20 with 19 minutes. The second starts at minute 100: its first
    // poll is 81 minutes after the last, which counts as 2, so 21 min = 0.35; 5 more make 26 = 0.43.
    const lives = [life(0, 20, [1]), life(100, 106, [1])];
    expect(first("made-up", lives)).toEqual([
      [[0, 0.17], 0.32],
      [[0.35], 0.43],
    ]);
    // Read as the first version did, the gap is filled in: one life, and the clock runs through it.
    // Polls 1 to 105 make 105 min = 1.75.
    expect(first("made-up", lives, AS_FIRST_VERSION).map(([, end]) => end)).toEqual([1.75]);
  });

  it("starts agentspace's hours again at 0 when the start's text changes", () => {
    // At minute 12 the start changes: poll 12 sets 0 and then adds its own minute, so poll 19, the
    // last, makes 8 minutes = 0.13. The reports at 0 and 10 are from before it.
    const one = life(0, 20, [1]);
    const changed = one.versions.map((v) => ({
      ...v,
      at: minute(12),
      start: "2027-01-04T15:12:00Z",
    }));
    const lives = [{ ...one, versions: [...one.versions, ...changed] }];
    expect(first("agentspace", lives)).toEqual([[[0, 0.17], 0.13]]);
    expect(first("ItineraryWatch", lives)).toEqual([[[0, 0.17], 0.32]]);
  });

  it("keeps agentspace's hours through a changed start before its reporter had that rule", () => {
    // The same milestone on 2026-12-01, a day before the rule: the change at minute 12 does nothing,
    // so polls 1 to 19 make 19 minutes = 0.32.
    const zero = Date.parse("2026-12-01T15:00:00Z") / 1000;
    const version = { at: zero, start: "2026-12-01T15:00:00Z", cap: 4, tickets: [1], seed: null };
    const changed = { ...version, at: zero + 12 * 60, start: "2026-12-01T15:12:00Z" };
    const [m] = replayName(
      {
        project: "agentspace",
        name: "v1",
        lives: [{ versions: [version, changed], end: zero + 20 * 60 }],
      },
      byTicket([{ ...card(1, "in_progress"), created: zero - 3600 }]),
      UNTIL,
    );
    expect(m?.reports.map((r) => r.active)).toEqual([0, 0.17]);
    expect(m?.endActive).toBe(0.32);
  });
});
