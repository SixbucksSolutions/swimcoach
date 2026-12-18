# Debts in swimcoach 2.0 at `535064f`, for 2.0's builders

RFC 2119 keywords; the capitals are load-bearing.

> **Written 2026-12-18 at 5:01pm EST by the Opus comparer (localswim #0141), Opus 5.5/high.** This file is about 2.0's
> code alone. It MUST be read as a list of debts in `SixbucksSolutions/swimcoach-2` at `535064f`, the commit that
> ends turn 6. Ratings use the code review brief's scale: serious, moderate, minor.

**No serious debt was found.** Both serious debts of 2.0's code review (the store's tables could not change) are fixed
at this commit by `server/store/migrations.ts`. What follows is every debt found, heaviest first. Each was checked at the
file and line named.

## Moderate

| # | Where | What is wrong | What it costs |
| --- | --- | --- | --- |
| 1 | `server/worker/handle.ts:282-285`; `server/access/check.ts:50-52`; `docs/design.md:556-557` | **A refused sign-in's reason is thrown away.** The access check returns `{ ok: false, why }`, and the design says the reason "is for tests and logs", but the pipeline answers `401` and never logs `why`. The only `console` call in the server is the one for a `500` (`handle.ts:319`). | When every request gets `401` after a deploy (a wrong AUD tag, a key fetch that fails, a clock that is off), the Worker's log says nothing about which check failed. The 401 body MUST NOT say it, so the log is the only place. |
| 2 | `server/store/migrations.ts:17-18`, `21-24`, `92-96` | **A rollback past any migration stops the board, even one built to be rolled back over.** Lines 21-22 ask a migration to keep the previous build's queries working (add a column with a default, never drop one), and that is exactly what makes a rollback safe. But lines 92-96 make the previous build refuse to open any board whose version is newer than it knows, so a rolled-back build throws on every open, and `state` answers `500` until the newer build is back. | The likeliest schema change, a new lane, is additive. After it, a rollback for any other reason takes the board down. A build could instead refuse only versions it is told it cannot read (a "readable by" version kept beside the version). |
| 3 | `page/project/model.ts:42-75` against `server/metrics/state.ts:30-60` | **The verdict table is written twice, and nothing ties the copies.** `redCall` walks the rows of `verdict` again, in its own order of tests. The comment says the copy "is forced by the wire format and stays". The need to work out the call on the page is forced; the copy is not. Every input `verdict` reads is in the state body the page holds (`stale`, `stalled`, `mode`, `metrics.call`, `metrics.too_early`, `active_hours`, `cap_hours`), so `verdict` could live in `shared/` and the page call it with `needs_me: null`. No test compares the two today. | A reordered or new row changes a red display's hero on the server's side only, with every test green. |
| 4 | `page/frame/frame.tsx:101-584`, its state at `126-148` | **The frame is one 484-line closure over about twenty mutable variables, and has no unit test of its own.** Turn 6 moved its decisions into tested pure modules (`breath.ts`, `fade.ts`, `poll.ts`, `device.ts`, `strip.ts`), which helps. What is left is the order in which those decisions are applied to the shared state: the held draw, the reveal, the glide's promise, the timers. Only the browser suite checks it. | Any change to the poll lands here, push in 2.1 above all, and can be checked only by the browser suite. |
| 5 | `THIRD-PARTY-NOTICES.md:16-23`, `54-61`; `package.json:20-24`; `third_party/` | **The notices describe a build that is not this one.** They give `jose` as 6.2.17 (`package.json` pins 6.3.1), name source paths and a package file that do not exist in this repository, and link full license texts at `third_party/jose/` and `third_party/commander/`, which do not exist (`third_party/` holds `inter` and `preact`). The file is a baseline copy, so `ci/check-baseline.sh` refuses any fix that is not an allowed patch in `BASELINE.md`. Epic #0115's comment of 2026-12-17 says it MUST match what 2.0 ships before 2.0 ships. | A license notice that is wrong for what is shipped, and a release blocker that is not yet on a card of its own. |
| 6 | `docs/design.md`, 18 blocks that open `// <path> — face`; `page/alerts/api.ts:1`, `page/awake/api.ts:1`, `page/departed/api.ts:1`, `page/project/api.ts:1` | **Every part's face is written twice, as a "frozen" block in the design and as the part's `api.ts`, and nothing compares them.** Turn 6's commits show the cost: each face change needed an edit of `design.md` and the architect's word (`04331b2`, `ca50005`, `6dfa09b`). `tools/design-map/check.ts` checks the map of the contract, not the faces. The faces' headers still record which card stubbed and which built them ("A stub by T02-S06; built by T03-S05"). | A face change is two edits and a sign-off, and a reader has to be told which copy rules when they differ. The build process that needed frozen faces (many cards at once) is over. |
| 7 | `dev/webkit-slot.sh:6-12` | **Browser runs on a development host take turns through a lock, because "the motion cases fail when the processors are busy".** | Tests that fail under load fail when nothing is wrong, and every new contributor has to be told to use the wrapper. |

