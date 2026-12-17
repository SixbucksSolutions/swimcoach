#!/usr/bin/env python3
# pyright: strict
"""Generate swimcoach's golden metric fixtures with the prototype's own math.

Each fixture in contract/fixtures/ is one (project, milestone): a cap, a timed series of reports, and
the metrics after the newest report. This script owns the inputs. The math comes from
reference/prototype/server.py, loaded as a module and called directly: normalize() reads each report,
progress() gives work and clock, trend_of() makes the trend, projection and chance, and lane_sig()
decides when a lane last moved. Only the page-side rules (the five trend bins, the call cutoffs) are
restated here, because the prototype keeps them in reference/prototype/static/index.html, which Python
cannot call. Each one cites its source line.

What the math is fed is not the prototype's. Since API 2026-12-15 it counts active work only (Terry,
2026-12-15; contract/api.md 6.3), so this script hands trend_of() each sample the way the contract
reads it: timed in active seconds, its clock against the cap now in force, the cards waiting on Terry
left out, and nothing from before the hours last went down.

The card's display verdict (mode, color, reason) does not come from the prototype. It follows
contract/api.md sections 6.5 and 6.6, which carry Terry's decision D1 (docs/planning/mvp-stories.md):
a milestone with fewer than 3 stories is green while under budget, yellow once over it, and red only for
Needs Terry. D1 outranks the prototype. The metric keys ignore D1 on purpose (api.md 6.3).

    uv run --no-project python contract/tools/make-fixtures.py            # write every fixture
    uv run --no-project python contract/tools/make-fixtures.py --check    # exit 1 if a file differs
"""

from __future__ import annotations

import importlib.util
import json
import os
import sys
from dataclasses import dataclass, replace
from pathlib import Path
from typing import TYPE_CHECKING, TypedDict, cast

if TYPE_CHECKING:
    from types import ModuleType

ROOT = Path(__file__).resolve().parents[2]
SERVER = ROOT / "reference" / "prototype" / "server.py"
OUT = ROOT / "contract" / "fixtures"

STEP_MIN = 10  # one report every 10 minutes, as in mocks/tools/make-scenarios.py
PAUSE_REPORTS = 18  # a three-hour pause, far over the look-back and the stall timer in wall-clock time
EPS = 1e-6  # a value this close to a threshold makes a fixture fragile across implementations

# Thresholds the prototype keeps in its page, static/index.html lines 160 and 167, not in server.py.
BIN_SHARP = 0.2  # |delta| at or above this is a sharp arrow
BIN_PLAIN = 0.05  # |delta| at or above this is a plain arrow; below it is flat
CALL_ON_TIME = 0.7  # chance at or above this is "on time"
CALL_LATE = 0.3  # chance at or below this is "running late"

# Decision D1, contract/api.md 6.5 and 6.8: below this many stories the card is in count_and_time mode.
MIN_STORIES_FOR_RTR = 3

# The frozen lane keys (docs/planning/t1-interfaces.md) and the prototype lane name each maps to.
# The prototype's own regexes then classify them: DONE_RE makes "Ready for review" and "Completed"
# done lanes, ATTN_RE makes "Needs Terry" an attention lane, and none matches PARK_RE.
LANE_NAMES = {
    "ready_for_work": "Ready For Work",
    "in_progress": "In progress",
    "needs_terry": "Needs Terry",
    "ready_for_review": "Ready for review",
    "completed": "Completed",
}

# The prototype reads these at import time. Clearing them pins its documented defaults.
PROTOTYPE_ENV = (
    "SWIMCOACH_STALE_MINUTES",
    "SWIMCOACH_STALL_MINUTES",
    "SWIMCOACH_TREND_MINUTES",
    "SWIMCOACH_MIN_HISTORY_MINUTES",
    "SWIMCOACH_MIN_BLOCK_USED",
)

Lanes = dict[str, int]
Sample = tuple[float, float, float, int, int]  # (ts, work, clock, done, total), as stored by ingest()
Snapshot = dict[str, object]
type JsonValue = str | int | float | bool | dict[str, JsonValue] | None


class Trend(TypedDict):
    """The dict server.trend_of() returns."""

    delta: float
    minutes: int
    pace: float | None
    proj: float | None
    finish: float | None
    recent_done: int
    to_go: int
    chance: float


@dataclass(frozen=True)
class Report:
    """One fixture sample: a report and when it arrived."""

    at_hours: float
    active_hours: float
    lanes: Lanes
    cap_hours: float


