# Debts in swimcoach 2.0 at `535064f`

> Written 2026-12-18 at 5:34pm EST by Fable 5.2 for localswim #0141. Every path is in swimcoach-2 at `535064f`. The
> weights are the review brief's: serious, moderate, minor. No serious debt was found.

## Moderate

| # | Where | What is wrong |
| --- | --- | --- |
| 1 | The repository: no lint or format config; `tsconfig.base.json` | No linter and no formatter runs, and the compiler is not asked to report unused names. Nothing but a reader catches dead code, a stray cast or an unused import. Items 14, 15 and 21 below are what that lets through |
| 2 | `server/store/board-store.ts:149-244` | `#report` is 89 lines with complexity 19, and it decides what a report does (api.md 4.4's steps) inside the SQL transaction. The decision cannot be tested without a database, and a change to a rule and a change to a query touch the same function |
| 3 | `server/access/check.ts:108-191` | `run` has complexity 29 in 79 lines: reading the header, verifying, and every claim's rule are one function. Each rule is one more branch in it |
| 4 | `page/frame/frame.tsx:101-584` | `createFrame` is one closure over 20 `let` variables (`:126-148`), and no test drives it. Its decisions were moved to tested modules, but what ties them together (poll, reveal, strip, dots, health) is still checked only by the browser suite |
| 5 | `page/project/model.ts:41-71` against `server/metrics/state.ts:31-60` | The page walks the verdict table a second time. A change to the order of the server's rows changes nothing in the page, and no test compares the two. The comment at `:46-47` accepts it and cites a review; a comment is not a guard |
| 6 | `page/alerts/alerts.tsx:167-183` against `page/departed/departures.tsx:149-150` | Two ways to redraw from outside: a class component with `forceUpdate`, and a hook that counts ticks. A reader has to learn both, and a new part has no rule for which to use |
| 7 | `page/overview/overview.tsx:361-383` | `Overview` writes `drawn`, `halves` and `line` in the enclosing closure while it renders. A render that runs twice, or is dropped, leaves that state wrong, and the motion reads it |
| 8 | `page/overview/overview.tsx:301-328` | `refitAtRest` waits for the section's animations to end and fits again, because the size observer can fire before a glide ends. It is a timing patch: a second fit after the fact, with a filter on which animations count, and no test of its own |
| 9 | `dev/webkit-slot.sh` | Browser runs take turns through a host-wide lock because the motion cases fail when the processors are busy. The tests' dependence on load is the debt; the lock hides it |
| 10 | `THIRD-PARTY-NOTICES.md:18`, `21`, `30`, `43-44`, `58` | The file names `src/access.ts`, and links to `third_party/jose`, `ajv`, `playwright` and `commander`. None of those paths exists here; `third_party/` holds only `inter` and `preact`. A shipped legal notice that points at nothing |
| 11 | No unit test imports a `.tsx` file | The components that draw the page (`overview.tsx`, `display.tsx`, `alerts.tsx`, `departures.tsx`, `views.tsx`, `frame.tsx`) are tested only through the browser suite, which needs WebKit and item 9's lock |

## Minor

| # | Where | What is wrong |
| --- | --- | --- |
| 12 | `command/send.ts:23-90` (complexity 17, 5 parameters); `shared/config.ts:37` (15); `page/frame/answer.ts:187` (17) | Three more functions well over complexity 10 |
| 13 | `command/send.ts:30-31` against `command/run.ts:34` | The Access secret is hidden only in what `send` prints. The catch-all in `run` prints an error's message as it is, so the one rule has one caller and one gap |
| 14 | `page/overview/api.ts:4` | `Device` is imported and not used |
| 15 | `server/metrics/api.ts:17` | `computeMetrics` is called only by tests |
| 16 | `page/overview/api.ts:37-40`; `page/frame/views.tsx:63` | `OverviewProps` still carries `page` and `motion`, and the frame still passes them, but `Overview` reads only `body` since the overview installs itself |
| 17 | `page/project/api.ts:1`, `page/alerts/api.ts:1`, `page/awake/api.ts:1`, `page/departed/api.ts:1`, `page/motion/api.ts:1`, `page/overview/api.ts:1` | Headers say which card stubbed and built each file ("A stub by T02-S06; built by T03-S04"). That is history, not a description of the code |
| 18 | `shared/report-rules.ts:17`; `server/store/board-store.ts:86`; `command/program.ts:68` | The two agents are written by hand in three places beside `AGENTS` in `shared/contract.ts` |
| 19 | `page/project/model.ts:275-297` | `SHOWN` and `TONE_OF_LANE` name lanes by hand. A new lane compiles without a row here and is not drawn |
| 20 | `page/motion/plan.ts:8`; `page/frame/fade.ts:7`; `page/departed/departures.tsx:30` | The 300 ms phase is written three times, the third as a bare number |
| 21 | `page/frame/answer.ts:128` against `shared/json.ts:13`; `page/motion/plan.ts:53` against `page/overview/overview.tsx:105` | `isObject` repeats `isRecord`, and there are two `px` functions |
| 22 | `page/frame/strip.ts:17` | The title is built by hand beside `titleOf` in `page/kit/words.ts:69` |
| 23 | `server/worker/handle.ts:176-179` | `parseJson` has its own decoder beside `decodeUtf8` in `shared/json.ts` |
| 24 | `server/store/board-store.ts:267-269` | The state read runs one query for samples per milestone, where one query ordered by key would do |
| 25 | `command/program.ts:144-145`, `108` | The command reaches Commander's private `unknownOption` through `as unknown as`, and reads `package.json` with `readFileSync` at import, outside `CommandIo` |
| 26 | `shared/json.ts:5`, `shared/config.ts:23`, `server/worker/index.ts:59`, `70`, `page/frame/answer.ts:232`, `page/alerts/alerts.tsx:106` | `as unknown as` casts, and about 100 plain `as` casts in product code (for example `server/metrics/math.ts:55`, `142-143`). Each is a place the compiler was told, not shown |
| 27 | `page/overview/model.ts:14-15` | `FULL_FLOOR` 101.7 and `HALF_FLOOR` 83.5 are measured numbers that the CSS's paddings and font sizes decide; nothing ties them to the stylesheet |
| 28 | `package.json:13`; `.github/workflows/ci.yml:40` | The list of test globs is written twice, and `"ci/**/*.test.ts"` in both matches no file |
| 29 | `spikes/preact-proof`, `spikes/swap-proof`; `wrangler.jsonc:48-49` | Two finished proofs are still in the tree with their own packages, and the `test` environment (`swimcoach-test`) is used only by one of them |
| 30 | `server/store/migrations.ts`; `docs/design.md` | Nothing says what happens to a board if a build is put back after a migration ran. The rule (a migration MUST or need not be safe for the previous build) is not written |
| 31 | `server/worker/handle.test.ts:325` | A `biome-ignore` comment for a linter that is not installed |
| 32 | `page/frame/answer.ts:54-55`; `tools/build-page.ts:6-10` | A stray double blank line and a raggedly wrapped comment: what item 1's missing formatter leaves |

## What was checked and is not a debt

The review debts about the missing migration, the lanes written by hand, the page's own enum lists, the page-file
paths in three places, the overview's lazy controller, the breath found by its duration, the verdict words written
twice, the claims machinery in CI and the empty stylesheets are fixed at `535064f`.
