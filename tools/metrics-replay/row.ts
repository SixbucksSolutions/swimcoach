// What both ways of running a milestone share: the report as it is sent, and what comes of it.

import type { CardVerdict, Metrics, Report } from "../../src/contract.ts";
import type { Milestone, ReplayReport } from "./model.ts";

/** One report, and what the card says from it. */
export interface Row {
  readonly report: ReplayReport;
  readonly metrics: Metrics;
  /** The verdict at the moment of the report. */
  readonly verdict: CardVerdict;
  /** The verdict at a later moment, with no newer report. */
  readonly verdictAt: (now: number) => CardVerdict;
  /** Work done per active hour, as these rules count cards: RTR divided by the cap. */
  readonly workPerHour: number | null;
}

/** The report as the project's reporter sends it. A card waiting on Terry comes with needs_me. */
export function sentReport(
  milestone: Pick<Milestone, "name" | "project">,
  report: ReplayReport,
): Report {
  const sent: Report = {
    agent: "claude",
    project: milestone.project,
    milestone: milestone.name,
    active_hours: report.active,
    cap_hours: report.cap,
    lanes: report.lanes,
  };
  if (report.lanes.needs_terry > 0) {
    return { ...sent, needs_me: "A card waits on Terry." };
  }
  return sent;
}