@dataclass(frozen=True)
class Spec:
    """One fixture's inputs.

    The series follows make-scenarios.py's P() exactly: `hist` is the finished count at each report,
    oldest first; from report `held_from` on, one card sits in Needs Terry; one card is in progress
    while any card is unfinished and not held; the rest are ready for work.

    Six things depart from that series, for the cases it cannot make. `hours` gives the active hours of
    each report where they are not 10 minutes apart; each arrives as long after the first as it worked.
    `held` is how many cards sit
    there from `held_from` on. `first_cap` is the cap until report `raised_from`, and `cap_hours` from
    then on. `pause_after` is a report that a pause follows: PAUSE_REPORTS copies of it go out, 10 minutes
    apart, with the same hours. `pause_moves` finishes that many cards
    halfway through the pause. `restart_at` is a report where the active hours start again from 0.17.
    """

    name: str
    description: str
    cap_hours: float
    total: int
    hist: tuple[int, ...]
    held_from: int | None = None
    held: int = 1
    first_cap: float | None = None
    raised_from: int = 0
    pause_after: int | None = None
    pause_moves: int = 0
    restart_at: int | None = None
    hours: tuple[float, ...] | None = None


def load_prototype() -> ModuleType:
    """Import reference/prototype/server.py as a module, with its tunables at their defaults."""
    for key in PROTOTYPE_ENV:
        os.environ.pop(key, None)
    spec = importlib.util.spec_from_file_location("swimcoach_prototype_server", SERVER)
    if spec is None or spec.loader is None:
        sys.exit(f"Cannot load {SERVER}")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    defaults: dict[str, float] = {"TREND_MIN": 60, "MIN_HISTORY_MIN": 45, "MIN_CLOCK": 0.15, "STALL_MIN": 45}
    for attr, want in defaults.items():
        if getattr(module, attr) != want:
            sys.exit(f"Prototype {attr} is {getattr(module, attr)!r}, expected {want!r}")
    return module


PROTO = load_prototype()
STALL_SECONDS = float(PROTO.STALL_MIN) * 60


def active_seconds(hours: float) -> int:
    """Active hours as whole seconds, which is how contract/api.md 6.3 compares active time."""
    return round(hours * 3600)


def counted(lanes: Lanes) -> Lanes:
    """The lanes RTR counts: every one but Needs Terry (contract/api.md 6.3)."""
    return {**lanes, "needs_terry": 0}


def proto_normalize(active_hours: float, cap_hours: float, lanes: Lanes) -> Snapshot:
    """server.normalize() on the report the prototype would have received."""
    body: dict[str, object] = {
        "project": "fixture",
        "hours": {"used": active_hours, "allocated": cap_hours},
        "lanes": {LANE_NAMES[key]: count for key, count in lanes.items()},
    }
    snap, _events = cast("tuple[Snapshot, list[object]]", PROTO.normalize(body))
    return snap


def proto_progress(snap: Snapshot, now: float) -> tuple[float, float, int, int] | None:
    """server.progress(): (work, clock, done, total), or None when no sample is stored."""
    return cast("tuple[float, float, int, int] | None", PROTO.progress(snap, now))


def proto_trend(samples: list[Sample]) -> Trend | None:
    """server.trend_of(): trend, projection and chance, or None while it is too early to call."""
    return cast("Trend | None", PROTO.trend_of(samples))


def proto_lane_sig(snap: Snapshot) -> object:
    """server.lane_sig(): what ingest() compares to decide whether a lane moved."""
    return cast("object", PROTO.lane_sig(snap))


def trend_bin(delta: float) -> str:
    """Bin an RTR change into five arrows, as static/index.html line 160 does."""
    if delta >= BIN_SHARP:
        return "sharp_up"
    if delta >= BIN_PLAIN:
        return "up"
    if delta <= -BIN_SHARP:
        return "sharp_down"
    if delta <= -BIN_PLAIN:
        return "down"
    return "flat"


def the_call(chance: float) -> str:
    """Make the call from the chance on time, with static/index.html line 167's cutoffs."""
    if chance >= CALL_ON_TIME:
        return "on_time"
    if chance <= CALL_LATE:
        return "running_late"
    return "toss_up"


