// The shapes the replay tool passes between its steps. Times are whole seconds since the Unix epoch
// and hours are decimal hours, as in src/contract.ts.

import type { Lanes } from "../../src/contract.ts";

/** The board's own lane keys. The reporter counts five of them; Backlog and Blocked are not counted. */
export type BoardLane =
  | "backlog"
  | "blocked"
  | "completed"
  | "in_progress"
  | "needs_terry_action"
  | "ready_for_review"
  | "ready_for_work";

/** One story card: where it was and when. It carries no title and no text. */
export interface Card {
  readonly ticket: number;
  readonly created: number;
  /** The lane it was created in: the first move's origin, or its lane now when it never moved. */
  readonly firstLane: BoardLane;
  /** Lane moves, oldest first. */
  readonly moves: readonly { readonly at: number; readonly to: BoardLane }[];
  /** Archive and restore events, oldest first. */
  readonly archives: readonly { readonly at: number; readonly archived: boolean }[];
  /** The hour estimate written on the card, or null when it has none. */
  readonly estimate: number | null;
}

export interface BoardFile {
  readonly project: string;
  /** Activity was read up to here; nothing after it is known. */
  readonly until: number;
  readonly cards: readonly Card[];
}

/** A milestone's entry in one commit of scripts/milestones.json. */
export interface Version {
  /** The commit's time. */
  readonly at: number;
  /** `start` as the file's exact text: agentspace's reporter compares it as text. */
  readonly start: string;
  readonly cap: number;
  readonly tickets: readonly number[];
  readonly seed: number | null;
}

/**
 * One unbroken stay in scripts/milestones.json. A name that was removed and added again has two:
 * the server deletes a milestone's history when it is stopped, so each is its own milestone there.
 */
export interface Life {
  readonly versions: readonly Version[];
  /** The time of the commit that removed it, or null when it was still listed at the cutoff. */
  readonly end: number | null;
}

export interface NamedMilestone {
  readonly project: string;
  readonly name: string;
  readonly lives: readonly Life[];
}

export type Kind = "release" | "turn";

/** One report as the reporter would have sent it. */
export interface ReplayReport {
  readonly at: number;
  readonly active: number;
  readonly cap: number;
  readonly lanes: Lanes;
}

/** When the board says the milestone's last card was finished, beside the milestone's end. */
export type FinishClass = "by_end" | "later" | "never" | "within_10_min" | "within_2_h";

export interface Milestone {
  readonly project: string;
  readonly name: string;
  readonly kind: Kind;
  readonly end: number | null;
  readonly versions: readonly Version[];
  /** Each poll before the end: its time and the active hours, not rounded. */
  readonly polls: readonly (readonly [at: number, active: number])[];
  readonly reports: readonly ReplayReport[];
  /** Active hours at the end, as the reporter would have rounded them. */
  readonly endActive: number;
  /** Active hours when the last card finished for good, or null when the board does not settle it. */
  readonly finishActive: number | null;
  /** Null while the milestone has not ended. */
  readonly finishClass: FinishClass | null;
  /** Hours from the end to the last card finishing, when it finished after the end. */
  readonly finishedAfterHours: number | null;
  /** The last ticket list's cards by lane at the end, Backlog and Blocked included. */
  readonly lanesAtEnd: Readonly<Record<string, number>>;
}
