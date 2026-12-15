# Metrics replay

Replays every real milestone as its reporter would have reported it, runs the reports through
swimcoach's own metric code, and scores the numbers that code uses. It was built for localswim card
#0085, before the rules it measured went into the server (card #0086). What it found, and the rule it
picks numbers by, are in
[`docs/planning/v0.08-metrics-data.md`](../../docs/planning/v0.08-metrics-data.md).

RFC 2119 keywords; the capitals are load-bearing.

## Rules

- **The data folder MUST be outside this repository,** and nothing in it may be committed: raw board
  data MUST NOT reach this public repository. The programs refuse a folder inside it.
- **The board MUST only be read, and only through `scripts/localswim.sh`.** When it is unreachable,
  `fetch.ts` stops; whoever runs it MUST stop too and say so.
- **Card titles and text MUST NOT be written anywhere,** the data folder included. `fetch.ts` keeps ticket
  numbers, lanes, times and the hour estimate as a number.
- **The metric math MUST be the production code's,** imported from `src/`. A number that is a constant
  there is varied around it, in `numbers.ts`, and at today's numbers the result MUST equal the
  production code's exactly. `pick.ts` checks that on every report and stops when it does not hold.
- **The server's own code MUST do what was decided.** `production.ts` runs every report through `src/` as it
  is now, the ingest included, with nothing from `rules.ts`; `pick.ts` compares its metrics and verdicts with
  the decided rules on every report, stops on any difference, and prints its figures last. A later change of
  the rules in `src/` makes that check fail: the change MUST then bring its own rules here.
- **The figures of 2026-12-15 MUST stay reproducible.** "Today" in the tables is the server as it was before
  API 2026-12-15. `before.ts` keeps that version's ingest for it, and MUST NOT follow a change in `src/`.
- **The scoring rule in the document MUST NOT be changed to suit a result.** A needed change goes under
  "Changes to the rule" there first, and then here.

## Run it, start to finish

It needs Node 26 and `npm ci`, an agentspace host with the board connected, and clones of the other
three projects' public repositories. Run it from the repository's root, with a data folder of your own:

```sh
DATA=/tmp/metrics-replay/data
REPOS=/tmp/metrics-replay/repos
mkdir -p "$REPOS"
for p in agentspace ItineraryWatch MileageDollarTracker; do
  git clone "https://github.com/SixbucksSolutions/$p" "$REPOS/$p"
done

node tools/metrics-replay/fetch.ts --data "$DATA"
node tools/metrics-replay/milestones.ts --data "$DATA" --repos "$REPOS"
node tools/metrics-replay/replay.ts --data "$DATA"
node tools/metrics-replay/reproduce.ts --data "$DATA" > /tmp/metrics-replay/reproduce.txt
node tools/metrics-replay/pick.ts --data "$DATA" > /tmp/metrics-replay/pick.txt
```

`fetch.ts` takes about 30 seconds and each of the others under 15. `fetch.ts` and `milestones.ts` stop at
2026-12-15T20:30:00Z, the first measurement's cutoff, unless `--until` gives another time; both MUST be
given the same one. swimcoach's own milestones come from this repository's `origin/main`.

| Step | Reads | Writes |
| --- | --- | --- |
| `fetch.ts` | The four boards: all cards, archived ones too, and their lane moves | `boards/<project>.json` |
| `milestones.ts` | Every commit on `main` that touched `scripts/milestones.json` | `milestones.json` |
| `replay.ts` | Both | `replay.json`, and `replay-as-first-version.json` |
| `reproduce.ts` | All of them | Findings 1 to 5, published beside recomputed |
| `pick.ts` | The replays | Every candidate's scores, the picks, what qualifies them (`caveats.ts`), what the cards would show, and what `src/` shows now (`production.ts`) |

## How it reads the data

- **A name that was removed from `milestones.json` and added again is two milestones,** because the
  server deletes a milestone's history when it is stopped. Its active hours carry on, because the
  reporter keeps them by name. The first version read it as one milestone and filled the gap in.
- **agentspace's reporter sets the hours back to 0 when a milestone's start changes,** since its commit
  `cca48ad` of 2026-12-02. No other project's reporter does. Under the decided rules a milestone's
  samples from before that are dropped, so that active time runs forward. The server does the same.
- **Reports sent in a pause all share one moment in active time.** They are all kept, as the server
  keeps them, and each counts toward the samples gate.
- **An outcome is read from the board:** `outcome.ts` has that rule and the two earlier ones.
- **Both ends of an arrow's next hour are read against the cap in force at the arrow,** so a raised cap
  does not look like work. "60 active minutes later" is the first report at or past it, and an arrow
  with less than that left is not scored.

## Limits

- **The reporter is assumed to have run without a break.** A laptop asleep would make the real hours
  lower, and the replay cannot see it.
- **A commit's time stands for the moment the reporter read it.** The keeper pulls it a little later.
  Polls are counted from that moment, so a report can be up to a minute off, and an install of a changed
  reporter later than its commit is not seen.
- **localswim says its activity log has a gap at startup.** `fetch.ts` counts moves that do not start
  where the one before ended, and found none on any board.
- **Estimates are read off the cards as they are now,** not as they were when the work started.
- **The data is one person's projects,** nearly all worked by Claude agents, and a project's turns are
  also part of its releases, so the two kinds are not independent.

## Tests

`npm run check` covers the tool: types, lint and `test/`, whose expected values are worked out by hand
in the comments. `npx vitest run --project tools` runs its tests alone.
