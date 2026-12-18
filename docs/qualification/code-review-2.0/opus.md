# Code review: swimcoach 2.0

Scope: the product's code in `swimcoach/`: `server/`, `page/`, `command/`, `shared/`, `bin/`, `tools/`, `ci/`
and `dev/` scripts, `wrangler.jsonc`, `package.json`, the tsconfigs and `.github/workflows/ci.yml`, with the unit
tests beside them. Left out, as asked: generated files, third-party code, the black-box suites and the contract (the
`acceptance/` and `contract/` folders are not in this copy), and the throwaway `spikes/`. Every file and line below was
checked in the code as it stands.

## 1. How clean is it?

**Mostly clean.** The code is strict and consistent. The TypeScript settings are as tight as the language allows
(`tsconfig.base.json`: `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `erasableSyntaxOnly`).
Each part has a small face (`api.ts`), and its outside world is injected (`Deps` in `server/worker/api.ts`,
`CommandIo` in `command/api.ts`, `Sql` in `server/store/api.ts`, `PageApi` in `page/frame/api.ts`). The page's
decisions live in pure modules that Node tests directly. Error paths are thought through (`handleRequest` never
throws, the access check fails closed, the command never rejects). What keeps it from "clean" is that several
business rules are written out more than once by hand: which lanes count as finished, the five lane names, the
RTR's font size, the words for each reason and a milestone's title. The board's storage also has no way to change
its tables. Neither problem is spread through the code: each sits in a handful of named places.

## 2. Does it read as one design?

**Mostly yes.** Most of the code was clearly designed together. A few joins look added later.

**Designed together:**

- **The server's three layers.** `server/worker/handle.ts` is the request pipeline over a `BoardPort`.
  `server/store/board-store.ts` is storage over a two-method `Sql` port. `server/metrics/` is pure math with `now` as
  an argument. `server/worker/index.ts` only wires them together. The tests drive the same code through
  `sql-node.test-support.ts` and a fake port.
- **Shared validation.** `shared/report-rules.ts` is the one validator, and both the server (`handle.ts`) and the
  command (`command/run.ts:61`) call it. `shared/contract.ts` gives every part the same wire types and the same
  `milestoneKey`.
- **The page's frame and its parts.** The frame (`page/frame/frame.tsx`) owns the poll, the strip and the health
  box. It publishes events (`onGoodPoll`, `onDraw`, `onWarn`, `onGesture`, `onVisible`), and it reaches the parts
  only through the faces that `page/main.tsx` passes to `frame.start`. Alerts, awake and departures follow the same
  `installX(page)` shape (`page/main.tsx:12-15`).
- **Pure models beside thin components.** The same split repeats across the page: `health.ts`, `answer.ts` and
  `strip.ts` beside `frame.tsx`; `overview/model.ts` beside `overview.tsx`; `project/model.ts` beside
  `display.tsx`; `departed/model.ts` beside `departures.tsx`; `motion/plan.ts` beside `motion.ts`; and
  `alerts/bell.ts` and `asks.ts` beside `alerts.tsx`.

**Looks added to something not made for it:**

- **The overview's controller.** Every other part that needs frame hooks is installed once, before the first poll
  (`page/main.tsx:12-15`). The overview's face is a plain `ComponentType`
  (`page/overview/api.ts`), so it has nowhere to install itself. Instead it builds a controller lazily, inside its
  first render, and keys it by `PageApi` in a module-level `WeakMap` (`page/overview/overview.tsx:141-263`). That
  controller registers `onDraw`, `onWarn`, a `ResizeObserver` and font listeners from inside a render function, and
  never removes them.
- **Motion's knowledge of the Card.** `page/motion/motion.ts:3` says the motion part knows "nothing of what a Card
  shows". Yet `motion.ts:37-44` finds the title by the Card's markup (`.nm > b`) and reads its font size.
- **Two ways to redraw between polls.** The page has two ways for a part to redraw itself outside the frame's
  `render()`. The bell is a class component that calls `forceUpdate` from its own listener set
  (`page/alerts/alerts.tsx:162-178`). The departure notice uses `useState` and `useEffect`
  (`page/departed/departures.tsx:147-150`).
- **The RTR size, worked out three times.** The CSS rule, `figureAtRest` and `rtrSize` each compute it (debt 3
  below). This looks like the CSS rule came first and two TypeScript copies were added for separate needs.
- **Two duplicates the contract forces.** These are not debts, because the contract makes them necessary, but a
  reader should know about them. The page re-derives the server's verdict table for a red milestone's hero
  (`page/project/model.ts:47-71` against `server/metrics/state.ts:31-60`, required by UX-249). It also re-ages the
  feed (`page/frame/health.ts:39-51` against `server/metrics/state.ts:174-190`). Both are documented where they
  are written.

## 3. The debts

| # | Where | What it costs | Evidence | Kind | Rating |
| --- | --- | --- | --- | --- | --- |
| 1 | `server/store/board-store.ts:6-15`, `41-71` | The tables cannot change. Any new stored field, such as a lane, needs a migration step the store does not have. A changed `CREATE TABLE IF NOT EXISTS` would leave an existing board's table as it was, and the next `SELECT` of the new column would throw, so every report and state request would answer 500. | The header says "nothing migrates the board" (line 7). The same mechanism, a table of another shape kept by `CREATE TABLE IF NOT EXISTS`, has already broken a board: localswim #0137 (lines 12-15). It was fixed by renaming the tables to `sc2_`, not by a way to evolve them. | Other | **Serious** |
| 2 | `server/store/board-store.ts:226-227`; `server/metrics/state.ts:130-131`; `server/metrics/math.ts:174-183`; `command/run.ts:139-140` | The rule "finished = Ready for review + Completed; total = every lane" is written four times, two ways: by hand in three places and with `LANE_KEYS.reduce` in `state.ts:131`. Changing the rule or adding a lane means finding all four. A missed copy would silently make a stored sample, the trend math, the state's `finished` and `total`, and the command's success line disagree. | The four lines, each with its own arithmetic. | Other (rule kept in several places) | Moderate |
| 3 | `page/overview/overview.css:127`; `page/overview/overview.tsx:31-33`, `74-77`; `page/overview/model.ts:16-21`, `70-73` | The RTR's font size (half the Card's height less 16 px, over 1.3, clamped to 18 to 52 px) exists three times: in CSS, in `figureAtRest` (with the literals `16` and `1.3` and its own `FIGURE_MIN` and `FIGURE_MAX`), and in `rtrSize`. Only `rtrSize` is tested (`model.test.ts:144-148`), and the page never calls it. The tested copy is not the one in use. | `grep rtrSize` finds only its definition and its test. | Leftover (`rtrSize`) and repeated code | Moderate |
| 4 | `page/frame/answer.ts:55-72` | The page retypes the contract's enumerations (`FEEDS`, `AGENTS`, `MODES`, `COLORS`, `REASONS`, `BINS`, `CALLS`) as plain `string[]`, apart from the union types in `shared/contract.ts:85-100`. The compiler does not tie them together. A new reason or color added to the contract type compiles cleanly, but then `readBody` refuses every poll, and the page goes OFFLINE 75 s later (`health.ts:8`, `57-59`). | The lists are untyped string arrays. `contract.ts` exports these enumerations as types only; `LANE_KEYS` is the one list it exports as a value. | Other (rule kept in two places) | Moderate |
| 5 | `page/overview/overview.tsx:141-263` | The overview builds its lifecycle lazily inside a render function and keys it by `PageApi` in a `WeakMap`, because its face gives it no install step. Every reader has to work out when the hooks are registered, and that they are never removed. | The comparison with `page/main.tsx:12-15`, where the other parts get an `installX(page)` call. | Bolted on | Moderate |
| 6 | `server/access/mutants.test.ts:179-181`, `188`, `208` | This test can fail when nothing is wrong. It replaces exact source text in `check.ts`, so a rename or reformat there fails line 208 ("MUST be in check.ts exactly once"). It parses the default test reporter's summary (`^ℹ fail N$`) without passing `--test-reporter`, so a change of reporter output turns the counts into `NaN`. It copies only `api.ts` and `check.test.ts`, so a new file imported by `check.ts` breaks the copy. | The three lines. | Other (a test that breaks when nothing is wrong) | Moderate |
| 7 | `page/overview/model.ts:95-115`; `page/project/model.ts:82-105` | The words for each reason ("Running late", "Toss-up", "Too early to call", "No move in … of work", "Agent silent for …") are written twice. A wording change has to be made in both places, even though `page/kit/words.ts:1` exists for "the words more than one part writes". | `model.ts:105-111` and `project/model.ts:87-97` hold the same strings. | Other (repeated code) | Minor |
| 8 | `page/overview/model.ts:29`; `page/frame/strip.ts:15`; `page/departed/model.ts:63`; `page/project/display.tsx:141` | A milestone's title ("project, a space, milestone") is built in four places, three of them functions named `titleOf`. | The four lines. | Other (repeated code) | Minor |
| 9 | `page/motion/motion.ts:3`, `37-44` | Motion reads the Card's title through the selector `.nm > b`, against its own header. If the Card's markup changes, the title-size glide stops silently. | The header comment against the selector. | Other (parts that cannot be changed apart) | Minor |
| 10 | `page/frame/frame.tsx:49`, `96-101`; `page/frame/frame.css:196`, `200` | The frame finds a breath animation by its duration being exactly 2000 ms. If the CSS duration changes, `breathOf` finds nothing and the breaths fall out of step, with no error. | `timing?.duration === CYCLE_MS` against `2000ms` in the CSS. | Other (rule kept in two places) | Minor |
| 11 | `server/worker/handle.ts:74-81`; `tools/build-page.ts:23-31`, `117-121` | The Worker's allowed page paths must match the file names the build writes. Adding a part whose name has a digit, or a vendor file outside the forms, gives a 404 with no build error. | The comment at `handle.ts:69-73` says the forms take "only the names 2.0's build writes". | Other (parts that cannot be changed apart) | Minor |
| 12 | `command/program.ts:20-33`, `41-52`, `154-163`; `command/run.ts:87-93` | The report's field flags are listed three times in `program.ts` (the options type, `FIELD_FLAGS` and the `valueFlag` calls) and again in `fromFlags`. Nothing checks the `valueFlag` calls against `FIELD_FLAGS`. | The four lists. | Other (repeated code) | Minor |
| 13 | `page/motion/api.ts:51`; `page/frame/frame.tsx:54`; `server/worker/handle.ts:44` | Leftovers. The motion face says "The stub moves nothing and draws no ghost", but `motion.ts` is the full part. The comment at `frame.tsx:54` describes the tablet scale and side, which now live in `device.ts`, above a constant that is neither. `MESSAGES.method_not_allowed` is never sent, because `methodNotAllowed` (`handle.ts:126-132`) writes its own message. | The three lines. | Leftover | Minor |
| 14 | `command/run.ts:11`, `163`; `command/send.ts:20`, `110`; `command/program.ts:59`; `tools/carry-over/carry.ts:84`; `page/frame/answer.ts:95`; `shared/report-rules.ts:96` | Small helpers are repeated. The same `isRecord`/`isObject` guard is written in five files, and the command's exit codes are split across two `EXIT` tables plus a third copy in the help text. | The lines named. | Other (repeated code) | Minor |
| 15 | `page/alerts/alerts.tsx:162-178`; `page/departed/departures.tsx:147-150` | There are two ways for a part to redraw its own component between polls: a class with `forceUpdate`, and hooks. | Both subscribe to a private listener set to do the same thing. | Other (two ways of doing one thing) | Minor |

## 4. Three changes, tried in the head

### The server tells the open page of a change, so that the page stops polling: **hard**

Files that change:

- `shared/contract.ts`: a new path.
- `server/worker/handle.ts`: the `Route` type, `routeOf`, `METHODS` and `pipeline` gain a stream route.
- `server/worker/api.ts`: `BoardPort` and `Deps` gain a subscription.
- `server/worker/index.ts`: the `Board` Durable Object has to hold the open connections (a WebSocket with
  hibernation, or a server-sent event stream) and broadcast after each `report` and `stop`.
- `page/frame/frame.tsx`: the poll in lines 512-555 and 680-683, and the refetch on `visibilitychange` in lines
  649-657.
- `page/frame/health.ts`: LIVE is held for `LIVE_WINDOW_MS` (75 s, line 8) after the last good poll, so the stream
  needs a heartbeat, or liveness has to come from the connection's state.
- `page/frame/answer.ts`: reading a pushed body. `readBody` can be reused.
- `tools/local-service/access.ts`: the stand-in proxy pipes plain HTTP only (lines 127, 137) and does not forward a
  WebSocket upgrade.

Why it is hard:

- **The state depends on time, not only on reports.** `stale`, `color` and the metrics are computed at `now`
  (`server/metrics/state.ts:135`), so a milestone turns gray after 25 minutes with no report at all. The server would
  also have to push when a threshold passes (an alarm per milestone), or the page would have to keep a slower poll.
- **The connection outlives the Access assertion.** The access check runs once per request
  (`server/access/check.ts`), so the stream needs a rule for when the assertion expires.
- **The API is fixed to 1.0's.** README: "MUST behave exactly as 1.0 does", and the 404 for unknown paths is part of
  the contract.

What makes it easier: the rest of the page reacts only to `onGoodPoll`, so alerts, departures, the overview and the
project display do not change.

### A report gets one more lane: **hard**

Files that change:

- `shared/contract.ts`: `LANE_KEYS`. `answer.ts`, `carry.ts` and the lane loop of `report-rules.ts` then follow on
  their own.
- `shared/report-rules.ts:203`: "all five lanes".
- `server/store/board-store.ts`: the schema (lines 41-71), `toMilestone` (lines 114-118), `lanesDiffer` (lines
  140-148), the `INSERT` (lines 204-223), the totals (lines 226-227), and a migration step for existing boards, which
  does not exist yet (debt 1).
- `server/metrics/state.ts:115-124` and `130-131`.
- `server/metrics/math.ts:174-183`.
- `command/program.ts`: lines 20-33, 41-52 and 154-163. The new flag also needs a free short letter.
- `command/run.ts:87-93` and `139-140`.
- `page/project/model.ts`: `SHOWN` and `TONE_OF_LANE` (lines 295-317), and possibly a new swatch class in
  `project.css`.
- `README.md` and `docs/agents/swimcoach-reporting.md`.

Someone also has to decide whether the new lane counts as finished. That rule sits in four places (debt 2). Without
the storage problem this would be moderate; the missing migration makes it hard.

### The card shows one more line of text: **moderate**

Files that change:

- `page/overview/model.ts`: a function for the new line's words, next to `blurbOf`. The slot floors `FULL_FLOOR`
  and `HALF_FLOOR` (lines 12-13) are "content minimums" and have to be worked out again.
- `page/overview/overview.tsx`: the `Slot` card branch (lines 296-317).
- `page/overview/overview.css`: the `.nm` rules (lines 59-110). A half slot already cuts the blurb to one line
  (lines 105-109), so the new line needs a rule for half slots.
- `page/overview/model.test.ts`.

The ghost copy of a leaving Card is drawn by the same `Slot`, so it follows without changes. Motion does not change
as long as the title stays `.nm > b` (debt 9). If the line needs a value the state body does not carry, the change
becomes a contract change, and that makes it hard.

## 5. What is good, and worth keeping as a practice

- **Pure modules, each tested by Node as it is.** Every page decision that is not drawing is a pure function with
  time passed in (`health.ts`, `answer.ts`, `strip.ts`, `bell.ts`, `asks.ts`, `overview/model.ts`,
  `project/model.ts`, `departed/model.ts`, `motion/plan.ts`). The same holds for `server/metrics/`.
- **Ports at every edge.** `Sql` has two adapters, and `sql-node.test-support.ts` reproduces the Durable Object's
  storage of lone surrogates, so the tests see production's behavior. The command and the carry-over tool take their
  whole outside world as one object (`CommandIo`, `CarryIo`).
- **One validator for both ends.** `checkReport` and `checkStop` in `shared/` are used by the command and the server
  alike, so the two cannot disagree about what a valid report is.
- **Tables the compiler checks for completeness.** `MESSAGES` and `STATUSES` are typed `{ [code in ErrorCode] }`,
  `TONES` is typed `{ [C in Color] }`, and switches end in `satisfies never`. A new error code or color does not
  compile until every table has it. Debt 4 is the place this practice was not applied.
- **Failing closed, and proving it.** The access check turns every unexpected path into `{ ok: false }`. The mutant
  test shows that each rule of the check is guarded by a test that fails. The idea is worth keeping, though its
  current form is brittle (debt 6).
- **Comments that cite the rule they implement.** Code comments name the contract section or UX ledger row behind
  each behavior, and say plainly where 2.0 keeps a 1.0 quirk on purpose (`board-store.ts:16-28`,
  `math.ts:69-70`).
- **No needless writes to the page.** Titles, warning text and inline styles are written only when they change
  (`overview.tsx:55-68`, `frame.tsx:409-412`, `alerts.tsx:183-189`), so a poll that changes nothing touches no node.