@dataclass(frozen=True)
class CardInputs:
    """What contract/api.md 6.5 and 6.6 read to decide the card's mode, color and reason."""

    done: bool
    needs_me: bool
    stale: bool
    total: int
    active_hours: float
    cap_hours: float
    call: str | None
    stalled: bool
    too_early: bool


def card_mode(total: int) -> str:
    """Pick the card's mode by decision D1, as contract/api.md 6.5 does."""
    return "ratio" if total >= MIN_STORIES_FOR_RTR else "count_and_time"


def card_verdict(card: CardInputs) -> tuple[str, str]:
    """Return (color, reason) by contract/api.md 6.6's table: the first matching row wins.

    The rows below are that table's ten rows, in order. In count_and_time mode (D1) only rows 1, 2, 3, 5
    and 10 apply: green while under budget, yellow once over it, red only for Needs Terry.
    """
    ratio = card_mode(card.total) == "ratio"
    rows: tuple[tuple[str, str, bool], ...] = (
        ("done", "done", card.done),
        ("red", "needs_terry", card.needs_me),
        ("gray", "silent", card.stale),
        ("yellow", "running_late", ratio and card.call == "running_late"),
        ("yellow", "over_budget", not ratio and card.active_hours > card.cap_hours),
        ("yellow", "stalled", ratio and card.stalled),
        ("yellow", "toss_up", ratio and card.call == "toss_up"),
        ("gray", "too_early", ratio and card.too_early),
        ("green", "on_time", ratio),
        ("green", "under_budget", True),
    )
    return next((color, reason) for color, reason, hit in rows if hit)


def lanes_of(spec: Spec, i: int, done: int) -> Lanes:
    """The lanes at report `i` with `done` cards finished."""
    held = spec.held if spec.held_from is not None and i >= spec.held_from else 0
    wip = 1 if done + held < spec.total else 0
    return {
        "ready_for_work": spec.total - done - wip - held,
        "in_progress": wip,
        "needs_terry": held,
        "ready_for_review": done,
        "completed": 0,
    }


def reports_of(spec: Spec) -> list[Report]:
    """Build the fixture's reports the way make-scenarios.py builds the mock's, plus the Spec's departures."""
    out: list[Report] = []
    if spec.hours is not None:
        for i, (hours, done) in enumerate(zip(spec.hours, spec.hist, strict=True)):
            at_hours = round(hours - spec.hours[0], 4)
            out.append(Report(at_hours, hours, lanes_of(spec, i, done), spec.cap_hours))
        return out
    for i, done in enumerate(spec.hist):
        step = i + 1
        if spec.restart_at is not None and i >= spec.restart_at:
            step -= spec.restart_at
        cap = spec.cap_hours
        if spec.first_cap is not None and i < spec.raised_from:
            cap = spec.first_cap
        out.append(
            Report(
                at_hours=round(len(out) * STEP_MIN / 60, 4),
                active_hours=round(step * STEP_MIN / 60, 2),
                lanes=lanes_of(spec, i, done),
                cap_hours=cap,
            ),
        )
        if i == spec.pause_after:
            before = out[-1]
            for k in range(1, PAUSE_REPORTS + 1):
                moved = spec.pause_moves if k > PAUSE_REPORTS // 2 else 0
                at_hours = round(len(out) * STEP_MIN / 60, 4)
                out.append(replace(before, at_hours=at_hours, lanes=lanes_of(spec, i, done + moved)))
    return out


def check_robust(name: str, samples: list[Sample], trend: Trend | None) -> None:
    """Refuse a fixture whose verdict hangs on a value within EPS of a threshold."""
    problems: list[str] = []
    if samples:
        t1, _w1, c1, _d1, _n1 = samples[-1]
        if abs(c1 - float(PROTO.MIN_CLOCK)) < EPS:
            problems.append("clock sits on the block-used gate")
        history = float(PROTO.MIN_HISTORY_MIN) * 60
        window = float(PROTO.TREND_MIN) * 60
        gaps = sorted(abs((t1 - s[0]) - window) for s in samples[:-1] if t1 - s[0] >= history)
        if any(abs((t1 - s[0]) - history) < 1 for s in samples[:-1]):
            problems.append("a sample sits on the history gate")
        times = {s[0] for s in samples[:-1] if t1 - s[0] >= history}
        if len(gaps) > 1 and gaps[1] - gaps[0] < 1 and sum(abs((t1 - t) - window) - gaps[0] < 1 for t in times) > 1:
            # Reports sent in one pause share their time exactly, and the first of them wins everywhere.
            problems.append("two samples tie for closest to the trend window")
    if trend is not None:
        if any(abs(abs(trend["delta"]) - b) < EPS for b in (BIN_SHARP, BIN_PLAIN)):
            problems.append("delta sits on a trend-bin edge")
        if any(abs(trend["chance"] - b) < EPS for b in (CALL_ON_TIME, CALL_LATE)):
            problems.append("chance sits on a call edge")
    if problems:
        sys.exit(f"{name}: fragile fixture: " + "; ".join(problems))


