// The move from the tables before API 2026-12-15, starting from those tables with rows in them.
import { runInDurableObject } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { milestoneKey, SqlBoardStore } from "../../src/board/store.ts";
import { planReport } from "../../src/ingest/plan.ts";
import { stateBody } from "../../src/routes/state.ts";
import type { Body, Card } from "../routes/state-support.ts";
import {
  makeOldTables,
  type OldReport,
  type OldRow,
  readOldSamples,
  writeOld,
} from "./old-tables.ts";

const T0 = 1_794_573_043;
const STEP = 600;

/** Seven reports ten minutes apart, an hour of work in all: 1 of 6 finished, 2 of 6 from the fourth. */
const STEADY: readonly OldReport[] = [1, 1.17, 1.33, 1.5, 1.67, 1.83, 2].map(
  (hours, i): OldReport => [T0 + i * STEP, hours, 4, 1 + Number(i >= 3), 6],
);

const STEADY_ROW: OldRow = {
  milestone: "T01",
  active_hours: 2,
  cap_hours: 4,
  lanes: [2, 1, 1, 2, 0],
  first_report_at: T0,
  updated_at: T0 + 6 * STEP,
  last_move_at: T0 + 3 * STEP,
};

/** Runs `body` on storage that holds the old tables only. */
function onOldTables<R>(body: (storage: DurableObjectStorage) => R): Promise<R> {
  const stub = env.BOARD.getByName(crypto.randomUUID());
  return runInDurableObject(stub, (_instance, state) => {
    makeOldTables(state.storage);
    return body(state.storage);
  });
}

function snapshotOf(store: SqlBoardStore): Parameters<typeof stateBody>[0] {
  return { milestones: store.listMilestones(), samples: store.samplesByKey() };
}

/** The first card of the state the store gives at `now`. */
function cardOf(store: SqlBoardStore, now: number): Card | undefined {
  return (stateBody(snapshotOf(store), now) as Body).milestones[0];
}

describe("a board from before API 2026-12-15", () => {
  it("keeps every sample, with its hours and the cards waiting since the last move", async () => {
    const [samples, old] = await onOldTables((storage) => {
      writeOld(storage, STEADY_ROW, STEADY);
      const store = new SqlBoardStore(storage);
      return [store.listSamples("FGA", "T01"), readOldSamples(storage, "T01")];
    });
    expect(samples).toEqual(
      STEADY.map(([at, activeHours, , finished, total], i) => ({
        at,
        active_hours: activeHours,
        finished,
        total,
        needs_terry: Number(i >= 3),
      })),
    );
    expect(old).toEqual(
      STEADY.map(([at, hours, cap, finished, total]) => ({
        at,
        work: finished / total,
        clock: hours / cap,
        finished,
        total,
      })),
    );
  });

  it("shows a tracked milestone with its trend, its spark and its time since a move", async () => {
    const card = await onOldTables((storage) => {
      writeOld(storage, STEADY_ROW, STEADY);
      return cardOf(new SqlBoardStore(storage), T0 + 6 * STEP);
    });
    expect(card).toMatchObject({
      first_report_at: T0,
      last_move_at: T0 + 3 * STEP,
      active_minutes_since_move: 30,
      color: "red",
      metrics: { work: 2 / 5, clock: 0.5, too_early: false, trend: { minutes: 60, to_go: 3 } },
    });
    expect(card?.spark).toHaveLength(7);
  });
});

