// The Board's tables and statements as they were before API 2026-12-15, word for word from the Worker
// version of that day. The migration has to carry such a board over, and that version has to keep
// running on the migrated tables, in case a deploy is rolled back.

import { milestoneKey } from "../../src/board/store.ts";

const OLD_SCHEMA = `
CREATE TABLE IF NOT EXISTS milestones (
  key               TEXT PRIMARY KEY NOT NULL,
  project           TEXT NOT NULL,
  milestone         TEXT NOT NULL,
  agent             TEXT NOT NULL,
  active_hours      REAL NOT NULL,
  cap_hours         REAL NOT NULL,
  ready_for_work    INTEGER NOT NULL,
  in_progress       INTEGER NOT NULL,
  needs_terry       INTEGER NOT NULL,
  ready_for_review  INTEGER NOT NULL,
  completed         INTEGER NOT NULL,
  reported_needs_me TEXT,
  first_report_at   REAL NOT NULL,
  updated_at        REAL NOT NULL,
  last_move_at      REAL NOT NULL
);
CREATE TABLE IF NOT EXISTS samples (
  id       INTEGER PRIMARY KEY,
  key      TEXT NOT NULL,
  at       REAL NOT NULL,
  work     REAL NOT NULL,
  clock    REAL NOT NULL,
  finished INTEGER NOT NULL,
  total    INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS samples_by_key ON samples (key, at, id);
CREATE INDEX IF NOT EXISTS samples_by_at ON samples (at);
`;

const OLD_MILESTONE_COLUMNS =
  "project, milestone, agent, active_hours, cap_hours, ready_for_work, in_progress, needs_terry," +
  " ready_for_review, completed, reported_needs_me, first_report_at, updated_at, last_move_at";

/** One old milestone row: its lanes in column order, and the three times the old tables kept. */
export interface OldRow {
  readonly milestone: string;
  readonly active_hours: number;
  readonly cap_hours: number;
  readonly lanes: readonly [number, number, number, number, number];
  readonly first_report_at: number;
  readonly updated_at: number;
  readonly last_move_at: number;
}

/** `[at, active hours, the cap then, finished, total]`: the old tables kept only work and clock of it. */
export type OldReport = readonly [number, number, number, number, number];

/** Leaves the storage holding the old tables and nothing else, whatever the new code made of it. */
export function makeOldTables(storage: DurableObjectStorage): void {
  storage.sql.exec("DROP TABLE milestones; DROP TABLE samples;");
  storage.sql.exec(OLD_SCHEMA);
}

/** The old version's two writes for project FGA. */
export function writeOld(
  storage: DurableObjectStorage,
  row: OldRow,
  reports: readonly OldReport[],
): void {
  const key = milestoneKey("FGA", row.milestone);
  storage.sql.exec(
    `INSERT OR REPLACE INTO milestones (key, ${OLD_MILESTONE_COLUMNS})` +
      " VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    key,
    "FGA",
    row.milestone,
    "claude",
    row.active_hours,
    row.cap_hours,
    ...row.lanes,
    null,
    row.first_report_at,
    row.updated_at,
    row.last_move_at,
  );
  for (const [at, hours, cap, finished, total] of reports) {
    storage.sql.exec(
      "INSERT INTO samples (key, at, work, clock, finished, total) VALUES (?, ?, ?, ?, ?, ?)",
      key,
      at,
      finished / total,
      hours / cap,
      finished,
      total,
    );
  }
}

/** The old version's read of a milestone's samples. */
export function readOldSamples(storage: DurableObjectStorage, milestone: string): unknown[] {
  return storage.sql
    .exec(
      "SELECT at, work, clock, finished, total FROM samples WHERE key = ? ORDER BY at, id",
      milestoneKey("FGA", milestone),
    )
    .toArray();
}
