# Code review: swimcoach 2.0

Reviewed: the server (`server/`, `shared/`), the page (`page/`), the command (`command/`, `bin/`), their own tests,
and the build, tool and deploy files (`tools/`, `ci/`, `dev/`, `package.json`, the `tsconfig` files, `wrangler.jsonc`,
`.github/workflows/ci.yml`). `spikes/`, the lock file and the images were left out. The documents were read only to
learn what the code is for. Nothing was run; every claim below was checked by reading the named lines.

## 1. How clean is it?

**Mostly clean.**

The code is unusually even for its size. Every part has a small face file (`api.ts`) and a body behind it, the pure
logic of each part sits in its own module with a test beside it, and time, storage, the network and the browser are
passed in as arguments almost everywhere (`server/worker/api.ts:29-38`, `command/api.ts:6-16`,
`page/awake/awake.ts:20-32`). Comments say why, and name the rule they serve. There is no commented-out code, no
`TODO`, no skipped test apart from one platform guard (`command/launchers.test.ts:15`), and error paths are closed on
purpose (`server/access/check.ts:5-7`, `server/worker/handle.ts:322-329`).

What keeps it from "clean" is one kind of flaw, repeated: **a rule written once in a shared place and then written
again by hand somewhere else, with nothing tying the copies together.** The five lanes, the values the page accepts
from the server, the page's file paths, the Card's sizing math and the words for a verdict each live in two to four
places. The second flaw is the page's layout code: the frame is one 490-line closure (`page/frame/frame.tsx:196-687`),
and the overview and the motion reach into the frame's elements and into each other's markup by selector. A few
leftovers of the build's own scaffolding are still in the tree. None of this is messy; it is a tidy codebase with a
duplication habit and one tangled corner.

## 2. Does it read as one design?

**Yes, with one corner that reads as fitted in afterward.**

Designed together:

- **The server.** `handle.ts` (the request order), `access/`, `store/` and `metrics/` share one shape: a face, a pure
  body, a narrow port. The store sees SQLite through a two-method interface (`server/store/api.ts:9-13`), metrics is
  pure over `TrackedMilestone` (`server/records.ts`), and the Worker's entry only wires them
  (`server/worker/index.ts:74-85`). The command and the carry-over tool use the same shape (`CommandIo`, `CarryIo`).
- **Validation.** One `checkReport` serves the Worker and the command (`server/worker/handle.ts:241`,
  `command/run.ts:61`), and one `readConfig` serves the command and the carry-over.
- **The page's pure halves.** `answer.ts`, `health.ts`, `strip.ts`, `reloads.ts`, `device.ts`, `asks.ts`, `bell.ts`,
  `plan.ts` and the three `model.ts` files all follow the same rule ("Pure, so Node tests it as it is") and the same
  split from the file that touches the DOM.
- **The page's wiring.** Every part gets one `PageApi` (`page/frame/api.ts:24-58`) and `main.tsx` composes them in
  sixteen lines. Alerts, awake and departed keep to it strictly.

Looks added to something not made for it:

- **The overview's motion.** The `PageApi` has two hooks that exist only for it (`onDraw`, `onWarn`,
  `page/frame/api.ts:51-57`). The Overview component cannot hold its own state, so it keeps a module-level
  `WeakMap` of controllers and registers page hooks, a `ResizeObserver` and font listeners from inside its first render
  (`page/overview/overview.tsx:141-263`). Motion is handed the frame's own elements, `#pages` and `#warn`, and animates
  their margins and clip (`page/motion/motion.ts:273-303`). It says it knows "nothing of what a Card shows"
  (`motion.ts:3`) and then finds a Card's Title line by the overview's selector (`motion.ts:38`). The design is
  deliberate and documented, but in the code it is the one place where three parts cannot be changed apart.
- **The claims machinery in CI** (`ci/run-claims.ts`, `ci/claims/*.json`, the inline script at
  `.github/workflows/ci.yml:68-76`). It is scaffolding for building the parts one at a time, wrapped around suites
  that `package.json:15-18` already knows how to run whole.
- **The face headers that still say "A stub by T02-S06; built by …"** (six files under `page/*/api.ts`) show the page
  was laid out as stubs and filled in, which is why the faces are so regular and why two parts still ship empty style
  sheets.

