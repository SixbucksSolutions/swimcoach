# swimcoach 1.0 against 2.0: the Opus comparer's report (localswim #0141)

> **Written 2026-12-18 at 5:01pm EST by Opus 5.5/high**, which wrote and reviewed neither code base. It compares 1.0 at
> `v1.0.0` (`0fde5db8148e`) with 2.0 at `535064f`, the end of turn 6, as the comparison brief asks, and answers
> Terry's sentence of 2026-12-17 part by part.

## The four answers

| # | Question | Answer |
| --- | --- | --- |
| 1 | Is 2.0's code cleaner than 1.0's? | **A little cleaner** |
| 2 | Was anything bolted on to 2.0? | **A little** |
| 3 | Were the specs clear, and unchanged from the start? | **Mostly**: unchanged, yes; clear, not everywhere |
| 4 | What did 2.0 do worse than 1.0? | Nine things, below. "Nothing" would be wrong |

So Terry's sentence holds in part. The specs held still. Little got bolted on. But 2.0 is not *much* cleaner: before
turn 6 its reviewers found it no cleaner than 1.0, and turn 6's fixes bring it to a little cleaner.

## 1. Cleaner: a little

- **The four reviews give both versions the same grade, "mostly clean"** (the counts table, below). In 1.0's second
  review, made without hints, neither reviewer found a serious debt. In 2.0's review, at `6115842` before turn 6, each
  found one (the store's tables could not change, `board-store.ts:7` then), plus as many or more moderate debts (Opus 5
  against 6, Fable 11 against 10). **Before turn 6, 2.0 was not cleaner by its reviews.**
- **Turn 6 fixed most of it.** Of the 33 debts in 2.0's review, at `535064f` 21 are fixed, 9 partly fixed and 3 open
  (the counts table). I find no serious debt left, and 7 moderate ones (`findings-2.0.md`).
- **Where 2.0 is cleaner, in code:**
  - The lanes are named once: `shared/lanes.ts:10-17` and `LANE_KEYS` everywhere. 1.0 sums by hand
    (`src/metrics/core.ts:155-163`), the debt all four 1.0 reports name first.
  - The page reads the API path from `shared/contract.ts` (`page/frame/frame.tsx:12`). 1.0's page writes its own
    literal (`public/js/poll.js:29`).
  - There is one schema with versioned migrations (`server/store/migrations.ts`). 1.0 keeps old tables with a
    migration run at every start and two dead columns (`src/board/store.ts:21-23`).
  - The build holds no finished research tool. 1.0's `tools/metrics-replay` is 3,283 lines of code and 1,096 of tests, by
    its first review, type-checked and tested on every run (`package.json:11`).
  - The error and status tables are checked by the compiler (`server/worker/handle.ts:41-70`).
  - Every edge is a port: `Sql`, `CommandIo`, `Deps`, `PageApi`.
