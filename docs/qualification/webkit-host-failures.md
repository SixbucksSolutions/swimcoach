# WebKit browser cases that fail on the host

Written 2026-12-14 by `swimcoach v0.07 T01 dev lead (EC2)`, Opus 5.5/high, for story E0.07-T01-S01
(localswim card #0081, release v0.07, epic #0076). The story is diagnosis only: nothing in `public/`,
`acceptance/ui/` or `contract/ux-ledger.md` changed. Every experiment ran on scratch copies outside
the repository; the commands that reproduce them are in [How to reproduce](#how-to-reproduce).
[E7](#e7-ux-183-on-an-idle-runner-mesas-shader-cache-is-empty) and the UX-183 finding were added the
same day by `swimcoach v0.07 T02 dev lead (EC2)`, Opus 5.5/high, for story E0.07-T02-S02 (card #0083).
[E8](#e8-the-suite-in-ci) was added the same day by `swimcoach v0.07 T03 dev lead (EC2)`, Opus 5.5/high,
for story E0.07-T03-S01 (card #0084), when CI began to run the suite.
[E9](#e9-ux-233-getcomputedstyle-runs-ahead-of-the-frame) was added on 2026-12-17, with Opus 5.5/high, for
story E0.10-T03-S01 (card #0095).

**In one line: no failure is a defect in the page.** Five cases race the page: each reads it before
something it started has finished, whether a real-time fade or move, the page's own handling of a
response, or a poll that Playwright's fake clock has already timed out. Four of those also fail on a
GitHub-hosted x86 runner, so they are not peculiar to this host. The other two cases fail on a
starved host, where the browser's own events come late; one of them, UX-183, also failed once in 25
runs on the idle runner, for which an empty Mesa shader cache is the likely explanation
([E7](#e7-ux-183-on-an-idle-runner-mesas-shader-cache-is-empty)). No fix needs a time figure in the UX ledger to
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
| UX-184 UX-185 "STALE to LIVE: the warning line fades out with STALE..." | `status-motion.ts:72` from line 139, "And right after it (777 ms)" | Host full 0 of 3, files 0 of 30, one CPU 10 of 10; runner 0 of 13 unchanged, 0 of 12 fixed | Host load; also an empty Mesa shader cache when it runs early on a fresh machine (E7). The page starts the fade-in from the fade-out's `finish` event (`public/js/health.js:122`). On a starved host that event comes 777 to 1,266 ms after the fade-out started, on the browser's animation clock, past the case's 420 ms bound (`FADE_MS` 300 plus `FRAME_SLACK_MS` 120, `status-motion.ts:11` and `:13`). This fits the 2026-12-13 failure; the host's load that day was not recorded | [E5](#e5-ux-184-ux-183-and-ux-103-mainly-on-a-starved-host), [E7](#e7-ux-183-on-an-idle-runner-mesas-shader-cache-is-empty) | No change to the case. Run the suite on a host with no competing load. A late fade-in on a busy host is what the case exists to catch, so its bound stays measured from the fade-out's start ([Recommendations](#recommendations)) | #0083 |
| UX-183 UX-185 "LIVE to STALE: LIVE fades out over 0.3 s ease-in..." | `status-motion.ts:72` from line 108, "And right after it (667 ms)" on the runner | Host 0 of 3 and 0 of 30, one CPU 1 of 10; runner 1 of 25 (0 of 13 unchanged, 1 of 12 fixed, in the first run after the browser install) | Host load on the host, as UX-184. On an idle runner, an empty Mesa shader cache: when the case is the first thing the first browser of a fresh machine draws, the fade-out's `finish` came 169 to 675 ms late on fresh runners | [E5](#e5-ux-184-ux-183-and-ux-103-mainly-on-a-starved-host), [E7](#e7-ux-183-on-an-idle-runner-mesas-shader-cache-is-empty) | As UX-184. No case change: run the suite with Mesa's shader cache warm, or in the suite's full order, where earlier cases warm it ([E7](#e7-ux-183-on-an-idle-runner-mesas-shader-cache-is-empty)) | #0083 |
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
  and UX-180 fail in every run, UX-072 in 12 of 13 and UX-109 in 10 of 13.
- **#0084 SHOULD run the suite in its full order, and SHOULD warm Mesa's shader cache before it**,
  for example by keeping `~/.cache/mesa_shader_cache` between jobs or by a throwaway browser run
  first ([E7](#e7-ux-183-on-an-idle-runner-mesas-shader-cache-is-empty)). A job that runs the status
  motion cases first on a fresh runner failed UX-183 in 30 of 30 runs and UX-184 in 21 of 30. The
  420 ms bound MUST NOT be widened for it. Done in #0084: CI's `check` job runs the full suite, with
  Mesa's shader cache kept between jobs ([E8](#e8-the-suite-in-ci)).
- **A failed `check` on `main` MUST be re-run only while its commit is still the newest on `main`.**
  Since #0084 a browser case that fails on a push to `main` stops that commit's deploy; a re-run
  after a newer push has deployed would deploy the older commit over it
  ([E8](#e8-the-suite-in-ci)).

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
2026-12-14, on the idle runner, which load does not explain; an empty Mesa shader cache does
([E7](#e7-ux-183-on-an-idle-runner-mesas-shader-cache-is-empty)). The evidence fits a busier or smaller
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

### E7. UX-183 on an idle runner: Mesa's shader cache is empty

Added for #0083. The runner's one failure came in the first run of a job, with the five files' subset,
whose first case is UX-183. Three throwaway workflows on GitHub-hosted `ubuntu-latest` runners, 40 jobs
in all, between 3:23pm and 4:36pm Eastern on 2026-12-14, timed the status motion cases with a scratch
recorder that also noted when the fade-out's `finish` event fired. Each job installed WebKit, then ran
the suite several times in a row on the same runner. A run of the status motion cases alone puts UX-183
first; a full run puts the status and health cases before it.

| Before the run | Runs | UX-183 gap over 420 ms | UX-183 gap | UX-184 gap over 420 ms |
| --- | --- | --- | --- | --- |
| Fresh runner, status motion cases alone | 30 | 30 | 469 to 975 ms | 21 |
| The same runner again, caches warm | 110 | 0 | 300 to 347 ms | 0 |
| OS file cache dropped (`drop_caches`) | 10 | 0 | 300 to 365 ms | 0 |
| `~/.cache` emptied but for the browser | 10 | 9 | 412 to 914 ms | 6 |
| `~/.cache/gstreamer-1.0` alone removed | 10 | 0 | 300 to 339 ms | 0 |
| `~/.cache/mesa_shader_cache` alone removed | 10 | 10 | 457 to 873 ms | 6 |
| Both, OS file cache and `~/.cache` | 10 | 10 | 428 to 897 ms | 7 |
| Fresh runner, full suite | 10 | 0 | 302 to 335 ms | 0 |

The first browser run on a machine creates two caches under `~/.cache`: GStreamer's plugin registry
and Mesa's shader cache. Removing the GStreamer registry changes nothing; removing Mesa's shader cache
alone brings the late fade-in back in every run. In every late run the fade-out's own `finish` event
came late on the browser's animation clock, and in all 420 recorded fade pairs, UX-183's and
UX-184's in each of the 210 runs (the table's 200 and the full-suite jobs' 10 second runs), the page's
fade-in started at the same timeline time as the fade-out's `finish`. So the time goes to the fade-out's
frames, not to the page's handling of `finish`. The likely mechanism, inferred from the cache's name
and the timing rather than measured: with no GPU, Mesa draws WebKit's composited layers in software,
and with an empty cache it compiles WebKit's shaders the first time they are drawn. The host has no
`/dev/dri`; the runner's renderer was not read.

A full run on a fresh runner passed UX-183 in 10 of 10. That fits the status and health cases before
UX-183 drawing first and filling the cache, but no run checked the cache after them. It also fits the
host, whose cache has been warm since its first run, never failing UX-183 when idle.

The host reproduces it. At 5:00pm Eastern, the status motion cases alone ran with Mesa pointed at a new,
empty directory (`MESA_SHADER_CACHE_DIR`), then again with the same directory, three times over. With
the directory empty, UX-183 failed in 3 of 3 runs (454 to 724 ms) and UX-184 in 3 of 3 (707 to
712 ms); with it filled by the run before, both passed in 3 of 3, as they did with the host's own
cache.

Why T01's unchanged runner job passed UX-183 in 13 of 13, files runs included, was not established;
it fits only if that job's first browser run was a full one.

**Not a page defect.** The cost is a one-time compile in a software renderer on a fresh machine, the
same kind of late event as the starved host in [E5](#e5-ux-184-ux-183-and-ux-103-mainly-on-a-starved-host).
The page starts its fade-in on the fade-out's `finish`, as UX-183's "then" asks.

**Not established:** the renderer and which shaders are compiled; why UX-184, the second case, is late
less often than UX-183 (21 of 30 against 30 of 30).

### E8. The suite in CI

Added for #0084. Since PR #88, CI's `check` job (`.github/workflows/ci.yml`) runs
`node acceptance/ui/run.ts --local public` in WebKit after `npm run check`, on every pull request and
every push to `main`: all 153 cases, in the suite's full order, against the checkout's `public/`.
Before the suite it installs WebKit and its system libraries (at first with `npx --prefix acceptance
playwright install --with-deps webkit`; since the stall below, the same work in steps with time
limits) and restores three caches:

- Playwright's browser download, keyed on `acceptance/package-lock.json`.
- The Ubuntu packages WebKit's system libraries need, in `~/.cache/apt-archives`, where an apt
  setting the job writes sends apt's downloads; keyed on the runner image and the lock file, falling
  back to the newest cache of any image.
- `~/.cache/mesa_shader_cache`, keyed on a hash of the runner's CPU model and feature flags, the
  runner image and the lock file, falling back to the newest cache made on the same CPU.

The job prints the runner's CPU model, and the Mesa cache's size on disk before and after the suite,
so a run's log shows whether it started warm, and a warm run whose size does not grow shows the cache
already held what the suite compiled. No case, no bound and nothing in `public/` changed.

**A cold run passes.** The first run, 49410176574 on 2026-12-14 from 5:35pm to 5:40pm Eastern, had
neither cache: a fresh GitHub-hosted `ubuntu-latest` runner (image `ubuntu-26.04`, version
20261129.15.1, x86-64), with no Mesa cache before the suite. It passed 153 of 153, UX-183 and UX-184
included, as the full-order runs of [E7](#e7-ux-183-on-an-idle-runner-mesas-shader-cache-is-empty)
did. The suite took 214 s, the WebKit install 45 s, and the whole `check` job 5 min 26 s, against 35
to 49 s for the five `check` jobs on `main` before it. The Mesa cache was 3,216 KiB on disk after the
suite.

**WebKit's page crashed on one runner reusing a Mesa cache it had not compiled.** Before the cache was
kept per CPU, every job restored the one cache the first run saved. In run 49420421400, attempt 3, from
6:43pm to 7:21pm Eastern, the runner was an Intel Xeon Platinum 8370C. Its first case passed and the other 152
failed: in 151, `page.goto` failed with "Page crashed", and in one, UX-170,
`page.setViewportSize` failed with "Target page, context or browser has been closed". The first
failing case, UX-192, took 33.5 s, each later one about 14 s, and the suite 37 minutes. Its Mesa cache was 3,212 KiB before the suite and after it. The runners that passed with the
same cache fall in two groups:

| Runner CPU | Jobs | Mesa cache after the suite, from 3,212 KiB |
| --- | --- | --- |
| Intel Xeon 6975P-C (1 job) and 6973P-C (1) | 2 | Unchanged |
| AMD EPYC 9V74 (2 jobs) and 7763 (1) | 3 | Grew to 4,184 to 4,212 KiB |
| Not printed: before the job printed its CPU | 2 | Grew to 4,184 and 4,188 KiB |

The first run, which made the cache, did not print its CPU; that the 6975P-C and 6973P-C runners
compiled nothing new suggests it was one of those. Mesa's own cache key told the AMD CPUs apart from it, and they compiled their
own shaders, but not the 8370C, which appears to have run the cached ones: its cache did not grow. The likely mechanism, inferred and not
measured: Mesa's software renderer compiles shaders to machine code for the CPU it runs on, and the
cache held code for a newer Intel CPU that the 8370C cannot run. The cache key now includes the CPU,
so no job runs shaders compiled on another CPU.

A throwaway workflow tested it, 49428597948, from 7:23pm to 7:53pm Eastern, deleted with its branch
after the run. One seed job, on an Intel Xeon Platinum 8573C, ran the suite with an empty Mesa cache
and saved it. Sixteen jobs then ran the suite twice each, once with an empty cache and once with the
seed's: on Intel Xeon 6975P-C (4 jobs) and 8573C (2), and AMD EPYC 7763 (3), 9V74 (4) and 9V45 (3).
All 32 runs passed 153 of 153, and the browser exited without a signal. No job landed on an 8370C, so
the probe neither reproduced the crash nor ruled out a crash on the 8370C with an empty cache. It
was a weak test of the suspected mechanism: the only Intel runners that could reuse the 8573C seed
were the newer 6975P-C, so no job ran code compiled on a newer Intel CPU on an older one. It showed
only that a cache made on one CPU is not by itself fatal on another.

**Ten runs on `8f90ac3` pass.** Run 49429295792, on `8f90ac3`, ran ten times on
2026-12-14 between 7:28pm and 8:22pm Eastern, the first from the push and nine re-runs. Every one
passed 153 of 153: 1,530 case runs, no failure, so each case passed 10 of 10. Each started with the
Ubuntu packages cached (226 packages, nothing downloaded).

| Attempt | Runner CPU | Mesa cache before, after (KiB) | Install | Suite |
| --- | --- | --- | --- | --- |
| 1 | Intel Xeon 6975P-C | None, 3,220 | 38 s | 214 s |
| 2 | Intel Xeon 6975P-C | 3,216, 3,216 | 33 s | 211 s |
| 3 | AMD EPYC 9V74 | None, 3,236 | 37 s | 218 s |
| 4 | AMD EPYC 9V74 | 3,232, 3,248 | 31 s | 217 s |
| 5 | Intel Xeon 6975P-C | 3,216, 3,216 | 37 s | 213 s |
| 6 | AMD EPYC 7763 | None, 3,260 | 21 s | 234 s |
| 7 | AMD EPYC 9V74 | 3,232, 3,232 | 25 s | 215 s |
| 8 | Intel Xeon Platinum 8573C | None, 3,232 | 25 s | 234 s |
| 9 | Intel Xeon Platinum 8573C | None, 3,236 | 21 s | 222 s |
| 10 | AMD EPYC 9V45 | None, 3,264 | 18 s | 208 s |

Six of the ten started with no Mesa cache, the first job on each CPU, and passed. Attempts 8 and 9
ran on the same CPU model but hashed to different keys, so their feature flags differ; each saved its
own cache. A warm run on its own CPU grew the cache by 16 KiB at most. Each `check` job took 4 min
33 s to 5 min 18 s.

Before `8f90ac3`, the suite ran on runners nine more times on earlier commits of the pull request:
eight passed 153 of 153, and one is the crash above, 1 of 153. After `8f90ac3` the pull request
changed no code and, in the workflow, only comments and the Playwright cache's key, which now carries
the runner image; the final head's own run is the evidence for that key.

**What the longer `check` changes.** `deploy` needs `check`, so a push to `main`, a docs push
included, now deploys about 5 minutes after it lands rather than about 45 s. A browser case that
fails on a push to `main` fails `check`, and that commit does not deploy: production stays on the
commit before until the job is re-run or another push passes. A re-run on `main` MUST only be done
while that commit is still the newest on `main` ([Recommendations](#recommendations)): after a newer
push has deployed, a re-run of the older commit would deploy it over the newer one. On a pull
request, a newer push now cancels the older run. On `main` a newer push waits behind the running
one, so a deploy never stops half way; GitHub keeps one waiting run per group, so a third push
cancels the waiting second, whose commit the third includes.

**Why the Ubuntu packages are cached.** WebKit's system libraries are about 190 MB of Ubuntu
packages. In run 49413588883, attempt 1, on 2026-12-14 from 5:54pm to 6:22pm Eastern, the mirror
(`azure.archive.ubuntu.com`) served them at 132 kB/s on average: the install took 1,460 s, and the job
finished 1.5 minutes inside its limit, then 30 minutes and now 45. In the next cold run,
49419146967 at 6:25pm, the same 190 MB came in 3 s. With the packages cached, a job still runs
`apt-get update` and downloads any package the mirror has updated since, so a mirror that fails or
crawls can still fail `check`, as a failed `npm ci` does, but no longer through the whole 190 MB.
Before the cache is saved, `apt-get autoclean` drops packages the mirror no longer serves, so the
cache keeps only current versions. When apt does download a package, it warns that it downloads
as root, because its `_apt` user cannot read the runner's home directory; the install goes on, and
the cost is that apt does not drop its privileges for the download. None of the ten final attempts
downloaded a package, and none has the warning.

**A slow mirror held the first run on `main`, so the downloads now have time limits and retries.**
Run 49588365901, attempt 1, on 2026-12-15 from 11:22am Eastern, started with no caches, because a
pull request's are not shared with `main`. Its install step ran 28 min 39 s, until the architect
cancelled the run before any deploy. Its log shows a crawl, not a hang: `azure.archive.ubuntu.com`, the
mirror of run 49413588883, had served 187 of 190 MB at 110 kB/s on average. Attempt 2 passed in
5 min 19 s, deployed, and filled `main`'s caches. Why that mirror crawls at times is not known.

The install step now does what Playwright's one command did, in parts:

| Part | Limit for each try |
| --- | --- |
| `apt-get update` | 60 s |
| Download of WebKit's Ubuntu packages, which installs nothing (`--download-only`) | 180 s, then 300 s for a retry |
| Install of those packages from disk (`--no-download`) | None, and no retry |
| Playwright's WebKit and FFmpeg download | 120 s, then 240 s for a retry |

Each download gets three tries. Only downloads are stopped, so apt never leaves dpkg half way or its
lock held, and the packages a try finished stay on disk for the next. After the first try the step
drops the first line of the runner image's own mirror list, the cloud's mirror, which leaves
Ubuntu's `archive.ubuntu.com` and `security.ubuntu.com`; apt checks each package against Ubuntu's
signed index, whichever server sent it. After the last try `check` fails with an error that says
which download failed, how, and where its output is. At worst the timed parts take 27.5 minutes of
the job's 45. (Until #0101 the error named a slow mirror or a slow Playwright server as the likely
cause, whatever had failed; Playwright's retries had 120 s too, and the worst was 23.5 minutes.) The
packages of a failed job are not kept for its re-run: the cache is saved only when a job passes.

A throwaway workflow tested the final step on runners, 49599668811, on 2026-12-15 from 12:14pm to
12:28pm Eastern, deleted with its branch after the run. A crawl was forced with a local server that
passed the files on at 110 kB/s: the packages only, not apt's index files, so no test made
`apt-get update` slow.

| Job | What happened | Install step | Suite |
| --- | --- | --- | --- |
| Cold, no caches | 190 MB in 5 s, on the first try | 39 s | 153 of 153 |
| Warm, the cold job's caches | 224 packages cached, 76 kB to download from this runner's AWS mirror | 44 s | 153 of 153 |
| First mirror crawls | Stopped at 180 s; the retry took the other 171 MB from `archive.ubuntu.com` in 50 s | 279 s | 153 of 153 |
| Playwright's server crawls once | Stopped at 120 s; the retry took about 6 s | 160 s | 153 of 153 |
| Every mirror crawls | Three tries, then `check` failed with the error of that time, which blamed a mirror | 799 s | Not run |

An earlier round, 49596974761, from 12:01pm to 12:12pm, gave the retries 180 s too. In it a runner's
real Azure mirror crawled unforced, 13 MB in 180 s, and the retry took the other 177 MB from
`archive.ubuntu.com` in 30 s. In another of its jobs `archive.ubuntu.com` itself served about 147 MB in
180 s, and the third try finished; that is why a retry now gets 300 s.

**The step reads Ubuntu's package sources only (#0101).** GitHub's image also lists Microsoft's
package source, which this job installs nothing from, and `apt-get update` fails when a source answers
with an error such as 403. On 2026-12-16, in the first attempt of run 49916058936,
`packages.microsoft.com` answered 403 on all three tries, and `check` failed before the browser suite
ran, with an error that blamed an Ubuntu mirror. An apt setting the job writes now makes apt read
`/etc/apt/sources.list.d/ubuntu.sources` and no other source file, and the log lists what it reads. If
an image ever lacks that file, apt reads every source as before, and the job warns.

**How the caches age.** A cache that a pull request saves is scoped to that pull request, so the first
push to `main` after PR #88 merged ran cold: attempt 1 stalled, as above, and attempt 2 saved the
caches every later pull request restores. Mesa's is saved once per CPU, so the first job on each CPU model runs cold,
and GitHub hands out at least six models. A key that hits exactly is never saved again, so shaders
that a later change to `public/` first compiles are not kept until the runner image or the lock file
changes the key. Mesa itself comes from the job's apt install, not the image (26.2.4 unpacked over
the image's 26.0.8 in the crashed job's log), and Mesa keys its entries by its own build: a Mesa
update the mirror ships between image versions leaves the exact key's cache cold, and since the key
still hits, the job does not save the shaders it compiles, until the image or the lock file changes
the key. Playwright's browser cache carries the runner image in its key too, because the browser
build's directory names no Ubuntu release.

**Not established:**

- Why the 8370C crashed. The cross-CPU cache is the suspect because that runner alone reused the
  cache without compiling and alone crashed, but no run reproduced it. If WebKit crashes on that CPU
  with an empty cache too, CI will show it again: a job whose cases fail with "Page crashed".
- Whether the Mesa cache by itself, without the suite's order, keeps UX-183 on time on a fresh
  runner, or whether the order by itself is enough in every run: every CI run here ran the full
  order, so neither safeguard was tested alone in CI.

### E9. UX-233: getComputedStyle runs ahead of the frame

Added for #0095. The first UX-233 case in `overview-breath.ts` failed in 2 of about 41 CI runs on
2026-12-16 (runs 49904925888 and 49924537279), both on the last line of `noJump`: the LIVE dot's opacity
was 0.0107 and 0.0117 brighter after the poll than before it, where 0.01 was allowed.

**The page does not jump; the two readings are of different instants.** Measured on this host, idle, in
WebKit 2388, with scratch cases that polled over and over on one page:

- **The breath's time is exact.** Over 60 landings the dot's `currentTime`, taken within its 2 s cycle, differed from
  the place it would have reached with no poll by 0.000 ms at most.
- **The opacity is not the opacity of that time.** `getComputedStyle` was up to 0.0175 away from what
  the keyframes give for the breath's `currentTime`, before the poll (48 of 60 reads off by more than 0.001) as
  well as after it (41 of 60). Turned into time, it was ahead every time, never behind: by 0 to 17 ms,
  6 ms at the median before the poll and 8 ms after. So the first guess, that it gave the frame before, was the wrong
  way round.
- **It moves while the page's clock stands still.** In one page task, with nothing changed, six reads gave
  0.581, 0.588, 0.598, 0.602, 0.604 and 0.608 while `currentTime` read 435 each time. A second element with the same
  keyframes at the same time, made in that task and so not yet drawn by the compositor, read 0.572 each
  time, which is the keyframes' value.
- **The old assertion failed once in those 60 landings**, on the idle host: the opacity rose by 0.0111 with
  the document's timeline and the breath's `currentTime` both unmoved.

So `currentTime` is the last frame's, and for an animation the compositor runs, WebKit works the computed opacity
out for the moment of the call. The case compared two such moments and allowed only for whole frames between them.

**The fix** compares what is exact: the breath's `currentTime` against the browser's animation clock, to 1 ms as
before, and, in place of the opacity, everything else that paints the dot and GO TO KEYBOARD: the breath
MUST be the only animation on each, with the same keyframes and cycle before and after the poll. Both UX-233 cases
that use it fail on a page whose poll sets the breath back to its start ("The dot goes back by whole
cycles: expected 2000 within 1, got 2700"), on one that shifts it by 20 ms, and on one that keeps its
time but fades the dot in again over it.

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