## 3. The debts

| # | Rating | Kind | Where | What it costs | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Serious | Other | `server/store/board-store.ts:6-14`, `40-71`, `159-166` | The stored tables have no version and no migration step, so any change to a column cannot be made safely: an existing board keeps its old table and the new code fails on it. | Tables are made with `CREATE TABLE IF NOT EXISTS` in the constructor and nothing else. The file's own header says "nothing migrates the board" (line 7) and records that this make-if-missing approach already kept another class's tables and left an object unusable (lines 11-14). |
| 2 | Moderate | Other | `server/store/board-store.ts:48-52`, `74-75`, `114-118`, `140-148`, `205`, `212-216`, `226-227`; `server/metrics/state.ts:115-124`; `server/metrics/math.ts:174-177`; `command/program.ts:26-30`, `47-51`, `159-163`; `command/run.ts:88-92`, `139-140`; `page/project/model.ts:295-300`, `313-317` | The five lanes are named by hand in about fifteen places although `LANE_KEYS` exists (`shared/contract.ts:12`). A lane change is a hunt, and the compiler catches only some misses (not the SQL column list, the seventeen `?` marks, or the sums). | `lanesInOrder` imports `LANE_KEYS` and still destructures five names. "Finished" and "total" are worked out four times: `board-store.ts:226-227`, `state.ts:130-131`, `math.ts:174-183`, `run.ts:139-140`. |
| 3 | Moderate | Other | `page/frame/answer.ts:55-93` | The page keeps its own lists of every feed, agent, mode, color, reason, bin, call and threshold. They are plain `string[]`, so nothing fails to compile when `shared/contract.ts:85-100` gains a value. The page then refuses every poll (`readBody` returns null, `answer.ts:196-198`) and the whole board goes OFFLINE. | The lists repeat the unions of `contract.ts` value for value; `LANE_KEYS` is the only one imported (`answer.ts:7`). |
| 4 | Moderate | Other | `server/worker/handle.ts:74-81`; `tools/build-page.ts:118-135`; `tools/build-page.test.ts:11-18`, `40-48` | Which paths the page may use is kept in three places. The test named "writes only files the Worker serves" checks its own, looser patterns, not the Worker's `routeOf`. A source file named `slotMath.ts` or a part named `kit2` would build, pass the test, and get 404 from the Worker. | Worker: `/^\/css\/[a-z]+\.css$/` and lowercase-only script names. Test: `/^\/css\/[^/]+\.css$/`, `/^\/js\/.+\.js$/`. The font's file name is written in `handle.ts:79`, `build-page.ts:124` and `frame.css:7`. |
| 5 | Moderate | Other, with a leftover | `page/overview/overview.css:127`; `page/overview/overview.tsx:32-33`, `74-77`; `page/overview/model.ts:17-21`, `71-73` | The RTR's size rule (half the slot less 16 px, over 1.3, from 18 to 52 px) is written three times. A change to the Card's look must be made in the style sheet and in `figureAtRest`, or names are fitted to the wrong width mid-glide. | `rtrSize` and its four constants in `model.ts` are used only by `model.test.ts:144-148`; the running code uses `figureAtRest`. The slot gap of 10 px is likewise in `model.ts:10`, `motion/plan.ts:14` and `overview.css:19`, and `DONE_ROOM` (`model.ts:15`) restates `overview.css:181`, `189`, `195-197`. |
| 6 | Moderate | Other | `page/frame/frame.tsx:49`, `99` against `page/frame/frame.css:196`, `200`; `frame.tsx:59-60` against `frame.css:238-241`; `frame.tsx:55` against `page/static/index.html:5` | The script finds "the breath" by asking for a CSS animation whose duration is exactly 2000 ms. Change the duration in the style sheet and the breaths silently stop keeping time, with no error. The gray fade and the phone viewport string are also written on both sides. | `breathOf` returns `timing?.duration === CYCLE_MS`; nothing names the animation. |
| 7 | Moderate | Bolted on | `page/overview/overview.tsx:40-52`, `149-159`, `173-196`, `214`, `254-259`; `page/motion/motion.ts:37-39`, `65-69`, `273-303` | The overview and the motion cannot be changed apart from the frame or from each other. The overview takes the frame's `#pages` and `#warn` by id and assumes its own section is the strip's first child. Motion finds the Title line by the overview's `.nm > b` selector and animates the frame's own elements. | Two different `overviewSection` functions (`overview.tsx:49`, `motion.ts:65`); the selector `.nm > b` in `overview.tsx:214`, `motion.ts:38` and `overview.css:71`. |
| 8 | Moderate | Other | `page/frame/frame.tsx:196-687` | All of the frame's behavior (poll, health box, strip, dots, breath, reveal, device) is one closure over about twenty mutable variables (`frame.tsx:221-242`). None of it has a unit test; only the pure helpers beside it do. Any change to the poll lands here and can be checked only by the browser suite. | `page/frame/` has tests for `answer`, `device`, `health`, `reloads` and `strip`, and none for `frame.tsx`. |
| 9 | Moderate | Other | `page/overview/model.ts:97-111`; `page/project/model.ts:87-97` | The words for a verdict ("Running late", "Toss-up", "Too early to call", "No move in … of work", "Agent silent for …") are written in both the Card and the project display. A wording change needs two edits, and no test compares them. | `page/kit/words.ts:1` exists for "the words more than one part writes" and holds none of these. |
| 10 | Moderate | Other | `page/project/model.ts:47-71` against `server/metrics/state.ts:31-60` | The page walks the server's verdict table a second time to find what a red milestone's call would be without its ask. A change to the table's order must be made in both, in two languages of the same rule. | The file says so itself (`model.ts:42-46`). The cause is the wire format, which gives only `needs_terry` for a red milestone, so this one is forced until the state body carries the second reason. |
| 11 | Moderate | Other (workaround) | `dev/webkit-slot.sh:6`, `11-12` | Browser runs on a development host must take turns through a lock, because "the motion cases fail when the processors are busy". Tests that fail under load fail when nothing is wrong, and every new contributor has to be told to use the wrapper. | The script's own header. Slot 1 also keeps the name of an older, ad hoc lock so the two "keep each other out" (line 11). |
| 12 | Moderate | Leftover (by the design's own plan) | `ci/run-claims.ts:128-158`; `ci/claims/*.json` (15 files, 6 of them empty); `.github/workflows/ci.yml:43-44`, `68-80`; `package.json:13`, `15-18` | How each suite is run is written three times: `package.json`'s scripts, `planSteps`, and the Windows job. The unit-test glob list is written twice (`package.json:13`, `ci.yml:40`). Until the claims step is removed, CI runs a filtered subset through 215 lines of its own tooling. | `docs/design.md` section 4.5 says the claims end at turn 5; in this copy they are all still in place, so whether their reason is already gone cannot be told from the code. |
| 13 | Minor | Other | `page/frame/strip.ts:15-17`; `page/departed/model.ts:63-65`; `page/overview/model.ts:29-31`; `page/project/display.tsx:141` | "Project, a space, milestone" is composed four times; two of the four are the same function, letter for letter. | The two `titleOf(entry)` bodies are identical. |
| 14 | Minor | Leftover | `page/awake/awake.css:1`; `page/motion/motion.css:1`; `tools/build-page.ts:36-44`; `tools/build-page.test.ts:55`, `57` | Two style sheets hold one comment each ("Empty until its card builds it"), are linked from `index.html` and fetched on every load, and are pinned by name in a test. | Both parts are built; neither needed a rule. |
| 15 | Minor | Leftover | `page/overview/api.ts:1`, `page/project/api.ts:1`, `page/alerts/api.ts:1`, `page/awake/api.ts:1`, `page/departed/api.ts:1`, `page/motion/api.ts:1`, `51`; `page/frame/frame.tsx:54` | Comments describe a state that is gone. `motion/api.ts:51` says "The stub moves nothing" over the export of the real motion. `frame.tsx:54` describes the iPad's scale above a constant that holds the phone's viewport; the scale lives in `device.ts`. | Read as written. |
| 16 | Minor | Leftover | `server/worker/handle.ts:44`; `server/metrics/api.ts:17-19`; `page/overview/api.ts:4` | Small dead pieces: the `method_not_allowed` sentence is never sent, because `methodNotAllowed` writes its own (`handle.ts:126-131`); `computeMetrics` is called only by tests; `Device` is imported and unused. | `tsconfig.base.json` sets no unused-code check, and the repository has no linter config. |
| 17 | Minor | Other | `page/overview/overview.tsx:266-268` and `page/motion/plan.ts:55-58`; `command/run.ts:163`, `command/send.ts:110`, `tools/carry-over/carry.ts:84`; `shared/config.ts:46` and `command/run.ts:112`; `command/send.ts:15` and `tools/carry-over/carry.ts:31` | Small helpers repeated: two `px()` that differ only in how they write minus zero, three `isRecord`, the same two-mark BOM strip twice, the 15 s timeout twice. | Read as written. |
| 18 | Minor | Other | `command/program.ts:155-164`, `177-178` against `shared/report-rules.ts:21-22`, `64-68`, `223`; `command/run.ts:11`, `command/send.ts:20`, `command/program.ts:59-61` | The limits (64, 32, 200, 168, 999) are constants in the rules, and typed again as digits in the rules' own messages and in the help text. The exit codes are split over two `EXIT` tables and a help sentence. | `LANE_MAX = 999` at `report-rules.ts:68`, and "0 to 999" as text at `:223`. |

**Not counted as debts**, because a requirement asks for them: the server's "one byte order mark" against the
command's "two" (each matches 1.0, by the comments at `handle.ts:183` and `config.ts:35-36`); the lone-surrogate
behavior of the store (`board-store.ts:16-28`); the page's own aging of the feed (`page/frame/health.ts:38-51`
against `server/metrics/state.ts:174-190`), which the contract allows; and the two wordings of a config problem
(`command/run.ts:176-190`, `tools/carry-over/carry.ts:127-142`), which `shared/config.ts:10` plans for.

