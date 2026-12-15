// Turns localswim's cards and activity into lane histories, and reads a history at a moment.
// Pure; fetch.ts does the reading.

import type { Lanes } from "../../src/contract.ts";
import type { BoardLane, Card } from "./model.ts";

/** A card as `localswim card list` gives it: only the fields this tool uses. */
interface RawCard {
  readonly id: string;
  readonly ticket: number;
  readonly created_at: string;
  readonly lane_id: string;
  readonly description: string;
}

/** One entry of `localswim activity list --view full`: only the fields this tool uses. */
interface RawActivity {
  readonly at: string;
  readonly revision: number;
  readonly resource_type: string;
  readonly resource_id: string;
  readonly field: string | null;
  readonly before?: unknown;
  readonly after?: unknown;
}

const MINUTES_PER_HOUR = 60;
const ESTIMATE =
  /Estimate:?\s*\**\s*(?:about\s+)?(?<amount>\d+(?:\.\d+)?)\s*(?<unit>hours?|h\b|minutes?|min)/iu;

/** Whole seconds since the epoch for an ISO time, with localswim's space or a T between the halves. */
function epoch(text: string): number {
  const ms = Date.parse(text.trim().replace(" ", "T"));
  if (Number.isNaN(ms)) {
    throw new Error(`Not a time: ${text}`);
  }
  return Math.floor(ms / 1000);
}

/** The hour estimate written in a card's text, or null. Only the number leaves this function. */
function estimateOf(description: string): number | null {
  const found = ESTIMATE.exec(description);
  if (found === null) {
    return null;
  }
  const amount = Number(found.groups?.amount);
  if (found.groups?.unit?.toLowerCase().startsWith("m")) {
    return amount / MINUTES_PER_HOUR;
  }
  return amount;
}

/**
 * Builds each card's lane history. `gaps` counts moves that do not start in the lane the move before
 * ended in, which would mean the activity log misses one. Nothing after `until` is kept.
 */
function cardsOf(
  raw: readonly RawCard[],
  activity: readonly RawActivity[],
  laneKeys: ReadonlyMap<string, BoardLane>,
  until: number,
): { readonly cards: Card[]; readonly gaps: number } {
  function lane(id: unknown): BoardLane {
    const key = laneKeys.get(String(id));
    if (key === undefined) {
      throw new Error(`The activity names a lane the board does not list: ${String(id)}`);
    }
    return key;
  }
  const byCard = Map.groupBy(
    activity.filter((a) => a.resource_type === "card"),
    (a) => a.resource_id,
  );
  let gaps = 0;
  const cards = raw.map((c): Card => {
    const own = (byCard.get(c.id) ?? []).toSorted((a, b) => a.revision - b.revision);
    const moved = own.filter((a) => a.field === "lane_id");
    const [first] = moved;
    const firstLane = lane(first === undefined ? c.lane_id : first.before);
    let previous = firstLane;
    for (const m of moved) {
      if (lane(m.before) !== previous) {
        gaps += 1;
      }
      previous = lane(m.after);
    }
    return {
      ticket: c.ticket,
      created: epoch(c.created_at),
      firstLane,
      moves: moved
        .map((m) => ({ at: epoch(m.at), to: lane(m.after) }))
        .filter((m) => m.at <= until),
      archives: own
        .filter((a) => a.field === "archived")
        .map((a) => ({ at: epoch(a.at), archived: String(a.after) === "true" }))
        .filter((a) => a.at <= until),
      estimate: estimateOf(c.description),
    };
  });
  return { cards, gaps };
}

/** The card's lane at `at`, whether or not it was archived then; null before it was created. */
function laneAt(card: Card, at: number): BoardLane | null {
  if (at < card.created) {
    return null;
  }
  return card.moves.findLast((m) => m.at <= at)?.to ?? card.firstLane;
}

/** Whether the card was archived at `at`. The board the reporter reads leaves archived cards out. */
function archivedAt(card: Card, at: number): boolean {
  return card.archives.findLast((a) => a.at <= at)?.archived ?? false;
}

/** The five lane counts the reporter sends for these cards at `at`. */
function lanesAt(cards: readonly Card[], at: number): Lanes {
  const seen = cards.filter((c) => !archivedAt(c, at)).map((c) => laneAt(c, at));
  function count(lane: BoardLane): number {
    return seen.filter((l) => l === lane).length;
  }
  return {
    ready_for_work: count("ready_for_work"),
    in_progress: count("in_progress"),
    needs_terry: count("needs_terry_action"),
    ready_for_review: count("ready_for_review"),
    completed: count("completed"),
  };
}

function isFinishedLane(lane: BoardLane | null): boolean {
  return lane === "ready_for_review" || lane === "completed";
}

export {
  archivedAt,
  cardsOf,
  epoch,
  estimateOf,
  isFinishedLane,
  laneAt,
  lanesAt,
  type RawActivity,
  type RawCard,
};
