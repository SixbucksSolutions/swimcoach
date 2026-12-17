# Code review of 1.0

RFC 2119 keywords; the capitals are load-bearing.

> **2.0's builders MUST NOT read this file.** It describes 1.0's code (`docs/vision-2.0.md` section 3).  Reviewed
> 2026-12-17 at the tag `v1.0.0` (localswim #0105), with [this brief](code-review-brief.md), by two agents that wrote
> none of the code and worked apart: **Claude Opus 5.5 at high effort** and **Claude Fable 5.2 at medium effort**
> (Terry: "very curious what the two models find"). The 1.0 architect merged the two reports and checked them as "What
> was checked" says.

## The result

| | Opus 5.5/high | Fable 5.2/medium |
| --- | --- | --- |
| How clean | Mostly clean | Mostly clean |
| Debts | 19 | 19 |
| Serious | 0 | 0 |
| Moderate | 7 | 8 |
| Minor | 12 | 11 |
| Bolted on | 3 | 4 |
| Leftover | 5 | 5 |
| Other | 11 | 10 |

**Merged, they found 23 different debts: 14 found by both, 4 by Opus alone and 5 by Fable alone.** None is serious.
Nine are moderate by at least one reviewer, and six of those by both.

**They give the same picture:**

- **The server, the command and the page's core are clean**, and read as one design.
- **The page's motion and fitting code is where it stops being clean.** Its parts share state, reach into each other
  and rest on pixel numbers measured by hand. Most of what was added later is there.

## The debts

Where the reviewers gave different ratings, both are shown.

### Found by both

| # | Debt | Where | Kind | Opus | Fable |
| --- | --- | --- | --- | --- | --- |
| 1 | The five lanes are written out by hand in about ten files, though `LANE_KEYS` exists. Opus added a sixth key to try it: the compiler flagged two places, and two totals would have left the new lane out | `src/metrics/core.ts:155`, `src/board/store.ts:115`, `cli/response.ts:82`, `cli/args.ts:18`, `public/js/state.js:152`, `public/js/format.js:72` | Other | Moderate | Moderate |
| 2 | The order of the verdict rules is kept on the server and again on the page, because the API sends only the winning reason | `src/metrics/verdict.ts:35`, `public/js/words.js:65` | Bolted on | Moderate | Moderate |
| 3 | The database still has its old shape with a migration on top, run at every start. Two columns are written and never read | `src/board/store.ts:21`, `src/board/migrate.ts:24` | Leftover | Moderate | Moderate |
| 4 | Layout numbers measured by hand are kept in both the scripts and the styles. One pair has drifted: 105.7 px against 101.7 px | `public/js/overview.js:20`, `public/css/overview.css:12`, `public/js/device.js:20` | Other | Moderate | Moderate |
| 5 | The warning line's motion, the card motion and the fit cannot be changed apart | `public/js/area.js:25`, `public/js/motion.js:202`, `public/js/overview.js:385` | Bolted on | Moderate | Moderate |
| 6 | The metrics replay tool, built for one decision, stays in the type check and the test run, with a copy of the rules from before: 3,283 lines and 1,096 of tests | `tools/metrics-replay/` | Leftover | Moderate | Moderate |
| 7 | The API date is written in the page and in the server, and nothing in the unit tests ties them | `public/js/poll.js:29`, `src/contract.ts:12` | Other | Minor | Moderate |
| 8 | Getting WebKit onto a CI runner takes a long script, which reads Playwright's printed text | `.github/workflows/ci.yml:47` | Other | Minor | Moderate |
| 9 | "Finished" and "total" are defined more than once | `src/ingest/plan.ts:18`, `src/metrics/core.ts:150` | Other | Minor | Minor |
| 10 | The rule for "the same milestone" is written three times | `src/board/store.ts:97`, `src/routes/state.ts:17`, `public/js/state.js:140` | Other | Minor | Minor |
| 11 | "May it move", the 300 ms phase and the keyboard slot's key are each defined more than once, and "may it move" not alike | `public/js/departed.js:24`, `public/js/health.js:48`, `public/js/motion.js:30` | Other | Minor | Minor |
| 12 | Unused code and parameters, kept for interfaces frozen during the MVP | `src/metrics/core.ts:270`, `src/routes/stop.ts:14`, `public/js/main.js:182`, `public/js/state.js:393` | Leftover | Minor | Minor |
| 13 | Comments name the building process and lines of the old mock. One, about who writes `style`, is wrong | `public/js/morph.js:10`, `src/contract.ts:1`, `public/js/nav.js:2` | Leftover | Minor | Minor |
| 14 | The page tests use a hand copy of the page's markup, which has drifted | `test/page/controller-stand-ins.ts:7` | Other | Minor | Minor |

### Found by one

| # | Debt | Where | Kind | Rating | By |
| --- | --- | --- | --- | --- | --- |
| 15 | The poll interval, the LIVE window and the breath are one rule spread over five files | `public/js/poll.js:143`, `public/js/dom.js:77`, `public/css/base.css:220` | Bolted on | Moderate | Opus |
| 16 | About 100 lines copy Python's arithmetic to the last bit, where the fixtures ask for 1e-9 | `src/metrics/chance.ts:3` | Leftover | Minor | Opus |
| 17 | A test helper writes the ingest rules again instead of calling them | `test/metrics/replay.ts:32` | Other | Minor | Opus |
| 18 | A stand-in for the page answers one exact selector, so rewording it breaks tests | `test/page/fit-stand-ins.ts:102` | Other | Minor | Opus |
| 19 | The page applies a few rules of its own, while its header says it recomputes no verdict | `public/js/state.js:254`, `public/js/state.js:297` | Bolted on | Minor | Fable |
| 20 | Three modules each keep the latest view | `public/js/poll.js:50`, `public/js/main.js:39`, `public/js/nav.js:33` | Other | Minor | Fable |
| 21 | The tablet is a mark on the whole page that a renderer, the styles and the wake lock each read | `public/js/device.js:84`, `public/css/base.css:415` | Bolted on | Minor | Fable |
| 22 | A second, test Worker is configured by hand beside production, and nothing automated uses it | `wrangler.jsonc:40` | Leftover | Minor | Fable |
| 23 | Two writers share the `style` attribute, so the code that updates the page has a special case | `public/js/morph.js:8` | Other | Minor | Fable |

## Three changes, tried in the head

| Change | Opus | Fable |
| --- | --- | --- |
| The server tells the page of a change | Hard | Hard |
| A report gets one more lane | Moderate | Moderate |
| The card shows one more line of text | Moderate | Moderate, and hard if it must show in half slots |

**Why push is hard, in both reports:** a card goes stale or silent with no report arriving, so sending each report on
is not enough. LIVE, the breath, the sign-in check and the check for a retired API date all hang on a poll's answer.
The Board's one alarm is already used for the daily clean-up.

## Worth keeping

Both reports name these:

- Pure functions decide, and one step then stores the result.
- The server and the command share one validator.
- The page checks the whole answer before it draws, and a poll that changes nothing writes nothing.
- Types and lint allow no exceptions without a reason.
- The real Worker runs locally, with no credentials.
- Comments give the reason for a choice.

## What was checked

- **By the architect, in the code:** the two-sided, repeated, leftover and unused claims at the places named above.
  All that were checked are right.
- **Taken from the reports and not repeated:** Opus's trials (the sixth lane, and a changed gate that failed two of
  the replay tool's tests), and its finding that simpler arithmetic stays within 1.3e-12.
- **Neither reviewer read every test file.** Fable read the styles in part; Opus read them in full.

## Limits of this review

- **Both reviewers saw hints they should not have.** Claude Code gave them this repository's `AGENTS.md` and recent
  commit subjects by itself, so both knew a cleaner 2.0 was hoped for. Both said so without being asked, and say no
  finding rests on it. The brief now says how to prevent it.
- **The black-box suites were outside the brief**, so this says nothing about them. One of their cases, UX-188, failed
  once in CI the same day on this code (run 50136597503), most likely because it depends on catching a movement part
  way.