- **Where 2.0 is the same:**
  - The page walks the verdict table again (`page/project/model.ts:51-75`; 1.0's `public/js/words.js:65-88`).
  - The motion and fitting corner of the page is the least clean part in both versions.
  - Both keep the build's scaffolding: frozen faces in `docs/design.md` and "A stub by T02-S06" headers, where 1.0
    has "frozen by the Lead for MVP T2".
  - The slot floors 101.7 and 83.5 sit in both, but they are the contract's numbers (UX-142, UX-170), not 2.0's
    choice.
- **Where 2.0 is worse**, the size, the spread of complexity and the missing linter, is in question 4.

## 2. Bolted on: a little

Six pieces of 2.0 were added after its design, to meet something the design had not foreseen:

1. **Table names that start with `sc2_`, and the deploy-window rules** (turn 4, #0137; `board-store.ts:12-15`). For a
   moment after a deploy, 1.0's class made tables in 2.0's object. This is open questions items 21 and 23.
2. **Versioned migrations** (turn 6, #0145, `migrations.ts`). The design had said "nothing migrates the board". The
   fix is well built, but its refusal of a newer board makes any rollback past a migration stop the board
   (findings 2).
3. **A wait for the glide to end before the last refit** (turn 6, #0150, `overview.tsx:300-322`). This is a timing
   patch.
4. **Versioned preloads and pruning in the build** (turn 6, #0146). `tools/build-page.ts` grew from 162 lines to 276
   to win back the round trips of a page that is not bundled (item 26).
5. **The h1 takes a click home** (turn 6, #0147, item 27). This was a missed behavior.
6. **The bell and the clock hand, fitted to 1.0's renders pixel by pixel** (#0147, #0149). This is data, not
   structure.

**The rest of turn 6 took bolt-ons out rather than adding them.** The overview now installs itself
(`04331b2`): it had kept a lazy controller in a `WeakMap`, built inside its first render. The frame's decisions moved
into tested modules. Each of these now has one place: the words, the contract's lists, the page's file paths. Turn 5
had already removed the claims machinery. Turn 6 changed 1,567 lines of product code and took out 920. The counted
lines went from 5,433 to 5,698, and the average complexity from 2.8 to 2.7.

## 3. Specs: mostly

- **Unchanged: yes.**
  - In `swimcoach-2`, the copies of the contract, the suites, the design and the documents changed only in
    `3624d2a` and `1ea6a37`, the first two commits. CI's `ci/check-baseline.sh` holds them to 1.0 at the baseline
    `9c1e073`, with four allowed patches (`BASELINE.md`). Three of those patches are wording, made because the
    prototype stayed behind. The fourth adds Preact's notice.
  - In 1.0, nothing under `contract/`, `acceptance/` or those documents changed after `9c1e073`.
  - Epic #0115's six comments record no spec change.
  - Before the starting line, between `v1.0.0` and the baseline, one browser case changed (UX-188, `b98084a`, PR
    126), and `concept.md` took three of Terry's decisions. Item 8 records both.
- **Clear: not everywhere.** In 1.0's `docs/planning/2.0-questions.md`, the documents were silent or contradicted
  the running 1.0 in these places, each settled by watching 1.0:
  - Item 4: the math was defined only by the prototype's code.
  - Item 5: the rounding of a half minute.
  - Item 14: the order of the chance's two edge cases.
  - Item 15: which clock the 15% gate reads.
  - Item 16: the lone surrogate; the contract says "stored spelling" and 1.0 does otherwise.
  - Item 17: UX-114's case is too weak to catch a wrong color.
  - Item 19: the words of a `500`.
  - Item 20: a `405` against a `404` on page-file paths.
  - Item 22: the departed notice's fade, which nothing documents.
  - Item 25: where measuring the running page ends.
  - Item 26: UX-154's time budget at a real address.
  - Item 27: a click in the status line's gap, which no case checks.

  None changed the contract. Several wait on Terry.

## 4. What 2.0 did worse than 1.0

1. **More code.** 5,698 counted lines against 4,691 (+21%), 546 functions against 413, and 915 lines of CSS against
   829.
2. **Complexity is more concentrated.** The highest is 29 (`server/access/check.ts:108`, the access check's `run`)
   against 14. Twelve functions score over 10 against four. The longest function is 89 lines (`BoardStore.#report`)
   against 48. The frame is one closure that spans 484 lines (`frame.tsx:101-584`).
3. **No linter.** 1.0 runs Biome with every rule on and fails even on infos (`package.json` `lint`,
   `scripts/biome-no-infos.mjs`). 2.0 has the type checker only, with no unused-code check. An unused import, an
   export used only by tests, and a stray `biome-ignore` comment survive (findings 14).
4. **A refused sign-in is not logged.** 1.0 logs which Access check failed (`src/index.ts:59-62`). 2.0 drops the
   reason (`handle.ts:282-285`, findings 1).
5. **Rollback.** 1.0's migration keeps the previous Worker runnable on the new tables, and tests it
   (`src/board/migrate.ts:4-7`). 2.0 refuses a board newer than it knows, so a rollback past any migration stops the
   board (`migrations.ts:92-96`).
6. **About 43 requests a page load against 20** (item 26), nearer the edge of UX-154 at a real address. Turn 6 cut a
   reload to about 980 ms from 1,572 ms, at 300 ms a response.
7. **One visible difference besides `--version`.** A non-`GET` to 2.0's nested script and font paths gets `405` where
   1.0 says `404` (item 20, design 2.6). It is allowed by `api.md` 3, and it is Terry's call.
8. **The third-party notices are 1.0's**, with its `jose` version, paths and license links, which 2.0 does not ship
   (findings 5).
9. **Three runtime dependencies against two.** The third is Preact, by Terry's decision.

Not counted as worse:

- 2.0 has no deploy job yet. The design forbids one before turn 8 (`docs/design.md:1432`), while 1.0 deploys from CI.
- 2.0's development-host lock for WebKit (`dev/webkit-slot.sh`) is about as costly as 1.0's 125 lines of WebKit
  install shell in CI (`.github/workflows/ci.yml:56-181`).

## The counts

**What was counted**, with `lizard` 1.26.1:

- **1.0:** `src/` without `worker-configuration.d.ts`, `public/js/` and `cli/`. This reproduces the vision's numbers
  exactly.
- **2.0:** `server/`, `shared/`, `page/` and `command/`, without `*.test.ts`, `*.test-support.ts` and
  `server/store/durable-proof/`.
- **Left out of both:** `tools/`. The lines counted are code lines, without blanks or comments.

| Measure | 1.0 | 2.0 |
| --- | --- | --- |
| Lines of code | 4,691 | 5,698 (5,433 at `6115842`) |
| Functions | 413 | 546 |
| Average complexity | 2.8 | 2.7 |
| Highest complexity | 14 | 29 |
| Functions over 10 | 4 | 12 |
| Longest function, lines | 48 | 89 |
| Most parameters | 4 | 6 |
| CSS lines, not blank | 829 | 915 |
| Unit test lines, not blank | 9,169 | 6,969 |
| Rules switched off in product code | 9 `biome-ignore` | No linter to switch off; 7 `as unknown as` casts |
| Runtime dependencies | 2 (`jose`, `commander`) | 3 (`jose`, `commander`, `preact`) |

| Review | Opus 5.5/high | Fable 5.2/medium |
| --- | --- | --- |
| 1.0, first (hints seen) | Mostly clean; 19 debts: 0 serious, 7 moderate, 12 minor | Mostly clean; 19: 0, 8, 11 |
| 1.0, second | Mostly clean; 13: 0 serious, 6 moderate, 7 minor | Mostly clean; 16: 0, 10, 6 |
| 2.0, at `6115842` | Mostly clean; 15: 1 serious, 5 moderate, 9 minor | Mostly clean; 18: 1, 11, 6 |
| 2.0's debts at `535064f` | 11 fixed, 3 partly (6, 8, 14), 1 open (15) | 10 fixed, 6 partly (7, 8, 13, 15, 16, 17), 2 open (10, 11) |

## Limits

- **2.0:** I read the server, `shared/` and the command in full, and the page's frame, overview, motion and project
  model in large part. I read every test file only where a debt needed it.
- **1.0:** I read the code only at the lines cited here, and leaned on its two reviews for the rest. Its architect
  had checked the first review's claims.
- **The review copies were not made quite alike** (item 24). 2.0's copy kept a README that calls it a clean room
  rewrite of 1.0, where 1.0's copy had the matching sentence removed. 2.0's copy also left out `contract/` and
  `acceptance/`, which 1.0's copy kept and its reviewers were told to skip. Neither copy said what result anyone
  hoped for. I see nothing here that would tilt the grades.
