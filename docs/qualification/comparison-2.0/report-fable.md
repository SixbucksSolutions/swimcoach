# swimcoach 1.0 and 2.0 compared: the Fable comparer's report

> Written 2026-12-18 at 5:34pm EST by Fable 5.2 for localswim #0141. 1.0 was read at tag `v1.0.0`, 2.0 at `535064f`
> (main after turn 6). Nothing was changed in either repository. Paths under `v1/` are 1.0's, under `v2/` 2.0's.

## The four answers

1. **Is 2.0's code cleaner than 1.0's? A little cleaner.**
2. **Was anything bolted on to 2.0? A little.**
3. **Were the specs clear and unchanged from the start? Mostly.**
4. **What did 2.0 do worse than 1.0?** Fourteen places, listed in section 4. The largest: no linter, bigger and more
   complex functions, and about a fifth more code.

## The counts

Counted with lizard 1.26.1 over product code only: 1.0's `src/`, `public/js/`, `cli/`; 2.0's `server/`, `shared/`,
`page/`, `command/`. Tests, test support, tools, spikes and generated type files were left out.

| | 1.0 | 2.0 |
| --- | --- | --- |
| Lines of code (no comments, no blanks) | 4,691 | 5,698 |
| Of those, the page's scripts | 2,137 | 3,396 |
| Functions | 413 | 546 |
| Average complexity | 2.8 | 2.7 |
| Highest complexity | 14 (`v1/src/ingest/name.ts:10`) | 29 (`v2/server/access/check.ts:108`) |
| Functions with complexity over 10 | 4 | 12 |
| Longest function, in lines | 48 | 89 (`v2/server/store/board-store.ts:149`) |
| CSS lines | 882 | 1,076 |
| Rules switched off in product code | 16, each with its reason (9 in scripts, 7 in CSS) | 0, because no linter is installed |
| Type casts in product code (`as`, a rough count by grep) | About 10 | About 110, of them 9 `as unknown as` |
| Runtime dependencies | 2 (`jose`, `commander`) | 3 (`jose`, `commander`, `preact`) |
| First review's debts (1.0's readers had seen hints) | Opus 19, Fable 19; no serious | Not applicable |
| Second review's debts (same brief for both) | Opus 13 (0 serious, 6 moderate); Fable 16 (0 serious, 10 moderate) | Opus 15 (1 serious, 5 moderate); Fable 18 (1 serious, 11 moderate) |
| Of 2.0's, at `535064f` | | Opus: 11 fixed, 3 partly, 1 open. Fable: 11 fixed, 5 partly, 2 open. The serious one is fixed |

Both versions got the grade "Mostly clean" from both reviewers. 2.0's review read `6115842`, before turn 6; the last row
is my own check of each debt against `535064f`.

## 1. Cleaner: a little

**What 2.0 does better.** These are 1.0's moderate debts, and 2.0's design does not have them:

- **One contract for all three programs.** 2.0's server, page and command import `v2/shared/contract.ts`. 1.0's page
  writes the API's path itself (`v1/public/js/poll.js:29`), folds names with its own copy of a function the server has
  twice (`v1/src/routes/state.ts:17`, `v1/src/board/store.ts:97`, `v1/public/js/state.js:140`), and the five lanes are
  written by hand in 11 files. In 2.0 the lanes come from `v2/shared/lanes.ts`.
- **A store that can change.** 2.0 has numbered migrations in one transaction (`v2/server/store/migrations.ts`). 1.0
  has one migration for one change, and still writes two columns it never reads (`v1/src/board/store.ts:21-22`,
  `258-259`).
- **No traces of how it was built in the server.** 1.0's product code names its planning cards and "frozen"
  interfaces 47 times, and keeps two unused parameters for them (`v1/src/routes/stop.ts:14`,
  `v1/src/metrics/core.ts:270`).
- **Page state has owners.** 1.0's page keeps about 20 module-level variables and five weak maps and sets that other
  modules reach into (`v1/public/js/area.js:30-39`, `poll.js:50-55`). 2.0's parts are made by functions and talk through
  `api.ts` files; decisions sit in pure, tested modules (`v2/page/frame/poll.ts`, `fade.ts`, `breath.ts`).

**Why only a little.** 2.0 is 21% more code, its page 59% more. It has three times as many functions over complexity
10, and the highest in either version. It has no linter at all, where 1.0 passes one with every rule on. Section 4
lists the rest. The same two reviewers gave both the same grade and a similar number of debts.

## 2. Bolted on: a little