def expected_of(spec: Spec, reports: list[Report]) -> dict[str, JsonValue]:
    """Replay the reports through the prototype and read the metrics after the newest one."""
    history: list[Report] = []
    prev_sig: object = None
    last_move_active = 0.0
    for i, report in enumerate(reports):
        sig = proto_lane_sig(proto_normalize(report.active_hours, report.cap_hours, report.lanes))
        went_down = i > 0 and report.active_hours < reports[i - 1].active_hours
        if went_down:  # api.md 4.4 step 4: active time has to run forward
            history = []
        if i == 0 or sig != prev_sig or went_down:  # api.md 4.4 step 3, in active time
            last_move_active = report.active_hours
        prev_sig = sig
        history.append(report)
    samples: list[Sample] = []
    for report in history:
        snap = proto_normalize(report.active_hours, spec.cap_hours, counted(report.lanes))
        pr = proto_progress(snap, 0.0)
        if pr is not None:  # ingest() stores a sample only when progress() returns one
            samples.append((active_seconds(report.active_hours), *pr))
    trend = proto_trend(samples)
    check_robust(spec.name, samples, trend)

    last = reports[-1]
    latest = proto_progress(proto_normalize(last.active_hours, spec.cap_hours, counted(last.lanes)), 0.0)
    rtr = latest[0] / latest[1] if latest is not None else None
    snap = proto_normalize(last.active_hours, spec.cap_hours, last.lanes)
    newest = reports[-1].lanes
    lanes_total = sum(newest.values())
    lanes_finished = newest["ready_for_review"] + newest["completed"]
    finished = lanes_total > 0 and lanes_finished == lanes_total  # "done" in contract/api.md 6.2
    if finished != (str(snap["status"]) == "done"):
        sys.exit(f"{spec.name}: api.md's done and the prototype's status disagree")
    idle = active_seconds(last.active_hours) - active_seconds(last_move_active)
    stalled = not finished and idle > STALL_SECONDS
    # The metrics do not depend on whether the card is finished; the color does.
    chance = trend["chance"] if trend is not None else None
    call = the_call(chance) if chance is not None else None
    finish = trend["finish"] if trend is not None else None
    trend_out: dict[str, JsonValue] | None = None
    if trend is not None:  # trend_of()'s dict, less chance, which is chance_on_time above
        trend_out = {
            "delta": trend["delta"],
            "minutes": trend["minutes"],
            "pace": trend["pace"],
            "proj": trend["proj"],
            "finish": trend["finish"],
            "recent_done": trend["recent_done"],
            "to_go": trend["to_go"],
        }
    mode = card_mode(lanes_total)
    color, reason = card_verdict(
        CardInputs(
            done=finished,
            needs_me=newest["needs_terry"] > 0,  # api.md 6.4; the fixtures send no needs_me text
            stale=False,  # "now" is the newest report's arrival, so the agent is never silent here
            total=lanes_total,
            active_hours=reports[-1].active_hours,
            cap_hours=spec.cap_hours,
            call=call,
            stalled=stalled,
            too_early=trend is None,
        ),
    )
    return {
        # The frozen keys.
        "rtr": rtr,
        "trend_bin": trend_bin(trend["delta"]) if trend is not None else None,
        "projection_hours": finish * spec.cap_hours if finish is not None else None,
        "chance_on_time": chance,
        "call": call,
        "too_early": trend is None,
        # Added keys: the rest of what the prototype computes for the newest report.
        "work": latest[0] if latest is not None else None,
        "clock": last.active_hours / spec.cap_hours,
        "finished": lanes_finished,
        "total": lanes_total,
        "trend": trend_out,
        "stalled": stalled,
        # The card's display verdict: contract/api.md 6.5 and 6.6, decision D1 included.
        "mode": mode,
        "color": color,
        "reason": reason,
    }


