// Brings the Board's tables up to API 2026-12-15 without losing a row. Before it, a sample held only
// work and clock, so the hours and the cap behind a clock were not kept.
//
// The four new columns are added beside the old ones and MUST stay nullable, and work and clock MUST
// still be written: the Worker version before this one then runs on these tables unchanged, so a
// deploy can be rolled back. That version writes a milestone row with the new columns empty, which is
// how the next start here knows to fill them in again.
//
// What the old rows cannot say, and what is done about it:
// - No cap is stored, so a sample's hours are its clock times the milestone's cap now. When the cap
//   was raised in between, the hours read too high and then step down. A step down is read as hours
//   that went down (api.md 4.4 step 4), so the trend starts again there and the card MAY be too early
//   to call for up to 45 active minutes. A cap that was lowered leaves no such step, and its older
//   hours read too low until they leave the look-back. The stall timer does not wait for that: the
//   active time since a move is held to the wall-clock time since it, which it cannot outrun.
// - How many cards waited on Terry is known only since the last lane move, when the lanes were what
//   they are now. Before it they count as work, as they did when the sample was stored.

import type { EpochSeconds } from "../contract.ts";
import { activeSeconds } from "../metrics/core.ts";

const SECONDS_PER_HOUR = 3600;

const NEW_COLUMNS = [
  ["milestones", "last_move_active_hours", "REAL"],
  ["milestones", "history_from", "REAL"],
  ["samples", "active_hours", "REAL"],
  ["samples", "needs_terry", "INTEGER"],
] as const;

/** Hours are reported to 0.01, so this only removes what multiplying the cap back in adds. */
const HOURS_DECIMALS = 1_000_000_000;

interface OldMilestone extends Record<string, SqlStorageValue> {
  key: string;
  active_hours: number;
  cap_hours: number;
  needs_terry: number;
  updated_at: number;
  last_move_at: number;
}

interface OldSample extends Record<string, SqlStorageValue> {
  id: number;
  at: number;
  clock: number;
  active_hours: number | null;
}

interface FilledSample {
  readonly id: number;
  readonly at: EpochSeconds;
  readonly active_hours: number;
  readonly wasNull: boolean;
}

function hoursOf(s: OldSample, capHours: number): number {
  return s.active_hours ?? Math.round(s.clock * capHours * HOURS_DECIMALS) / HOURS_DECIMALS;
}

/** When the hours last went down, or null. Samples come oldest first. */
function historyFromOf(m: OldMilestone, samples: readonly FilledSample[]): EpochSeconds | null {
  const newest = samples.at(-1);
  // The newest report had fewer hours than the newest sample and stored none of its own.
  if (newest !== undefined && activeSeconds(m.active_hours) < activeSeconds(newest.active_hours)) {
    return m.updated_at;
  }
  let from: EpochSeconds | null = null;
  let before = 0;
  for (const s of samples) {
    const seconds = activeSeconds(s.active_hours);
    if (seconds < before) {
      from = s.at;
    }
    before = seconds;
  }
  return from;
}

function fillMilestone(sql: SqlStorage, m: OldMilestone): void {
  const samples = sql
    .exec<OldSample>(
      "SELECT id, at, clock, active_hours FROM samples WHERE key = ? ORDER BY at, id",
      m.key,
    )
    .toArray()
    .map(
      (s): FilledSample => ({
        id: s.id,
        at: s.at,
        active_hours: hoursOf(s, m.cap_hours),
        wasNull: s.active_hours === null,
      }),
    );
  for (const s of samples.filter((one) => one.wasNull)) {
    let waiting = 0;
    if (s.at >= m.last_move_at) {
      waiting = m.needs_terry;
    }
    sql.exec(
      "UPDATE samples SET active_hours = ?, needs_terry = ? WHERE id = ?",
      s.active_hours,
      waiting,
      s.id,
    );
  }
  const from = historyFromOf(m, samples);
  const since = Math.max(m.last_move_at, from ?? 0);
  const movedIn = samples.find((s) => s.at >= since);
  const lowest = m.active_hours - (m.updated_at - since) / SECONDS_PER_HOUR;
  sql.exec(
    "UPDATE milestones SET last_move_active_hours = ?, history_from = ? WHERE key = ?",
    Math.min(Math.max(movedIn?.active_hours ?? m.active_hours, lowest), m.active_hours),
    from,
    m.key,
  );
}

/** Adds the columns that are missing and fills the rows that lack them, all or nothing. */
export function migrate(storage: DurableObjectStorage): void {
  const { sql } = storage;
  storage.transactionSync(() => {
    for (const [table, column, type] of NEW_COLUMNS) {
      const known = sql.exec<{ name: string }>(`PRAGMA table_info(${table})`).toArray();
      if (!known.some((c) => c.name === column)) {
        sql.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${type}`);
      }
    }
    const unfilled = sql
      .exec<OldMilestone>(
        "SELECT key, active_hours, cap_hours, needs_terry, updated_at, last_move_at" +
          " FROM milestones WHERE last_move_active_hours IS NULL",
      )
      .toArray();
    for (const m of unfilled) {
      fillMilestone(sql, m);
    }
  });
}