## 4. Three changes, tried in the head

### The server tells the open page of a change, so that the page stops polling

**Hard.** The seams the design promised are real: `buildState` is pure (`server/metrics/api.ts:21-23`), the `Board`
object is the only writer (`server/worker/index.ts:25-54`), and every page part hears of a new body through one call
(`page/frame/api.ts:45`). What makes it hard is everything the poll does by accident.

Files that change:

- `shared/contract.ts`: a new path under a new API date.
- `server/worker/handle.ts`: a route, its method, and an answer that is a stream, where every answer today is one
  JSON body built by `json()`.
- `server/worker/api.ts`, `server/worker/index.ts`: `BoardPort` gains a subscription; `Board` keeps its open streams
  and writes a body after each `report` and `stop`. It must also send one when time alone changes a verdict (a card
  goes stale with no report). The object's one alarm is already taken by the daily clean-up (`index.ts:28-35`,
  `50-53`), so the two have to share it.
- `page/frame/frame.tsx`: the poll loop (`512-555`, `682-683`) becomes a stream reader with reconnect. This is debt 8's
  closure, with no unit test.
- `page/frame/health.ts`: LIVE is defined as "a good poll in the last 75 s" (`health.ts:8`, `57-63`). With no poll,
  the server needs a heartbeat or the rule needs new words.