- **`refitAtRest`** (`v2/page/overview/overview.tsx:301-328`, turn 6, #0150): after a glide it waits for the
  animations to end and fits a second time, because the first fit can land a frame early.
- **The `sc2_` table names and the rule about foreign tables** (`v2/server/store/board-store.ts:8-15`, #0137): added
  after a deploy showed another version's code making tables in 2.0's object.
- **`v2/dev/webkit-slot.sh`**: a host-wide lock so browser runs take turns, because the motion cases fail under load.
  2.0's review named it (Fable 11); it is still there.
- **A second copy of the verdict rule** in the page (`v2/page/project/model.ts:41-71`), kept by a comment that cites
  the review rather than removed.

Turn 6's other fixes were not bolted on. Migrations, shared lanes, the shared page-file list and the frame's split were
each done as design changes, and they removed more hand-written copies than they added.

## 3. Specs: mostly

**Unchanged: yes.** `contract/` and `acceptance/` were touched by no commit after the one that copied them (`3624d2a`), and CI
compares them with 1.0 on every push (`v2/ci/check-baseline.sh`). Four differences are allowed, all recorded in
`v2/BASELINE.md`: `api.md`, the fixtures' README and the state schema say the math as formulas instead of pointing at
the prototype (patches 1 to 3, no value changed), and the notices file adds Preact (patch 4). The epic, #0115, records
no other change.

**Clear: not everywhere.** `docs/planning/2.0-questions.md` records ten places where the specs did not say and the
running 1.0 had to be watched: how `trend.minutes` rounds a half (5); the order of the chance's edge cases (14); which
clock the 15% gate reads (15); a name with a lone surrogate (16); UX-114's case passing a wrongly painted dot (17); the
words of a `500` (19); page-file paths answering `405` or `404` (20); the departed notice's fade (22); a click in the
status line's gap (27); and UX-154's cases failing at a real address on both versions (26). None was settled by
changing a spec; each waits for Terry.

## 4. What 2.0 did worse than 1.0

1. **No linter.** 1.0 runs biome with every rule on and 16 written exceptions. 2.0 has no lint or format config, and
   one ignore comment for a linter it does not have (`v2/server/worker/handle.test.ts:325`).
2. **The report's decision is not a pure function.** 1.0 decides in `planReport` (`v1/src/ingest/plan.ts:78-130`,
   no storage), and the store only writes. 2.0 decides inside the SQL transaction (`v2/server/store/board-store.ts:149-244`).
3. **More complex functions**: 29, 19, 17, 17, 15 at the top against 14, 13, 13, 12.
4. **More code for the same behavior**: 5,698 lines against 4,691.
5. **About ten times the type casts** (count above).
6. **One more runtime dependency**, Preact, shipped to the browser.
7. **The frame is one 480-line closure** over 20 variables (`v2/page/frame/frame.tsx:101-584`); 1.0's largest page
   module is 417 lines of separate functions.
8. **No test draws the page's components.** No 2.0 unit test imports a `.tsx` file; 10 of 1.0's page tests run
   against a DOM.
9. **The command hides the secret in one function only** (`v2/command/send.ts:30-31`); its catch-all prints an
   error's words unhidden (`v2/command/run.ts:34`). 1.0 passes every line through one `#clean` (`v1/cli/main.ts:48`).
10. **The state read asks for samples once per milestone** (`v2/server/store/board-store.ts:267-269`); 1.0 reads
    them in one query (`v1/src/board/store.ts:208-219`).
11. **No way back after a migration.** 1.0's migration keeps the old columns so the previous build still runs
    (`v1/src/board/migrate.ts:4-7`). 2.0's says nothing about rolling back.
12. **The notices file is wrong for 2.0**: it names a `jose` path and license folders 2.0 does not have
    (`v2/THIRD-PARTY-NOTICES.md:18`, `21`, `58`). The epic noted it for turn 6; it was not done.
13. **Throwaway code is still in the tree**: `v2/spikes/`, and the `swimcoach-test` environment only a spike uses
    (`v2/wrangler.jsonc:48`).
14. **Two ways to redraw** in one page: a class with `forceUpdate` (`v2/page/alerts/alerts.tsx:169`) and hooks
    (`v2/page/departed/departures.tsx:149`). 1.0 has one.

## What I could not judge

Whether a lane or a pushed update is now easier in 2.0 than its review said: turn 6 changed the code those answers
read, and no review has read `535064f`. Test line counts (1.0 about 11,400, 2.0 about 9,400) say little by themselves.