## Minor

| # | Where | What is wrong |
| --- | --- | --- |
| 8 | `page/overview/overview.tsx:300-322` | **A timing patch.** `refitAtRest` waits for the section's running animations to finish and refits once more, because the `ResizeObserver` on `#pages` stops firing a frame before the padding glide ends (localswim #0150). It works, but the overview now depends on the motion's animation life cycle, and the next change to the glide has to know it. |
| 9 | `page/overview/overview.tsx:201-205` | The overview finds its own section as `pages.firstElementChild`, a fact about the frame's strip that `OverviewStrip` does not carry. |
| 10 | `page/frame/strip.ts:16-18`; `page/departed/model.ts:64-66`; `page/kit/words.ts:69` | A milestone's title is still built in `strip.ts` by hand, beside the kit's `titleOf`; `departed/model.ts` keeps a second `titleOf` that wraps the kit's. |
| 11 | `page/alerts/alerts.tsx:162-178`; `page/departed/departures.tsx:147-150` | Two ways for a part to redraw between polls: a class with `forceUpdate`, and hooks. |
| 12 | `page/overview/overview.tsx:105`, `page/motion/plan.ts:53`; `page/frame/answer.ts:128`, `shared/json.ts:13` | Two `px()` helpers, and `isObject` beside `isRecord`. |
| 13 | `server/access/mutants.test.ts:21-80` | The mutant test finds each rule by its exact tokens in `check.ts` (spacing no longer matters, since turn 6). Renaming a variable such as `issuer` or `nowSeconds` there fails the test when nothing is wrong. |
| 14 | `tsconfig.base.json:7-16`; `page/overview/api.ts:4`; `server/metrics/api.ts:17-19`; `server/worker/handle.test.ts:325` | **No linter, and no unused-code check.** `Device` is imported and unused; `computeMetrics` is called only by tests; a `biome-ignore` comment names a linter this repository does not run. Dead code is found only by reading. |
| 15 | `command/program.ts:144-160` | `SwimcoachCommand` overrides Commander's `unknownOption`, which "its type declarations leave out". If a Commander release renames it, `--url` silently loses its own words; the command suite would catch it, the compiler would not. |
| 16 | `tools/build-page.ts` (162 lines at `6115842`, 276 now); `page/static/index.html` | The page is not bundled (design 4.3), so it makes about 43 requests a load (the architect's list of open questions, item 26). Turn 6 added versioned preloads of 33 modules and pruning of unused modules to the build to win back the round trips. The no-bundler choice now carries a preload list and version stamps in the build. |
| 17 | `spikes/preact-proof/`, `spikes/swap-proof/` | Two finished spikes stay in the tree, one with its own `package.json` and lock file. Neither is in `tsconfig.json`'s references or in CI, so they rot unseen. |
| 18 | `server/store/migrations.ts:19-20`; 32 references to cards and stories in 13 product files | Comments send the reader to cards and to a planning document in another repository. The "why" is right to keep; a reader of this repository alone cannot follow them. |

## Checked and not counted

- **The slot floors `FULL_FLOOR = 101.7` and `HALF_FLOOR = 83.5`** (`page/overview/model.ts:13-15`) are the contract's
  numbers (UX-142, UX-170), not hand measurements of 2.0's own.
- **The page's own aging of the feed** (`page/frame/health.ts`) is allowed by the contract.
- **The lone-surrogate behavior of the store** (`server/store/board-store.ts:17-28`) is a requirement, kept on purpose.
- **The lanes**: every list follows `LANE_KEYS` or is a mapped type the compiler checks
  (`command/program.ts:52-58`), but for `SHOWN` in `page/project/model.ts:275-280`, which is a display choice
  (Completed never shows), and version 1's SQL, which by rule never changes.