def render(spec: Spec) -> str:
    """One fixture as JSON text: the frozen key order, one line per sample."""
    reports = reports_of(spec)
    expected = expected_of(spec, reports)
    sample_lines = [
        "    "
        + json.dumps(
            {
                "at_hours": r.at_hours,
                "active_hours": r.active_hours,
                **({"cap_hours": r.cap_hours} if r.cap_hours != spec.cap_hours else {}),
                "lanes": r.lanes,
            },
            separators=(", ", ": "),
        )
        for r in reports
    ]
    expected_lines = [f"    {json.dumps(k)}: {json.dumps(v)}" for k, v in expected.items()]
    return "\n".join(
        [
            "{",
            f'  "name": {json.dumps(spec.name)},',
            f'  "description": {json.dumps(spec.description)},',
            f'  "cap_hours": {json.dumps(spec.cap_hours)},',
            '  "samples": [',
            ",\n".join(sample_lines),
            "  ],",
            '  "expected": {',
            ",\n".join(expected_lines),
            "  }",
            "}",
            "",
        ],
    )


# The mock's eight scenarios (mocks/index.html ORDER), one representative project each, with the
# exact inputs mocks/tools/make-scenarios.py gives that project. Then the four edge cases.
FGA_T04 = (4.0, 7, (0, 0, 1, 1, 1, 2, 2, 3, 3, 4, 4))
# One series that three of the edge fixtures read against their own cap and number of stories.
TWO_LANDED = (0, 0, 0, 0, 1, 1, 1, 1, 1, 2, 2, 2, 2)
SPECS: tuple[Spec, ...] = (
    Spec(
        "afternoon",
        "Mock 'A typical afternoon', project mobile-onboarding: 9 stories, 3 done after 2h10m of a 3h cap.",
        3.0,
        9,
        (0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3, 3),
    ),
    Spec(
        "allgreen",
        "Mock 'All green', project FGA T04: 7 stories, 4 done after 1h50m of a 4h cap.",
        *FGA_T04,
    ),
    Spec(
        "keyboard",
        "Mock 'Go to keyboard', project localswim v2: one card has sat in Needs Terry for the last two reports.",
        2.5,
        6,
        (0, 1, 1, 2, 2, 3, 3, 3, 4),
        held_from=7,
    ),
    Spec(
        "silent",
        "Mock 'One agent silent', project mobile-onboarding: its agent's last report, 32 minutes before now.",
        3.0,
        9,
        (0, 0, 1, 1, 2, 2, 3, 3, 4),
    ),
    Spec(
        "morning",
        "Mock 'Early morning', project FGA T05: one story done 30 minutes into a 4h cap.",
        4.0,
        7,
        (0, 1, 1),
    ),
    Spec(
        "stale",
        "Mock 'Feed went stale' (the afternoon, 35 minutes later), project docs-site: 4 of 6 done, no lane moved in the last 30 minutes.",
        3.0,
        6,
        (0, 1, 1, 2, 2, 3, 3, 3, 4, 4, 4, 4),
    ),
    Spec(
        "offline",
        "Mock 'Board unreachable' (the afternoon, last data held), project search-index: 1 of 5 done, one card waiting on Terry.",
        2.0,
        5,
        (0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1),
        held_from=8,
    ),
    Spec(
        "alldone",
        "Mock 'All done', project FGA T04: all 7 stories finished at 1h20m of a 4h cap.",
        4.0,
        7,
        (0, 1, 2, 3, 4, 5, 6, 7),
    ),
    Spec(
        "one-story",
        "A one-story milestone, still in progress after 2h10m of a 4h cap: RTR is 0 and the chance is a coin "
        "toss, but by decision D1 the card is green while under budget.",
        4.0,
        1,
        (0,) * 13,
    ),
    Spec(
        "zero-progress",
        "Six stories and none finished after 2h10m of a 4h cap.",
        4.0,
        6,
        (0,) * 13,
    ),
    Spec(
        "over-cap",
        "A 2h cap overrun: 4 of 5 stories done after 2h50m of active time.",
        2.0,
        5,
        (0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 4),
    ),
    # MVP-09 MUST replay this fixture with the first report at 22:40:00 UTC, set through the
    # Swimcoach-Test-Now header (contract/api.md section 9), so the series crosses 00:00 UTC at
    # at_hours 1.3333. A Worker's clock is UTC and the contract has no local time, so naming the instant
    # is what keeps an implementation that wrongly cuts at UTC midnight from passing. MVP-09 SHOULD
    # replay it a second time with the first report at 22:40 in the phone's time zone.
    Spec(
        "midnight-rollover",
        "First report at 22:40 UTC, last at 00:20 UTC: the series crosses 00:00 UTC at at_hours 1.3333 "
        "and the trend MUST use the samples from before it.",
        4.0,
        7,
        (0, 1, 1, 1, 2, 2, 3, 3, 3, 4, 4),
    ),
    # Active work only (Terry, 2026-12-15). `paused` and `resumed` are `allgreen` with a pause in it.
    Spec(
        "paused",
        "The allgreen series, then a three-hour pause with a report every 10 minutes: every expected value "
        "MUST equal allgreen's.",
        *FGA_T04,
        pause_after=10,
    ),
    Spec(
        "resumed",
        "The allgreen series, the same three-hour pause, then 10 more minutes of work: still green, not stalled.",
        4.0,
        7,
        (*FGA_T04[2], 4),
        pause_after=10,
    ),
    Spec(
        "pause-in-look-back",
        "A pause exactly one active hour back, with a card finished halfway through it: the trend compares with "
        "the pause's first report.",
        4.0,
        7,
        (0, 1, 1, 2, 2, 3, 4, 4, 4, 5, 5, 5),
        pause_after=5,
        pause_moves=1,
    ),
    Spec(
        "raised-cap",
        "The cap goes from 2h to 4h for the last two reports: every sample is read against 4h.",
        4.0,
        7,
        (0, 0, 1, 1, 2, 2, 3, 3, 4, 4),
        first_cap=2.0,
        raised_from=8,
    ),
    Spec(
        "restarted",
        "The active hours start again after 2h: the trend reads nothing from before that, so it is too early to call.",
        2.0,
        6,
        (0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4),
        restart_at=12,
    ),
    Spec(
        "only-terry-left",
        "Five of six stories are finished and the last one waits on Terry: nothing is left to count, and the card "
        "is red, not done.",
        3.0,
        6,
        (0, 1, 1, 2, 3, 3, 4, 5, 5),
        held_from=7,
    ),
    Spec(
        "all-waiting",
        "All four stories wait on Terry from the last report on, none finished: no RTR and no sample for it, and "
        "the trend still reads the samples before.",
        3.0,
        4,
        (0, 0, 0, 0, 0, 0, 0, 0, 0),
        held_from=8,
        held=4,
    ),
    # The verdicts and cutoffs no series above reaches (localswim #0094). Each edge fixture sits close to
    # one cutoff, so a wrong cutoff fails, and never on it. README.md's "Cutoffs" table pairs them up.
    Spec(
        "small-at-cap",
        "Two stories, one done, at exactly 2h of a 2h cap: not over budget yet, and too early to call does "
        "not apply.",
        2.0,
        2,
        (0, 0, 1, 1),
        hours=(0.5, 1.0, 1.5, 2.0),
    ),
    Spec(
        "small-over-cap",
        "Two stories, one done, at 2.01h of a 2h cap: over budget, and the running-late call does not apply.",
        2.0,
        2,
        (0, 0, 0, 1, 1),
        hours=(0.5, 1.0, 1.25, 1.5, 2.01),
    ),
    Spec(
        "stalled",
        "Three of six stories landed together, then 50 minutes of work with no move, early in an 8h cap: "
        "stalled, while the call is on time.",
        8.0,
        6,
        (0, 0, 0, 0, 0, 3, 3, 3, 3, 3, 3),
    ),
    Spec(
        "stalled-toss-up",
        "One of six stories landed, then 50 minutes of work with no move: both stalled and a toss-up, and stalled "
        "wins.",
        6.0,
        6,
        (0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1),
    ),
    Spec(
        "stalled-too-early",
        "Nothing has moved in the first hour of an 8h cap: both stalled and too early to call, and stalled wins.",
        8.0,
        6,
        (0,) * 6,
    ),
    Spec(
        "chance-under-30",
        "The chance on time is just under 30%: running late.",
        4.0,
        6,
        TWO_LANDED,
    ),
    Spec(
        "chance-over-30",
        "The chance on time is just over 30%: a toss-up.",
        3.5,
        5,
        TWO_LANDED,
    ),
    Spec(
        "chance-under-70",
        "The chance on time is just under 70%: still a toss-up.",
        6.0,
        5,
        (0, 0, 0, 1, 1, 1, 1, 1, 2, 2, 2, 2),
    ),
    Spec(
        "trend-just-up",
        "RTR rose by just over 0.05 in the look-back: up, not flat.",
        4.0,
        5,
        TWO_LANDED,
    ),
    Spec(
        "trend-almost-sharp-up",
        "RTR rose by just under 0.20 in the look-back: up, not sharp up.",
        6.0,
        7,
        (0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 2, 3, 3, 3, 3, 4, 5, 5, 5, 5),
    ),
    Spec(
        "trend-almost-down",
        "RTR fell by just under 0.05 in the look-back: flat, not down.",
        3.0,
        7,
        (0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2),
    ),
    Spec(
        "trend-just-down",
        "RTR fell by just over 0.05 in the look-back: down, not flat.",
        5.0,
        7,
        (0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 2, 3, 3, 3, 3),
    ),
    Spec(
        "trend-almost-sharp-down",
        "RTR fell by just under 0.20 in the look-back: down, not sharp down.",
        3.0,
        5,
        (0, 0, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3),
    ),
    Spec(
        "block-under-15",
        "1h of a 7h cap, 14.3% of it, with history and samples enough: too early to call on the block used alone.",
        7.0,
        6,
        (0, 0, 1, 1, 2, 2),
    ),
    Spec(
        "block-over-15",
        "1h of a 6.5h cap, 15.4% of it: the block-under-15 series, and no longer too early to call.",
        6.5,
        6,
        (0, 0, 1, 1, 2, 2),
    ),
    Spec(
        "three-samples",
        "Five reports, but only three from the comparison sample on: too early to call on the samples alone.",
        4.0,
        6,
        (0, 1, 1, 2, 3),
        hours=(0.25, 0.5, 1.0, 1.5, 2.0),
    ),
    Spec(
        "four-samples",
        "The three-samples series with one more report, so four from the comparison sample on: no longer too early "
        "to call.",
        4.0,
        6,
        (0, 1, 1, 2, 2, 3),
        hours=(0.25, 0.5, 1.0, 1.5, 1.7, 2.0),
    ),
    Spec(
        "history-under-45",
        "The oldest of six samples is 44.4 active minutes old, with block used enough: too early to call on the "
        "history alone.",
        4.0,
        6,
        (0, 1, 1, 2, 2, 3),
        hours=(0.5, 0.7, 0.9, 1.0, 1.1, 1.24),
    ),
    Spec(
        "history-over-45",
        "The history-under-45 series with its last report 1.8 active minutes later, so the oldest sample is 46.2 "
        "minutes old: no longer too early to call.",
        4.0,
        6,
        (0, 1, 1, 2, 2, 3),
        hours=(0.5, 0.7, 0.9, 1.0, 1.1, 1.27),
    ),
    # The closest sample to 60 minutes is under 45 here, so the order of the two rules shows (localswim #0098).
    Spec(
        "closest-under-45",
        "No sample from 44 to 79 active minutes back: the one 43.8 minutes back is closest to 60, but it is under "
        "45, so the trend compares with the one 79.8 minutes back.",
        4.0,
        8,
        (0, 1, 4, 4, 4, 5),
        hours=(0.5, 0.67, 1.27, 1.5, 1.75, 2.0),
    ),
)


def check_pause() -> None:
    """Refuse to write `paused` unless its pause changed nothing (Terry: "because I took a nap")."""
    by_name = {spec.name: spec for spec in SPECS}
    green, paused = (expected_of(by_name[name], reports_of(by_name[name])) for name in ("allgreen", "paused"))
    if green != paused:
        sys.exit("paused: the pause changed an expected value")


def main(argv: list[str]) -> int:
    """Write every fixture, or with --check report which files differ and exit 1."""
    check = "--check" in argv[1:]
    stale: list[str] = []
    check_pause()
    OUT.mkdir(parents=True, exist_ok=True)
    for spec in SPECS:
        path = OUT / f"{spec.name}.json"
        text = render(spec)
        current = path.read_text(encoding="utf-8") if path.exists() else None
        if current == text:
            continue
        if check:
            stale.append(path.name)
            continue
        with path.open("w", encoding="utf-8", newline="\n") as fh:
            fh.write(text)
        print(f"Wrote {path.relative_to(ROOT)}")
    if stale:
        print("Out of date: " + ", ".join(stale))
        return 1
    print(f"{len(SPECS)} fixtures {'checked' if check else 'current'}")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
