# WebKit browser cases that fail on the host

Written 2026-12-14 by `swimcoach v0.07 T01 dev lead (EC2)`, Opus 5.5/high, for story E0.07-T01-S01
(localswim card #0081, release v0.07, epic #0076). The story is diagnosis only: nothing in `public/`,
`acceptance/ui/` or `contract/ux-ledger.md` changed. Every experiment ran on scratch copies outside
the repository; the commands that reproduce them are in [How to reproduce](#how-to-reproduce).

**In one line: no failure is a defect in the page.** Five cases race the page: each reads it before
something it started has finished, whether a real-time fade or move, the page's own handling of a
response, or a poll that Playwright's fake clock has already timed out. Four of those also fail on a
GitHub-hosted x86 runner, so they are not peculiar to this host. The other two cases fail on a
starved host, where the browser's own events come late; one of them, UX-183, also failed once in 25
runs on the idle runner, and why is not known. No fix needs a time figure in the UX ledger to
move, and the fixes below, applied to scratch copies of the case files with every assertion kept,
passed the full suite on the host and on the runner.

## What ran, and where

| Item | Value |
| --- | --- |
| Code | `main` at `d877b94`, unchanged |
| Host | swimcoach's agentspace host: linux/arm64, Arm Neoverse-V3, 4 CPUs reported by `nproc` (the architect's handoff records 2 vCPU), no other browser run at the same time |
| Off-host runner | GitHub-hosted `ubuntu-latest`: x86-64, AMD EPYC 7763, 4 CPUs; two throwaway branches and workflows, each deleted after its run |
| Browser | Playwright 1.65.1 (`acceptance/package.json`), its WebKit build 2388 |
| Node | 26.15.0 on the host; 26.13.1 on the runner |
| When | 2026-12-14, between 1:00pm and 1:51pm Eastern on the host; 1:06pm to 1:22pm and 1:44pm to 1:56pm Eastern on the runner |

**Runs counted.** "Files" is the five case files that hold every failing case (`status-motion.ts`,
`overview-breath.ts`, `overview-load.ts`, `overview-motion.ts`, `overview-motion-edges.ts`), 20 cases
in the suite's order, run through `--cases` without UX-210, whose 81 s real wait is not under
suspicion. "Full" is the whole suite, 153 cases. "One CPU" is the files run with `taskset -c 0`, to
model a starved host. "Fixed" is the same runs with the fixes of [E6](#e6-the-recommended-fixes-pass)
applied to scratch copies of the case files.

| Where | Unchanged | Fixed |
| --- | --- | --- |
| Host, full | 3 | 1 |
| Host, files | 30 | 10 |
| Host, files, one CPU | 10 | None |
| GitHub runner, full | 3 | 2 |
| GitHub runner, files | 10 | 10 |

## The cases

Rates are failures in runs of the unchanged cases. Line numbers are at `d877b94`.

| Case | Assertion | Rate | Cause | Evidence | Recommended fix | Story |
| --- | --- | --- | --- | --- | --- | --- |
| UX-072 UX-076 "Each good poll restarts both breaths together..." | `overview-breath.ts:72`, "A good poll restarts the breath (1296 ms, then 1378 ms)" | Host full 3 of 3, files 29 of 30, one CPU 10 of 10; runner 12 of 13 | A race between the case and Playwright's fake clock. The case moves page time 10 s (line 67), then `pollOnce` moves it 20 s in one `page.clock.runFor` (`harness.ts:204`). The poll fires about 10 s into that run. Playwright 1.65.1 puts `AbortSignal.timeout` on its fake clock, so the page's 8 s poll timeout (`public/js/poll.js:62`) fires at page time +8,000 ms in the same run, before the route's answer reaches the page. The poll counts as failed, and `restartBreath()` never runs | [E1](#e1-ux-072-the-poll-is-timed-out-by-the-fake-clock) | Line 70 becomes `pollOnce(ctx, 10_000)`: the 20 s poll then falls at the end of the run, with its timeout past it | #0082 |
| UX-109 UX-110 "Steady polls never fade, blank or flash the page..." | `overview-load.ts:184`, "The page never blanks", `'0.749411' !== '1'` | Host full 3 of 3, files 30 of 30, one CPU 10 of 10; runner 10 of 13 | A race in the case. It reads the body's opacity while the reveal's single 0.2 s fade-in (UX-105, `public/css/base.css:65`) is still running, or has not yet started. `openWith` settles only on the Health box, the warning line and the displays (`overview-kit.ts:40`), never on the body's transition. No poll starts a fade: one transition runs per load, and it ends at 1 | [E2](#e2-ux-109-and-ux-103-the-reveal-fade-is-still-running) | Before `window.__watch()` (line 179), wait in real time until the body's fade has ended; the assertion stays at `"1"` | #0082 |
| UX-179 "GO TO KEYBOARD drops in from above the card area..." | `overview-motion.ts:171`, "Back up.", actual `translateY(0px)` | Host full 3 of 3, files 30 of 30, one CPU 10 of 10; runner 13 of 13 | A race in the case. Its second poll (lines 168 to 169) lands about 75 ms into the first poll's motion. GO TO KEYBOARD's arrival waits 300 ms with `fill: "backwards"` (`public/js/motion.js:226`), so the page measures it (`motion.js:51`) at its starting place above the card area, and the retract distance (`motion.js:167`) comes out 0 | [E3](#e3-ux-179-and-ux-180-the-second-poll-lands-mid-motion) | Wait `GHOST_GONE_MS` (900 ms) of real time before line 168, the wait the case files already use for motion to end | #0082 |
| UX-180 "The GO CODE REVIEW line rises from under the dots..." | `overview-motion.ts:188`, "A count change alone moves nothing.", actual one glide of bravo from `translateY(0.5311279296875px)` | Host full 0 of 3, files 2 of 30, one CPU 0 of 10; runner 13 of 13 | The same race as UX-179. The count-change poll (lines 186 to 187) lands within 115 ms of the start of the first poll's 0.3 s glide. The page's before and after measurements, both taken mid-glide, differed by 0.22 to 0.60 px in 12 traced tries; above the page's 0.5 px "still" threshold (`motion.js:28`, `motion.js:237`) a glide plays. Why two measurements in one task differ by a fraction of a pixel mid-glide was not traced | [E3](#e3-ux-179-and-ux-180-the-second-poll-lands-mid-motion) | Wait `GHOST_GONE_MS` of real time before lines 186 and 189 | #0082 |
| UX-178 "A poll that lands while a card is leaving..." (`overview-motion-edges.ts`) | `overview-motion-edges.ts:52`, "Bravo is mid-exit.", `0 !== 1` | Host full 1 of 3, files 9 of 30, one CPU 3 of 10; runner 0 of 13 | A race in the case. `await first` (line 51) resolves on Playwright's response event, which can come before the page's own `fetch` has resolved and the page has drawn the ghost. In 8 of 30 traced tries the page's `fetch` had not resolved when the case counted; the ghost appeared within 50 ms each time | [E4](#e4-ux-178-the-case-counts-before-the-page-has-drawn) | After line 51, wait in real time, at most 250 ms (inside the 0.3 s exit), until the page has drawn the ghost, then count | #0083 |
| UX-184 UX-185 "STALE to LIVE: the warning line fades out with STALE..." | `status-motion.ts:72` from line 139, "And right after it (777 ms)" | Host full 0 of 3, files 0 of 30, one CPU 10 of 10; runner 0 of 13 unchanged, 0 of 12 fixed | Host load. The page starts the fade-in from the fade-out's `finish` event (`public/js/health.js:122`). On a starved host that event comes 777 to 1,266 ms after the fade-out started, on the browser's animation clock, past the case's 420 ms bound (`FADE_MS` 300 plus `FRAME_SLACK_MS` 120, `status-motion.ts:11` and `:13`). This fits the 2026-12-13 failure; the host's load that day was not recorded | [E5](#e5-ux-184-ux-183-and-ux-103-mainly-on-a-starved-host) | No change to the case. Run the suite on a host with no competing load. A late fade-in on a busy host is what the case exists to catch, so its bound stays measured from the fade-out's start ([Recommendations](#recommendations)) | #0083 |
| UX-183 UX-185 "LIVE to STALE: LIVE fades out over 0.3 s ease-in..." | `status-motion.ts:72` from line 108, "And right after it (667 ms)" on the runner | Host 0 of 3 and 0 of 30, one CPU 1 of 10; runner 1 of 25 (0 of 13 unchanged, 1 of 12 fixed, in the first run after the browser install) | Host load on the host, as UX-184. The runner's one failure, on an idle runner, is not explained: a 667 ms gap in the first run of its job, in a case the fixes do not touch | [E5](#e5-ux-184-ux-183-and-ux-103-mainly-on-a-starved-host) | As UX-184; #0083 also owns the runner failure: before #0084, find why the fade-in came late on an idle runner, or show it does not recur | #0083 |
| UX-103 to UX-106, UX-147 "The page stays hidden until the cards are drawn..." | `overview-load.ts:129`, opacity `'0.793905'` to `'0.893914'` `!== '1'` | Host 0 of 3 and 0 of 30, one CPU 6 of 10; runner 0 of 13 | The race of UX-109 with more slack: the case reads the body's opacity without waiting for the reveal fade, after two polls' worth of real time, which outlasts the fade unless the host is starved. This is the other 2026-12-13 failure | [E5](#e5-ux-184-ux-183-and-ux-103-mainly-on-a-starved-host) | The same wait as UX-109, before line 129 | #0082, with UX-109 ([Story placement](#story-placement)) |

No other case failed in any run here.

## Recommendations

RFC 2119 keywords; the capitals are load-bearing.

- **Every fix MUST stay in `acceptance/ui/`.** No page defect was found, so `public/` MUST NOT change
  for these stories.
- **A time figure in the UX ledger MUST NOT move.** UX-105's 0.2 s, UX-178 and UX-179's 0.3 s and
  UX-183's 0.3 s fades stay as they are. Each fix makes a case wait for the page to finish something
  before it reads, and every assertion keeps its expected value. The only values a fix adds are the
  cases' own: the waits, and `pollOnce`'s 10 s in UX-072.
- **UX-183 and UX-184's 420 ms bound MUST NOT be widened or re-anchored.** UX-183's "then" means the
  new state fades in as the old one goes; a gap that a busy host lengthens is a gap the viewer sees.
- **A T02 fix SHOULD wait on the page's own state, not on a longer fixed pause**, where the platform
  gives one: the body's `getAnimations()` empty, the ghost in the DOM. `GHOST_GONE_MS` is the exception
  the case files already use for motion that runs on real time.
- **A fix SHOULD NOT change a shared helper such as `pollOnce`.** A version that steps the clock 1 s at
  a time and waits on Playwright's `requestfinished` also made UX-072 pass, but that signal comes from
  Node, and [E4](#e4-ux-178-the-case-counts-before-the-page-has-drawn) shows it can come before the
  page has handled the answer; it also made UX-109 pass by accident, by adding real time. The
  one-line change inside UX-072 has neither problem.
- **#0082 MUST give UX-109 its own wait on the fade**, even if another change makes it pass.
- **The suite SHOULD run alone on the host**, one browser run at a time and no other CPU-heavy job,
  as this story's brief required; the one-CPU runs show what load does to UX-184 and UX-103.
- **#0084 (CI runs the browser suite) MUST NOT land before #0082**: on a GitHub runner today, UX-179
  and UX-180 fail in every run, UX-072 in 12 of 13 and UX-109 in 10 of 13. It SHOULD also wait on
  #0083's finding for UX-183, which failed once in 25 runner runs.

### Story placement

The cases split by rate as the epic planned, but two stories in one turn MUST be workable
independently (AGENTS.md, "Releases, turns and stories"), so they SHOULD NOT edit the same file. By
file, the fixes fall into two sets with no file shared:

| Story | Cases | Files |
| --- | --- | --- |
| #0082, fail in every run | UX-072/076, UX-109/110, UX-179, UX-180, and UX-103 to 106/147 | `overview-breath.ts`, `overview-load.ts`, `overview-motion.ts` |
| #0083, fail now and then | UX-178 (edges), UX-183/185, UX-184/185 | `overview-motion-edges.ts`; `status-motion.ts` unchanged |

UX-180 fails in every run on the runner and shares UX-179's file and fix. UX-103 fails only on a
starved host, but shares UX-109's file and fix. Both are placed in #0082 for that reason; the
architect decides. #0083's work is then the UX-178 wait, and UX-183 and UX-184: no case change on
the host, with the suite run alone, and the cause of UX-183's one failure on an idle runner, which
the suite in CI (#0084) would meet.

## Evidence

### E1. UX-072: the poll is timed out by the fake clock

A scratch copy of the page logged each poll. The second poll's `fetch` threw `AbortError: Fetch is
aborted` in the same frame it started, and the breath was never restarted. A scratch case that wraps
`fetch` from an init script and reads the faked `Date.now()` showed, in three of three tries:

```
fetch at page 0 | answered at page 0 (+0) | fetch at page 20000 | AbortError at page 28000 (+8000)
```

That is the 20 s interval's poll at page time 20,000 ms, and the 8,000 ms poll timeout firing inside
the same `runFor`. Playwright 1.65.1's clock defines `AbortSignal.timeout` on the fake clock
(`fakeAbortSignal` in `acceptance/node_modules/playwright-core/lib/coreBundle.js`), and its `runFor`
gives the page one task between timers, so the route's answer from Node can win only rarely here: it
did in 1 of 30 file runs on the host and 1 of 13 on the runner. How often it wins depends on the
machine; see [What was not done](#what-was-not-done). The other cases that poll are not hit because
each poll's 8 s timeout falls after the end of the `runFor` that fired it; UX-196, for one, calls
`pollOnce(ctx, 4000)` with its poll about 2 s in.

### E2. UX-109 and UX-103: the reveal fade is still running

An init script logged the body's transition events against `document.timeline.currentTime`. Three
tries on the host:

| Reveal | `transitionstart` | First steady poll's probe, opacity | `transitionend` |
| --- | --- | --- | --- |
| 93 ms | 166 ms | 283 ms, `0.749411` | 342 ms |
| 99 ms | 163 ms | 272 ms, `0.764131` | 334 ms |
| 96 ms | 173 ms | 285 ms, `0.713095` | 343 ms |

One transition per load, and none after a poll: the page never fades on a poll. The probe simply comes
173 to 190 ms after the reveal, and the fade ends 235 to 249 ms after it. Across all failing runs the
opacity read ranged from `0.125757` to `0.98309` on the host, `0.001149` to `0.974754` on the runner,
and was exactly `0` twice on one CPU, so the probe can also land before the fade has started. The fix
reads the body's computed style before it checks `getAnimations()`, which makes the browser start a
transition that is due, so a fade that has not yet started is waited for too. UX-103's read at line 129
comes after two more polls, which outlasts the fade on an idle host; on one CPU it read `0.793905` to
`0.893914` in 6 of 10 runs.

### E3. UX-179 and UX-180: the second poll lands mid-motion

For UX-179, a trace of GO TO KEYBOARD's animations at the second poll, two tries each:

| Real wait before the second poll | GO TO KEYBOARD at the second poll | Retract recorded | Result |
| --- | --- | --- | --- |
| None (the case today) | Arrival at 72 to 74 ms of its 300 ms delay | `translateY(0px)` | Fails |
| 700 ms | Arrival finished, card in place | `translateY(-155.8px)` | Passes |

For UX-180, a scratch copy of the page logged the overview's before and after measurements in
`play()` at the count-change poll, 12 tries. The first poll's glides were 85 to 114 ms into their
0.3 s run each time, and bravo's top differed between the two measurements by 0.22 to 0.60 px; the
one try above 0.5 px played the stray glide. Twelve more tries of the case's own steps gave the stray
glide in 3 of 12, at 0.504 and 0.583 px. With the motion finished before the count-change poll, the
case passed in every fixed run: 10 of 10 file runs and 2 of 2 full runs on the runner, where the
unchanged case fails every time.

**Not a page defect.** Two polls 0.1 s apart do not happen in use: polls are 20 s apart, and the
closest pair is a timer poll and a return to view. If they did, the page measures what is on screen,
and a card still above the card area has nowhere to retract to.

### E4. UX-178: the case counts before the page has drawn

A scratch case read the ghost count and the page's own event log in one page task, 30 tries:

| Result | Page events when the case counted | Page events 50 ms later | Tries |
| --- | --- | --- | --- |
| Passes | `fetch`, `fetchres`, `ghost+` | The same | 22 |
| Fails | `fetch` only | `fetch`, `fetchres`, `ghost+` | 8 |

In every failure the page had not yet received its `fetch` answer, though Playwright had already
reported the response; the ghost appeared within 50 ms, well inside its 0.3 s exit. No ghost had been
removed early.

### E5. UX-184, UX-183 and UX-103: mainly on a starved host

With the browser held to one CPU (`taskset -c 0`), ten runs of the five files:

| Case | One CPU | Idle host, files | Runner |
| --- | --- | --- | --- |
| UX-184/185 | 10 of 10, gaps 777 to 1,266 ms | 0 of 30 | 0 of 25 |
| UX-103 to 106/147 | 6 of 10 | 0 of 30 | 0 of 13 unchanged, 0 of 12 fixed |
| UX-183/185 | 1 of 10 | 0 of 30 | 1 of 25, a 667 ms gap in the first run of a job |

UX-184 and UX-103 failed on 2026-12-13 and on no idle machine on 2026-12-14. UX-183 failed once on
2026-12-14, on the idle runner, which load does not explain. The evidence fits a busier or smaller
host on 2026-12-13, but the host's load that day was not recorded, so that is an inference.
The one-CPU runs also show that UX-072, UX-109 and UX-179 fail on a slow host as on a fast one: their
races do not close with less speed.

### E6. The recommended fixes pass

The fixes were applied to scratch copies of the four case files below, with every other line and every
assertion of every case unchanged. With them, the five files passed 20 of 20 cases in each of 10 runs
on the host and in 9 of 10 runs on the runner, and the full suite passed 153 of 153 once on the host
and twice on the runner. The one failure was UX-183/185 in the runner's first run, a case the fixes do
not touch ([E5](#e5-ux-184-ux-183-and-ux-103-mainly-on-a-starved-host)).

```diff
--- a/acceptance/ui/cases/overview-breath.ts
+++ b/acceptance/ui/cases/overview-breath.ts
@@ -69,3 +69,5 @@ const breathCases: UiCase[] = [
       assert.ok(before >= WARM_UP_MS, `The breath has run for a while (${before} ms).`);
-      await pollOnce(ctx);
+      // Scratch fix (#0081): the 20 s poll falls near the end of this 10 s run, so the page's 8 s poll
+      // timeout, on the same fake clock, cannot fire before the answer.
+      await pollOnce(ctx, 10_000);
       const after = await inStep(ctx, "after a poll");
--- a/acceptance/ui/cases/overview-load.ts
+++ b/acceptance/ui/cases/overview-load.ts
@@ -91,2 +91,19 @@ async function untilRevealed(ctx: UiContext): Promise<Snapshot> {
 
+/** Scratch fix (#0081): waits in real time until the reveal's fade on the body has ended. Reading the
+ * computed style first makes the browser start a transition that is due but not yet started. */
+async function untilFadedIn(ctx: UiContext): Promise<void> {
+  for (let step = 0; step < 60; step += 1) {
+    // biome-ignore lint/performance/noAwaitInLoops: each step looks, then waits in real time
+    const still = await probe<boolean>(
+      ctx.page,
+      "(cs(document.body).opacity, document.body.getAnimations().length === 0)",
+    );
+    if (still) {
+      return;
+    }
+    await pause(25);
+  }
+  throw new Error("The page was still fading in after 1.5 s.");
+}
+
 const loadCases: UiCase[] = [
@@ -128,2 +145,3 @@ const loadCases: UiCase[] = [
       assert.equal(later.again, 0, "The page fades in once per load.");
+      await untilFadedIn(ctx);
       assert.equal(await probe<string>(ctx.page, "cs(document.body).opacity"), "1");
@@ -178,2 +196,3 @@ const loadCases: UiCase[] = [
       await openWith(ctx, ctx.example("afternoon"));
+      await untilFadedIn(ctx);
       await probe<boolean>(ctx.page, "window.__watch()");
--- a/acceptance/ui/cases/overview-motion.ts
+++ b/acceptance/ui/cases/overview-motion.ts
@@ -167,2 +167,3 @@ const motionCases: UiCase[] = [
       assert.deepEqual([arrive.easing, arrive.duration], ["ease-out", PHASE_MS]);
+      await pause(GHOST_GONE_MS); // scratch fix (#0081): the arrival has ended
       ctx.answer({ body: calm });
@@ -185,2 +186,3 @@ const motionCases: UiCase[] = [
       assert.deepEqual([rise.easing, rise.duration], ["ease-out", PHASE_MS]);
+      await pause(GHOST_GONE_MS); // scratch fix (#0081): the rise and its glide have ended
       ctx.answer({ body: board(ctx, [...two, pick("done", "charlie"), pick("done", "delta")]) });
@@ -188,2 +190,3 @@ const motionCases: UiCase[] = [
       assert.deepEqual(await movesOf(ctx), [], "A count change alone moves nothing.");
+      await pause(GHOST_GONE_MS); // scratch fix (#0081)
       ctx.answer({ body: board(ctx, two) });
--- a/acceptance/ui/cases/overview-motion-edges.ts
+++ b/acceptance/ui/cases/overview-motion-edges.ts
@@ -51,2 +51,6 @@ export const motionEdgeCases: UiCase[] = [
       await first;
+      // Scratch fix (#0081): the page draws the ghost once its own fetch resolves, at most 250 ms here.
+      for (let step = 0; step < 25 && (await ctx.page.locator(".ghost").count()) === 0; step += 1) {
+        await pause(10);
+      }
       assert.equal(await ctx.page.locator(".ghost").count(), 1, "Bravo is mid-exit.");
```

The patch is a proof, not the T02 change: it was not run through Biome or `npm run check`, and its
comments name this story rather than the ledger rows.

## What was not done

- **Terry's laptop was not used.** The MVP's UI suite passed 116 of 116 in WebKit on 2026-11-14,
  against production and `swimcoach-test` rather than `--local public`, with UX-072/076 and UX-109/110
  already in it. The page then polled every 30 s, which puts UX-072's poll about 20 s into a 30 s run
  and its timeout at 28 s, the same race as today. Why those two passed there and fail here and on the
  runner was not established.
- **The full suite ran 3 times unchanged on each machine**, against 30 and 10 runs of the five files.
  A case outside those files that fails rarely would not show in so few full runs.
- **The fixes did not run on one CPU**, and UX-183 and UX-184 have no case fix to run.

## How to reproduce

From the repository root, after `npm ci` and `npx --prefix acceptance playwright install webkit`:

```sh
# The full suite.
node acceptance/ui/run.ts --local public

# The five files. subset.ts is a scratch module outside the repository:
#   import the five arrays (statusMotionCases, breathCases, loadCases, motionCases, motionEdgeCases)
#   and export `cases`, their concatenation in that order, filtered to drop the UX-210 case.
node acceptance/ui/run.ts --local public --cases /path/to/subset.ts

# The same, held to one CPU.
taskset -c 0 node acceptance/ui/run.ts --local public --cases /path/to/subset.ts
```

Run one at a time: two browser runs at once change the very timing being measured.