- `page/frame/answer.ts`: `answerKind` reads one response's status; sign-out and a retired API date need a new way in.
- A redraw timer in the frame. Today "Agent silent for 7m" on a Card moves only because a poll redraws the strip every
  5 s (`frame.tsx:313`); the once-a-second tick touches only the health box (`frame.tsx:681`).
- `tools/local-service/access.ts`: the stand-in proxy pipes a response through (`125-128`), which suits a streamed
  body; it has no upgrade handler, so a WebSocket would need one.
- Tests: `server/worker/handle.test.ts`, `page/frame/health.test.ts`, `page/frame/answer.test.ts`, and the browser
  suite, which drives the page through its polls.

Alerts, awake, departed, overview, project and motion would not change.

### A report gets one more lane

**Hard**, and it should not be. About a dozen files change, and one of them has no safe way to change.

- `shared/contract.ts:12` (and the contract's schema): the key.
- `shared/report-rules.ts:203`, `tools/carry-over/carry.ts:115`: the word "five" in two messages. The checks
  themselves follow `LANE_KEYS`.
- `server/store/board-store.ts`: the column, the column list, `toMilestone`, `lanesDiffer`, the placeholders, the
  bound values and the total (debt 2). **An existing board's table will not gain the column** (debt 1), so a migration
  step has to be invented first.
- `server/metrics/state.ts:115-124`, `130`; `server/metrics/math.ts:174-177`, `182`: the hand-written lists, and the
  decision whether the new lane counts as finished, as waiting, or neither, made in each sum separately.
- `command/program.ts:26-30`, `47-51`, `159-163`; `command/run.ts:88-92`, `139-140`: the option, the flag, the help
  line, the body and the success line.
- `page/project/model.ts:280`, `295-300`, `313-317`; `page/project/project.css`: the Swimlanes row, its name and its
  color. `page/frame/answer.ts:144` follows `LANE_KEYS` by itself.
- `server/store/durable-proof/worker.ts`, the fixtures, `README.md`, `docs/agents/swimcoach-reporting.md`, and most
  test files that build a report.

Because a report with a missing lane and a report with an unknown lane are both refused
(`shared/report-rules.ts:199-215`), the server and every agent's command have to change at the same moment, or the
change needs a new API date.

### The card shows one more line of text

**Easy to moderate.** If the text comes from a field the state body already carries, three files change:
`page/overview/model.ts` (a function beside `blurbOf`, with its test), `page/overview/overview.tsx:304-307` (one
element in `Slot`) and `page/overview/overview.css` (its rule). The copies that leave reuse `Slot`, and the motion
moves Cards whole, so neither changes.

What lifts it to moderate is the Card's height. The slot floors are measured numbers for today's content
(`FULL_FLOOR = 101.7`, `HALF_FLOOR = 83.5`, `model.ts:12-13`), a half slot already clamps the blurb to one line
(`overview.css:105-109`), and the RTR's size and the Title's fit both follow the slot's height (debt 5). A third line
means measuring the floors again and checking half slots on a phone. If the text needs a new field from the server,
add `shared/contract.ts`, `server/metrics/state.ts:150-171` and `page/frame/answer.ts:154-180`, which must check the
field or pass it over unread.

## 5. What is good, and worth keeping

- **One checker for both sides of the wire.** `checkReport` and `checkStop` run in the command before sending and in
  the Worker on receipt, so the two cannot disagree about a report.
- **Every outside thing is an argument.** The clock, SQLite, `fetch`, the file system, `argv`, the wake lock, the audio
  context and session storage are all passed in. That is why the tests need no mocking library and no sleeping, apart
  from the local service's tests, which start real processes.
- **Pure half, thin DOM half.** Each page part's decisions are a pure module with a test; the file that touches the
  DOM is short. `bell.ts` and `plan.ts` are the best examples: a state machine and an animation plan as plain data.
- **Failing closed, written down.** The Access check ends in `{ ok: false }` on every path that is not a full pass
  (`server/access/check.ts:5-7`), and it has a mutation test file of its own (`server/access/mutants.test.ts`). The
  test clock switch compares one exact value (`server/worker/handle.ts:20-26`). A body is read whole or not at all
  (`page/frame/answer.ts:3-5`).
- **Exhaustive tables.** Error codes map to statuses and sentences through mapped types
  (`server/worker/handle.ts:37-67`), and switches end in `satisfies never` (`page/frame/health.ts:89`,
  `page/project/model.ts:103`), so a new value fails the build. Debt 3 is the one place this practice was not applied.
- **Tests on the real runtime where a stand-in would lie.** The store is tested over `node:sqlite` with an adapter
  that copies the Durable Object's byte behavior (`server/store/sql-node.test-support.ts:5-9`), and again inside a
  real Durable Object (`server/store/durable-proof/`).
- **The local service checks what it started.** It refuses to run if the Worker's resolved settings are not the ones
  it gave (`tools/local-service/service.ts:81-111`, `187-190`), and it lets the Worker reach nothing but its key set.
- **Comments that record the why and the measurement**, such as the hand's geometry (`overview.css:115-120`) and the
  reason a test Worker builds its store late (`durable-proof/worker.ts:35-38`).
- **Pinned everything.** Exact dependency versions (`package.json:21-32`), actions pinned by commit
  (`ci.yml:15`, `20`), and strict compiler settings (`tsconfig.base.json:8-12`).
- **A build with no bundler.** `tools/build-page.ts` is 160 lines, fails if a placeholder is left (`77-80`), and has a
  test that builds the page for real.