describe("the limits of the rows before API 2026-12-15", () => {
  it("starts the trend again where a cap was raised, and keeps the samples", async () => {
    // Four reports at a cap of 4, then the cap doubled: the old clock fell from 0.375 to 0.21.
    const raised = STEADY.map(
      ([at, hours, , done, total], i): OldReport => [
        at,
        hours,
        4 + 4 * Number(i >= 4),
        done,
        total,
      ],
    );
    const found = await onOldTables((storage) => {
      writeOld(storage, { ...STEADY_ROW, cap_hours: 8 }, raised);
      const store = new SqlBoardStore(storage);
      return { m: store.findMilestone("FGA", "T01"), card: cardOf(store, T0 + 6 * STEP) };
    });
    expect(found.m).toMatchObject({ history_from: T0 + 4 * STEP, last_move_active_hours: 1.67 });
    expect(found.card?.spark).toHaveLength(7);
    expect(found.card).toMatchObject({ stalled: false, metrics: { too_early: true, clock: 0.25 } });
  });

  it("does not call a milestone stalled because its cap was lowered", async () => {
    // Five reports at a cap of 8, then 4: the hours at the last move read 0.75, not 1.5, which would
    // be 75 minutes of work since it. Only 30 minutes have passed.
    const lowered = STEADY.map(
      ([at, hours, , done, total], i): OldReport => [
        at,
        hours,
        8 - 4 * Number(i >= 5),
        done,
        total,
      ],
    );
    const card = await onOldTables((storage) => {
      writeOld(storage, STEADY_ROW, lowered);
      return cardOf(new SqlBoardStore(storage), T0 + 6 * STEP);
    });
    expect(card).toMatchObject({ active_minutes_since_move: 30, stalled: false });
    expect(card?.spark).toHaveLength(7);
  });

  it("does not take rounding for hours that went down", async () => {
    const m = await onOldTables((storage) => {
      const report: OldReport = [T0, 1.500_138_7, 4, 2, 6];
      writeOld(storage, { ...STEADY_ROW, active_hours: 1.500_138_7, updated_at: T0 }, [report]);
      return new SqlBoardStore(storage).findMilestone("FGA", "T01");
    });
    expect(m?.history_from).toBeNull();
  });
});

describe("a board from before API 2026-12-15 with gaps in it", () => {
  it("keeps a milestone that never stored a sample", async () => {
    const m = await onOldTables((storage) => {
      writeOld(storage, { ...STEADY_ROW, active_hours: 0, last_move_at: T0 }, []);
      return new SqlBoardStore(storage).findMilestone("FGA", "T01");
    });
    expect(m).toMatchObject({ active_hours: 0, last_move_active_hours: 0, history_from: null });
  });

  it("marks hours that went down to a report with no sample", async () => {
    const m = await onOldTables((storage) => {
      writeOld(storage, { ...STEADY_ROW, active_hours: 0, updated_at: T0 + 7 * STEP }, STEADY);
      return new SqlBoardStore(storage).findMilestone("FGA", "T01");
    });
    expect(m).toMatchObject({ last_move_active_hours: 0, history_from: T0 + 7 * STEP });
  });

  it("changes nothing the second time it runs", async () => {
    const [first, second] = await onOldTables((storage) => {
      writeOld(storage, STEADY_ROW, STEADY);
      const before = snapshotOf(new SqlBoardStore(storage));
      return [before, snapshotOf(new SqlBoardStore(storage))];
    });
    expect(second).toEqual(first);
  });
});

describe("the Worker before API 2026-12-15 on the migrated tables", () => {
  it("still writes and reads, and the next start here fills in what it left empty", async () => {
    const found = await onOldTables((storage) => {
      writeOld(storage, STEADY_ROW, STEADY);
      const store = new SqlBoardStore(storage);
      const tracked = store.findMilestone("FGA", "T01");
      // One report by this version, then the old version's writes for the report after it.
      const lanes = {
        ready_for_work: 2,
        in_progress: 0,
        needs_terry: 1,
        ready_for_review: 3,
        completed: 0,
      };
      const planned = planReport(
        tracked,
        store.newestSample("FGA", "T01"),
        {
          agent: "claude",
          project: "FGA",
          milestone: "T01",
          active_hours: 2.17,
          cap_hours: 4,
          lanes,
        },
        T0 + 7 * STEP,
      );
      if (!planned.ok) {
        throw new Error(planned.error);
      }
      store.commitReport(planned.plan);
      const after: OldRow = {
        ...STEADY_ROW,
        active_hours: 2.33,
        lanes: [2, 0, 1, 3, 0],
        updated_at: T0 + 8 * STEP,
        last_move_at: T0 + 7 * STEP,
      };
      writeOld(storage, after, [[T0 + 8 * STEP, 2.33, 4, 3, 6]]);
      const old = readOldSamples(storage, "T01");
      const reopened = new SqlBoardStore(storage);
      return { old, m: reopened.findMilestone("FGA", "T01"), samples: reopened.samplesByKey() };
    });
    expect(found.old).toHaveLength(9);
    expect(found.old[7]).toEqual({
      at: T0 + 7 * STEP,
      work: 3 / 6,
      clock: 2.17 / 4,
      finished: 3,
      total: 6,
    });
    expect(found.m).toMatchObject({ last_move_active_hours: 2.17, history_from: null });
    const samples = found.samples[milestoneKey("FGA", "T01")] ?? [];
    expect(samples).toHaveLength(9);
    expect(samples.at(-1)).toMatchObject({ active_hours: 2.33, needs_terry: 1 });
  });
});
