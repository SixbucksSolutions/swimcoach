// Runs replayed reports through the server's own code as it is now: the ingest, the metrics and the
// verdict in src/, with nothing of this tool in between. rules.ts's DECIDED_RULES says what that code
// was built to do, and checkProduction stops the tool when the two differ anywhere.

import { isDeepStrictEqual } from "node:util";
import {
  type CardVerdict,
  type Sample,
  type StoredMilestone,
  THRESHOLDS,
} from "../../src/contract.ts";
import { planReport } from "../../src/ingest/plan.ts";
import { computeMetrics } from "../../src/metrics/core.ts";
import { cardVerdict } from "../../src/metrics/verdict.ts";
import type { Milestone } from "./model.ts";
import { type Row, sentReport } from "./row.ts";

/** One milestone's reports through the server, in order. */
function runProduction(milestone: Pick<Milestone, "name" | "project" | "reports">): Row[] {
  let stored: StoredMilestone | null = null;
  const samples: Sample[] = [];
  return milestone.reports.map((report): Row => {
    const sent = sentReport(milestone, report);
    const result = planReport(stored, samples.at(-1) ?? null, sent, report.at);
    if (!result.ok) {
      throw new Error(`${milestone.project} ${milestone.name}: ${result.error}`);
    }
    const { milestone: now, sample } = result.plan;
    stored = now;
    if (sample !== null) {
      samples.push(sample);
    }
    const metrics = computeMetrics(now, samples, report.at, THRESHOLDS);
    function verdictAt(at: number): CardVerdict {
      return cardVerdict(now, metrics, at, THRESHOLDS);
    }
    let workPerHour: number | null = null;
    if (metrics.work !== null && report.active > 0) {
      workPerHour = metrics.work / report.active;
    }
    return { report, metrics, verdict: verdictAt(report.at), verdictAt, workPerHour };
  });
}

/** Compares two runs of one milestone on every report, metrics and verdict. Throws on a difference. */
function expectSameRows(
  milestone: Pick<Milestone, "name" | "project">,
  production: readonly Row[],
  decided: readonly Row[],
): void {
  for (const [i, row] of production.entries()) {
    const other = decided[i];
    const same =
      isDeepStrictEqual(row.metrics, other?.metrics) &&
      isDeepStrictEqual(row.verdict, other?.verdict);
    if (!same) {
      throw new Error(
        `${milestone.project} ${milestone.name}, report ${i + 1}: src/ differs from the decided rules.\n` +
          `src/:    ${JSON.stringify([row.metrics, row.verdict])}\n` +
          `Decided: ${JSON.stringify([other?.metrics, other?.verdict])}`,
      );
    }
  }
  if (production.length !== decided.length) {
    throw new Error(`${milestone.project} ${milestone.name}: The runs differ in length.`);
  }
}

export { expectSameRows, runProduction };
