# Resume point

First written 2026-11-13 and kept current since, so the next session starts exactly here. RFC 2119
keywords; the capitals are load-bearing. **Read this first, then `AGENTS.md`.**

## Next: swimcoach moves to a keeper on the laptop and an architect on EC2 (2026-11-30)

- **Terry approved, relayed by the agentspace keeper:** swimcoach is to run like agentspace and
  ItineraryWatch (agentspace D126). The laptop session in `C:\Projects\swimcoach` becomes swimcoach's
  keeper. It starts a swimcoach architect on swimcoach's own EC2 host, and the architect runs the
  dev leads there.
- **The host starts fresh:** a new `agentspace-host-swimcoach`, operator alias
  `agentspace-host.swimcoach`, stable alias `agentspace-project.swimcoach`. The old box (`agentbox`)
  is retired with nothing carried over. Nothing of swimcoach's was on it: every swimcoach commit is
  on GitHub, and no swimcoach agent worked there.
- **Blocked on agentspace:** its rename story, which removes the old box's special cases, has to
  land before the host can be made. Agentspace's keeper (`Agentspace Inception keeper (laptop)`)
  messages this session when it does. Nothing on swimcoach's side starts before then.
- **Then, in order** (K is agentspace's keeper, S is swimcoach's, T is Terry):
  1. S: the architect's long-lived lease, from the laptop:
     `%USERPROFILE%\.agentspace\bin\agentspace.exe lease create --project swimcoach --size s`.
     Renew it before it expires. A lease ID or alias MUST NOT be printed. If the CLI refuses
     project `swimcoach` (agentspace D54), adding it takes Terry's yes.
  2. K: sync the host, and grow its disk for Node, workerd and Playwright, bringing Terry the sizes.
  3. T, walked through by S one step per message: `agentspace-operator status -Host swimcoach`, ssh
     in, `claude` (the URL-and-code option), `gh auth login` (agentspace README, "Signing in on a
     new host").
  4. S or K: clone `SixbucksSolutions/swimcoach` to `/home/ubuntu/swimcoach` and set git's identity
     to `main`'s, without printing it.
  5. T: an SSH connection in the Claude app, host `agentspace-project.swimcoach`, folder
     `/home/ubuntu/swimcoach`. S first checks
     `ssh -o BatchMode=yes agentspace-project.swimcoach true` from the laptop.
  6. S: start the architect with `start_session`, target ssh, named with the project prefix:
     `swimcoach Architect (EC2)`, and dev leads `swimcoach <release> <turn> dev lead (EC2)`.
  7. S: write a keeper handoff, an architect handoff, and an AGENTS.md roles section. The models are
     ItineraryWatch's `docs/handoff-start.md` and `docs/handoff-architect.md`, and agentspace's
     `docs/handoff-v1.0-keeper.md` and `docs/handoff-v1.0-architect.md`. A session MUST NOT open
     `SixbucksSolutions/ItineraryWatch-legacy` or anything else of the earlier ItineraryWatch
     project (a clean-room rule).
- **Sessions talk by cross-session messaging** (Terry's global CLAUDE.md, 2026-11-30), not the
  webdis queue. Anything that matters MUST also be written in a repository or on a card.

## Earlier resume point (2026-11-20; cards #0052 to #0062)

- **Nine cards shipped since 2026-11-15, and Terry completed every one.** Code went card, branch,
  PR, two review votes (the lead's and an independent `Opus 5.5/high` subagent's), auto-merge, deploy;
  #0055 was docs only and went straight to `main`:

  | Card | PR | Change |
  |---|---|---|
  | #0052 | #68 | `scripts/localswim.ps1` runs the live service in `C:\Projects\localswim` |
  | #0053 | #69 | It finds the service receipt in `%LOCALAPPDATA%\localswim-v2` first |
  | #0054 | #70 | `scripts/localswim.sh` for agents on agentspace (Linux) |
  | #0055 | none | AGENTS.md: two review votes, the lead merges with auto-merge, lead-only docs pushes |
  | #0056 | #71 | agentbox renamed agentspace in docs and the localswim scripts |
  | #0059 | #72 | The page holds a Screen Wake Lock while in view (UX-212); passed on Terry's phone |
  | #0060 | #73 | It lets the lock go after 30 minutes untouched, against OLED burn-in (UX-213) |
  | #0061 | #74 | `scripts/localswim.ps1` reads the Bot credential from `bot.json`, not `bot.xml` |
  | #0062 | #75 | UX-213's phone check recorded as passed |

  #0057 and #0058 were agentspace's throwaway lease checks, archived. The UX ledger is at 213 rows,
  60 superseded.
- **Nothing waits on Terry; nothing is in flight.** UX-213's phone check passed on 2026-11-20 and is recorded by #0062
  (PR #75): with Auto-Lock at 30 s, the page locked after 30 minutes untouched, and a touch extended
  it. A Bot-made card in Backlog, such as #0060 and #0061, waits for Terry to move it to In Progress;
  the agent then moves it to Ready for review.
- **The Backlog rule below still binds, and was broken on 2026-11-19:** #0060 was created in Backlog
  instead of Ready For Work, and Terry had to move it out by hand. An agent MUST create a card it will
  work in Ready For Work.
- **Decided and not to be re-proposed:** a 1 px page shift against burn-in was built and dropped
  before review (#0060). Terry: "most pixels that aren't black are the same color"; a solid block
  wears evenly however it moves, so a shift only softens a ghost's edges. The 30-minute cap does the
  work. Rotating between displays was rejected too: the header does not move, and it would switch the
  display while Terry reads it.
- **The watcher reads `bot.json` too** (localswim board card #0616, watcher commit `7444b0f`). localswim
  PR #13 moved the launch credentials from Export-Clixml XML to JSON; the spec is in
  `C:\Projects\localswim\docs\windows-operations.md`, "The service receipt and credential files".
- **The `swimcoach` board's lanes for moves:** In progress is `a1e1c1f7-f109-4290-acae-468d89e08ffb`,
  Ready for review is `f8ff48db-d7d8-4664-8d4f-7ad16901f4c3`. `scripts/localswim.ps1 board get --view
  lanes <board>` lists them; a plain `board get` does not.
- **Working notes:**
  - Biome's `all` preset includes its Qwik rules: an arrow function assigned to a `const` trips
    `useQwikValidLexicalScope`, so page and test code uses `function` declarations. Functions and
    `describe` blocks MUST stay under 50 lines (`noExcessiveLinesPerFunction`); shared test helpers go
    in a `*-stand-ins.ts` file.
  - happy-dom has no `navigator.wakeLock`, so the controller tests take `keepAwake`'s "not offered"
    path; `test/page/wakelock*.ts` use their own stand-ins.
  - A side session started without its own worktree shares `C:\Projects\swimcoach`, and can leave it
    on a card branch that GitHub deletes at merge. After such a session merges, switch back to `main`
    and pull.
- **Still open from before:** the fake-data motion test (below, "Next").

## Earlier resume point (2026-11-15, evening; cards #0044 to #0051)

- **Eight cards shipped and Terry completed every one; nothing is in flight.** Each went card, branch,
  PR, independent `Opus 5.5/high` review, squash-merge, deploy, Ready for review, and Terry checked
  most on his iPhone:

  | Card | PR | Change |
  |---|---|---|
  | #0045 | #61 | Alerts-on bell inverted: a bold `--bg` bell on a `--text` disc (UX-191) |
  | #0046 | #62 | No clock in the Status line; the iPhone shows the time (UX-192 to UX-195) |
  | #0047 | #63 | Poll every 20 s (UX-196 to UX-198), worked in parallel in its own session |
  | #0048 | #64 | Mark 34 px, wordmark 22 px; a tap on them goes to the overview (UX-199, UX-200) |
  | #0049 | #65 | Mark and wordmark, LIVE box and bell share one 34 px height (UX-201, UX-202) |
  | #0050 | #66 | LIVE shows no age; OFFLINE 75 s after the last good poll; STALE kept (UX-203 to UX-209) |
  | #0051 | #67 | The LIVE dot breathes 80 s, outlasting the LIVE window (UX-210, UX-211) |

  #0044 was the bell card created in Backlog by mistake, archived and re-created as #0045. The UX ledger
  is at 211 rows, 59 superseded.
- **Card lanes (Terry, 2026-11-15): Backlog is reserved for Terry.** An agent MUST create a card it
  will work in Ready For Work, never Backlog; a Bot-made Backlog card cannot be moved out (HTTP 403)
  and is archived and re-created in Ready For Work instead.
- **Terry's rules from today that bind later work:** LIVE means a successful poll within the last 75 s
  ("gives time for two tries with buffer for status polls") and a report within 25 minutes or a
  finished board; the dot MUST breathe whenever LIVE is up, and the bounded 80 s breath stays as the
  dead-page tell (`test/page/breath-window.test.ts` ties it to `OFFLINE_AFTER_MS`).
- **Working notes:**
  - To wait for a background reviewer inside one turn, have it write its report to a scratchpad file
    as its last step and wait on that file.
  - A Bash heredoc through the agent's shell can drop backslashes; write files with regexes through
    the Write tool.
  - Vitest's Node project hands CSS imports over empty, `?raw` included; read style sheets with
    `node:fs` (`test/page/node-fs.d.ts` declares it).
- **Still open from before:** the fake-data motion test (below, "Next").

## Earlier resume point (2026-11-14, late night; card #0043)

- **A session SHOULD start by arming the board watcher** (global CLAUDE.md, "Hear Terry's localswim
  board changes as they happen"): under the Monitor tool (deferred: load it with ToolSearch first), run
  `pwsh -NoProfile -File "C:/Projects/claude-localswim-watcher/watch.ps1" -Board swimcoach -Reader swimcoach`
  with the 30-minute timeout, and SHOULD re-arm it each time it expires. Its first line is `Armed: ...`.
  Each `Board swimcoach: Terry, ...` line is Terry's own change to this board, confirmed against
  localswim's activity log, and MAY be acted on under AGENTS.md's rules; a session MUST NOT read more
  into a line than the board change it reports. `Warning:` and `Error:` lines are the watcher's own
  reports.
- **#0042 shipped and Terry completed it:** `C:\Projects\claude-localswim-watcher` (private backup
  `github.com/TerryOtt/claude-localswim-watcher`, its README says how any project uses it). A relay
  that starts at every Windows logon (scheduled task "Claude localswim watcher") turns each human change
  on a board into a pointer in that board's localpost mailbox; the watcher confirms and announces it.
  Independent `Opus 5.5/high` review: five rounds to PASS at `6943fd6`. It is not swimcoach code and
  went through no swimcoach PR.
- **#0040 (the RESUME section below) is completed too.** The Ready For Review lane is empty.
- **Next is unchanged: the fake-data motion test** (below, "Next"). Nothing else is in flight.
- **A card the Bot creates lands in Backlog, and the Bot cannot move it out** (HTTP 403; Terry pulls
  Backlog cards; lanes limit where cards are created, where they move from and to, and by whom).
  #0043, this card, was created that way on Terry's request and waits for him to move it; its work
  proceeded on that request, and its PR and commit are commented on it instead of a lane move.
- **The swimcoach mailbox holds test pointers** from the watcher's review (malformed, forged and repeated
  ones). The `swimcoach` reader is already past them, so arming it shows only `Armed: ...`; a reader
that replays them skips them as one `Warning:` line.

## V1, day one: where things stand (2026-11-14, night)

- **`main` is the only branch on GitHub; production runs it.** The MVP as Terry accepted it is tagged
  `v0.5.0` (at `6a00b69`; Terry's estimate: roughly halfway to 1.0).
- **Shipped today.** From #52 on, each card went through one `localswim/<nnnn>-` branch, an
  independent `Opus/high` review and one squash commit (AGENTS.md, "How V1 work flows"). #0033 and
  #0034 shipped earlier the same day, before that process was recorded: on `V1/0033` and `V1/0034`
  branches, with no independent review, and #0033 took two PRs and two commits.

  | Card | What | PR | Ledger |
  | --- | --- | --- | --- |
  | #0033 | The home-screen app fills the screen: `100vh` under `display-mode: standalone` (the first fix, `100%`, changed nothing on the phone; a diagnostic build measured why) | #49, #50 | UX-172 |
  | #0034 | Done milestones leave the grid for a slate "GO CODE REVIEW · N" line above the dots; "Nothing running." when all are done | #51 | UX-173 to UX-176 |
  | #0035 | Card motion: projects arrive from the left and leave to the right, GO TO KEYBOARD drops from the top, the GO CODE REVIEW line rises from the bottom, the 3/6 resize glides | #54 | UX-177 to UX-182 (UX-182 since superseded by UX-190) |
  | #0036 | The Health box fades between states; the displays' gray eases (authored by a subagent in a worktree) | #56 | UX-183 to UX-186 |
  | #0037 | A display whose project leaves while it is on screen stays, dims, says "off the board" and returns by itself after 5 s | #58 | UX-187 to UX-190 |
  | #0038 | Agent worktrees under `.claude/worktrees/` are ignored by git and Biome | #55 | - |
  | #0039 | Merge `main` up, squash-merge down; several branches at once (AGENTS.md) | #57 | - |
  | #0019, #0020 | Records: V1's work flow (AGENTS.md); device check step 8 passed | #52, #53 | UX-171 |

- **Next (Terry, 2026-11-14): "We'll test it out with some CLI faked data tomorrow."** Terry
  reviewed and completed #0033 to #0039; none of the motion has been seen on his phone yet. The
  production board is empty (he had the localswim V2 "New UI" milestone stopped after it passed
  review), so the test starts from nothing: post a few clearly fake milestones through the CLI (a
  `zz demo` project, as at the MVP-08 phone check), then make them arrive, go red, go done and stop
  while he watches, and `stop` every one of them afterwards.
- **Verification on `main`:** Vitest 1,486; the UI suite 136/136 (`--local public`, WebKit, run on
  #0037's head `f7787c7`; later commits changed comments and one unit-test title); the API suites
  last ran at `4f7237f`
  (full 68/68 on `swimcoach-test`); no API code has changed since.
- **Ledger:** 190 rows, 37 superseded, 2 retired. V1's rows are area O, UX-172 to UX-190; the next
  free ID is UX-191. UX-182 is superseded by UX-190 (scoped to the overview).
- **Decided today, recorded where they bind:** the overview stays 3/6 for V1, since Terry runs at most
  three projects at once (concept.md section 3.2); meaningful content changes SHOULD animate, and
  motion fires only on a real change (brand.md section 6); sideways motion means a project did it and
  vertical means swimcoach did it (ledger UX-177 to UX-181, brand.md section 6); red means blocked, so a future "done is a call" needs an
  action color of its own (concept.md section 8, item 15, open); the good-news green's full-opacity
  rule holds at rest (brand.md sections 5 and 6, AGENTS.md).
- **Backlog, waiting for Terry to pull:** #0021 to #0031 as before, plus #0041 (glide the slots when
  the warning line comes and goes, the follow-up #0036 named).
- **How the day's work actually ran, for the next agent:**
  - The independent review is worth its cost: it caught two visible motion bugs, a ledger
    self-contradiction, a rule left absolute in three places, and a CI failure assumed to be a pass.
  - An agent MUST NOT claim a full UI count without a full run on that head; a partial rerun is not
    the suite.
  - Parallel work ran in worktrees (outside the checkout or under `.claude/worktrees/`, each with its
    own `npm ci`); the branch that merges second merges `main` again first.
- **Loose end:** `.claude/worktrees/agent-a117e3f395d69ab23`, #0036's author's worktree, is left behind
  and locked by the agent harness, and it still holds the local branch
  `localswim/0036-animate-health-changes` (squash-merged as PR #56; deleted on GitHub). Git and Biome
  ignore the folder; it is the harness's to remove, and an agent SHOULD NOT force-unlock it.

## V1 started (2026-11-14, evening)

- **V1's process is settled (card #0019, Terry, 2026-11-14); `AGENTS.md`, "How V1 work flows", is
  the rule.** In short: one `localswim/<nnnn>-<short-description>` branch per card and a pull
  request to `main` for every code change; the lead's own review and an independent `Opus/high`
  vote (the latest Opus) MUST both approve; then the lead posts the approval and turns on
  auto-merge, GitHub squash-merges once CI's `check` passes, CI ships it, and the card goes to
  Ready For Review for Terry. Only the lead pushes to `main` directly, and only docs-only changes;
  a subagent never does (card #0055, 2026-11-16).

- **Terry accepted the MVP (2026-11-14 evening: "Accept, all rows Yes").** MVP-12 is done. All 136
  live UX ledger rows changed from `Pending` to `Yes` and are V1's requirements; the 35 superseded or
  retired rows are unchanged. Card #0017 records it. Device check step 8 (#0020) and the first real
  agent's full turn were still open at acceptance, as observations, not gates. Step 8 passed later
  that evening: "Still no sign in, straight to the board" (Terry, card #0020; UX-171).
- **V1's bar is stick time** (Terry, 2026-11-14, card #0018): "Basically it needs stick time. We
  rushed to prod with an MVP now I want to see what I like and what I want to add, change, or
  remove." V1's work is what Terry decides from using the board. Agents SHOULD turn each of his
  observations into a card promptly and MUST NOT start the proactive Backlog work (the qualification
  gaps, #0021 to #0023; threshold tuning; push updates) unless he pulls it. A change of mind about a
  `Yes` row goes through the ledger's supersede rule, never a rewrite.

- **V1 work is tracked as cards on the `swimcoach` board of Terry's shared localswim service**
  (Terry, 2026-11-14: reuse the existing board). Board `62728944-eac7-482c-bd46-4d8f206e5381`; its
  #0001 to #0016 are the retired chatops design's, all Completed and kept as history. V1's cards start
  at #0017. The decisions that blocked V1 went to Needs Terry (#0017 acceptance, #0018 V1's quality
  bar, #0019 branch and review process, #0020 device check step 8); proposed work and the decisions
  that can wait sit in Backlog.
- **Every localswim call on Windows MUST go through `scripts/localswim.ps1`**, which runs the CLI
  as Bot with the token at Process scope for one run (Terry granted reading the Bot credential,
  2026-11-14). The
  service runs from `C:\Projects\localswim`, its code, at `127.0.0.1:8811`, with its data in the
  localswim state store. The script reads the service receipt from
  `%LOCALAPPDATA%\localswim-v2\service.json`, where Terry moved it on 2026-11-15 so a `git clean` in
  the localswim repo cannot delete it, and falls back to the repo's old `runtime\service.json` (card
  #0053). `C:\Projects\localswim-v2`, the earlier installed build, is retired and kept in
  `C:\Projects\localswim-recovered` (Terry, 2026-11-15, card #0052). The live Bot and human
  credentials still live under `%LOCALAPPDATA%\localswim-v2\credentials`, named by the receipt's
  `credential_directory`; they MUST NOT be removed with the retired build. Bot MAY create cards in
  Ready For Work, Blocked and Needs Terry and move them up to Ready For Review; Backlog is Terry's
  (2026-11-15), and only Terry moves a card to Completed.
- **On agentspace (Linux), every localswim call MUST go through `scripts/localswim.sh`** (card
  #0054, 2026-11-16). agentspace is Terry's Graviton EC2 agent host, named agentbox until card
  #0056 (`C:\Projects\agentspace`, public repo `SixbucksSolutions/agentspace`, built as recorded in
  its `docs/how-it-was-built.md`). Its SSH entry forwards the laptop's board to the box's
  `127.0.0.1:8811` only while Terry is connected; each connection sends the current Bot token to the
  box, and the box's `localswim` wrapper, which the script runs, sets it for one run. When the board
  is unreachable the wrapper refuses, and the agent MUST stop and report rather than work without a
  card. The Bot permissions above apply on the box too.
- **The board in a browser:** `http://127.0.0.1:8811/board/62728944-eac7-482c-bd46-4d8f206e5381`.
  Since 2026-11-15 the service runs the build in `C:\Projects\localswim`, which answers both
  `/board/<id>` and the earlier `/boards/<id>` (checked by the PR #68 review).
- **Baseline re-verified at `4f7237f`:** `npm run check` (1,470 tests), API `--suite full` on
  `swimcoach-test` 68/68, UI 118/118 on both Workers. API `clock-free` on production was skipped on
  purpose so no `zz acceptance` card lands on the live board beside a real agent.
- **The first real agent's schedule fires:** after the hand-sent 3:20 PM report, every report landed
  on the :x0 mark to the second (3:30 to 4:30 PM at least). Card #0026 closes the idle-thread
  requirement as OBE if that holds.

## Handoff to V1 (2026-11-14, evening)

- **`mvp/integration` is deleted** (Terry, 2026-11-14: "Go ahead and delete mvp branch"), locally and
  on GitHub, at `4f7237f`, where it equaled `main`. `main` is the only branch. The MVP's relay rules 7
  and 8 (`mvp-staffing-plan.md`) name that branch; how V1 branches and integrates is for the V1 agent to
  settle with Terry.

- **The sequence is MVP, then V1, then V2** (Terry, 2026-11-14): "V1 is semi-stable and V2 will be
  rewrite"; "V1 will extend MVP code". The next agent is the V1 dev agent; it works on this codebase.
  Recorded in `docs/concept.md` section 14 and `AGENTS.md`.
- **A knowledge-transfer document** for that agent was written outside the repo, at
  `C:\temp\swimcoach-v1-handoff.md`, at Terry's request, and reviewed by an Opus 5.5 reviewer. The repo
  outranks it wherever they differ.
- **Open for Terry before V1 builds:** whether V2 reproduces the MVP's behavior or V1's (the
  contract and qualification record say "the MVP's" today); whether the MVP's scope rule ("kick the
  tires", punt aggressively) also binds V1; whether V1 keeps the MVP's branch and review process;
  `estimate_hours` (D2, `contract/README.md` "Open for Terry" item 1); and acceptance itself.
- **First real agent, observed 2026-11-14:** localswim V2 UI (`codex` / `localswim V2` / `New UI`)
  reported at 2:52, 3:13 and 3:20 PM, **all sent by hand**: its Codex automation, set for every 10
  minutes on the :x0 marks, did not fire at 3:00 or 3:10. Its own diagnosis: Codex appears not to run a
  scheduled wakeup while the thread is mid-turn. Reporting that does not depend on an idle agent thread
  is a likely V1 requirement (offered to Terry as a punt; not yet recorded).
- **Running `npm ci` in `C:\Projects\swimcoach` briefly breaks `bin\swimcoach.cmd`** for every agent
  while packages reinstall. It SHOULD run between the :x0 report marks.

## T6 shipped (2026-11-14); next: watch the first real agent, then Terry's demo and acceptance

- **`main` = `mvp/integration` at the commit that adds this section**, with no other branch, worktree
  or open PR (relay rule 8). T6 shipped as `014967a` (CI 43633199666, `check` and `deploy` success):
  PRs #46 (the MVP-12 qualification record, `docs/qualification/`), #47 (the CLI on Commander) and #48
  (the slot refit). `swimcoach-test` runs version `822c2786`; production `da5d4cb6`.
- **Verified on the shipped build:** API full 68/68 on test, clock-free 41/41 on production, UI
  118/118 on both. Recorded in `docs/qualification/README.md` section 8.
- **The CLI is Commander's now** (Terry, 2026-11-14): `commander` 15.0.0 parses, checks (`--file`
  conflicts with the field flags; `stop` requires its two flags) and builds every help page from
  passed-in descriptions. Our code keeps only business rules: no `--url`, a command is required,
  and every field flag is required unless `--file`. Every flag has a unique one-letter short form
  (`contract/cli.md` section 1). After any `main` update, `C:\Projects\swimcoach` MUST get `npm ci`,
  or `bin\swimcoach.cmd` cannot find `commander`.
- **README "Agents Directed To Post Updates"** is the agent guide, led by JSON on stdin (`report -f
  -`), every shell example dry-run before commit.
- **First real agent:** the localswim V2 UI lead (Codex) was told on 2026-11-14 to report every 10
  minutes on the :x0 marks as `codex` / `localswim V2` / `New UI`. Its full turn closes MVP-12 open
  item 2. A board watcher (`watch-board.mjs` in the session scratchpad) reports new and changed cards.
- **Open, all Terry's:** device check step 8; the first agent's full turn; the demo and acceptance.
- **Punts** go to `docs/planning/post-mvp.md` (Terry: press that button "often/aggressively").
  Scope rule: the MVP kicks the tires; record preferences as requirements, ship the cheap version.

## T5 closed (2026-11-14); next: device check step 8, then T6 (MVP-12)

- **`main` = `mvp/integration` at the commit that adds this section**, nothing else on either side:
  no other branch locally or on GitHub, no worktree, no open PR (relay rule 8). T5 shipped in two
  steps: `22e171c` merged PRs #36 to #44 (CI 43624180499, `check` and `deploy` success), then
  `4157a42` fast-forwarded #45 (CI 43625657406, both success). `swimcoach-test` was deployed from
  `22e171c` as version `983748d7-3964-4104-a083-84d9c25624f7`; #45 changed only the UI suite, so
  neither Worker's code changed after that.
- **Verified on the shipped build:** API `--suite full` on `swimcoach-test` 68/68; API `--suite
  clock-free` on production 41/41; UI suite (WebKit, `--config`) on production 116/116 and on
  `swimcoach-test` 116/116 after #45.
- **#45 fixed a race the close exposed.** The two UX-154 SIGN IN cases read SIGN IN off the old
  document while the 5-minute reload was in flight; they passed locally and on production and failed
  on `swimcoach-test` (114/116). They now wait for the page's `load` event first; 3/3 runs on test.
- **MVP-11 is done.** The UI suite has 116 cases; every live UX ledger row names its check (142
  `browser:` citations, verified by importing the case modules, plus `manual:` results from the device
  check). Ledger: 171 rows, 33 superseded, 2 retired. UX-131's case was the last gap (#44).
- **MVP-10:** device check steps 1 to 7 PASS and are in the ledger as `manual:`. **Step 8 is
  Terry's, due about 4 pm:** open the app from the home-screen icon four hours or more after the last
  use; it MUST show the board without a sign-in page (UX-171's second half). Record the answer in the
  ledger as `manual:` in T6's first PR.
- **Incident, recovered:** removing scratch worktrees whose `node_modules` were junctions into this
  checkout emptied `node_modules`, `acceptance/node_modules` and `cli/node_modules` here, and a deploy
  failed on `Could not resolve "jose"`. `npm ci` in all three restored them. Worktrees MUST NOT
  junction `node_modules`; run `npm ci` in the worktree instead. `npm ci` reports the esbuild and
  workerd install scripts as blocked by `allowScripts`; check, build and deploy work without them.
- **Remaining Terry gates:** step 8 above, and MVP-12's demo and acceptance, which also needs one real
  project agent reporting through the CLI for a full turn (`docs/agents/swimcoach-reporting.md`).
- **After T6 is deployed (Terry, 2026-11-14):** add an early section to `README.md` titled exactly
  "Agents Directed To Post Updates". It MUST give the exact CLI instructions: the shared binary's
  absolute path (`C:\Projects\swimcoach\bin\swimcoach.cmd`, never `PATH`), the config path the CLI
  reads by itself, every required argument and what it holds, `stop`, cadence and exit codes. **It MUST
  lead with the stdin JSON form, `report --file -`**, with the exact JSON shape; the named-flag form
  comes second. Terry's decisions: arguments stay named flags, not positional; JSON input keeps the
  name `--file` (`--json` already switches output), and `--file` XOR the field flags is already
  enforced (exit 2, checked 2026-11-14). Test every shell example (PowerShell, cmd, Git Bash) with
  `--dry-run` before committing.

## T4 closed (2026-11-14 UTC); next: Terry's MVP-08 phone check, then T5

- **`main` at `38c97d9` holds all of T4**, merged from `mvp/integration` (`824c7ed`): PRs #23-#30.
  CI run 43559508287 (`check` and `deploy` both success) put it on production. `swimcoach-test` was
  redeployed from the same `main` as version `b9d27288-fbf8-4d62-b71e-03e2087d5692`.
- **Verified on the deployed T4 build:** `--suite full` on `swimcoach-test` 68/68 (run `y39r80`);
  `--suite clock-free` on production 41/41 (run `9qpeqo`); a page smoke test (scratch script,
  service token, `redirect: "manual"`) fetched `/` (title "swimcoach") and all 15 `/css/` and `/js/`
  assets it references with 200 on both Workers. iOS WebKit is NOT verified; that is Terry's check.
- Branches: every T4 dev branch is deleted on the remote and locally; only `main` and
  `mvp/integration` remain.
- **The gate before T5 is Terry's MVP-08 phone check.** His four open calls are listed below. Do not
  start T5 until he passes MVP-08 or names changes.
- **T5 base:** `main` = `mvp/integration` at the commit that adds `docs/planning/t5-interfaces.md`
  (relay rule 8, checked: only those two branches, locally and on GitHub; no worktree; no open PR).
  Production runs `0cd8f69`: PR #34 (bare hero +10 px, UX-155, "Just let it land") and PR #35 (30 s
  poll, 40 s breathing, OFFLINE at 90 s, agents at most every 5 minutes per milestone, UX-156 to
  UX-162). Full 68/68 on test (run `p84eu4`), clock-free 41/41 on production. Ledger: 162 rows, 28
  superseded. T5 plan: `docs/planning/t5-interfaces.md`.
- **T5 progress (2026-11-14):** #36 (routes, UI suite frame), #37 (device checklist, ledger UX-163 to
  UX-166), #39 (manifest, icons, `apple-mobile-web-app-title`, touch icon kept as a data URI because
  every path sits behind Access) merged and **shipped mid-turn as `main` `a2840c5`** so Terry can run
  `docs/runbooks/mvp-10-device-check.md`. Production verified: manifest `application/manifest+json`,
  icons 200, page 16/16, UI case 1/1, clock-free 41/41. Since merged into `mvp/integration`: #40
  (11-B, project-display cases), #41 (UX-090/093/094 superseded by UX-167 to UX-169), #42 (11-A,
  overview cases; WebKit 114/114 four runs, two against `swimcoach-test`, none hung), and #43
  (`7aab9fc`, the Lead's fixes: under reduced motion nothing breathes and the still LIVE dot stays
  lit, UX-075; UI harness pause-ahead and a 120 s per-case timeout; UX-070 superseded by UX-170,
  UX-165 by UX-171). The UI suite is 115/115 on WebKit. Ledger: 171 rows, 33 superseded, 2 retired.
  Open: #38 (11-C ledger Check column), phase 2 under way: `browser:` and device check `manual:`
  entries.
- **MVP-10 device check, 2026-11-14 (Terry's iPhone 16 Pro), results so far** (record in the ledger
  as `manual:` when the ledger PR lands): steps 1 to 3 PASS, the icon re-added with the suggested name
  exactly `swimcoach` and the stacked-boards mark (UX-163, UX-166), launched full-screen (UX-164).
  Step 5 PASS: the status line clears the Dynamic Island, the dots clear the home bar (UX-001, UX-123).
  Step 6 PASS: six slots on one screen, the seventh scrolls (UX-141, UX-142); measured from his
  screenshot, card area about 625 CSS px, half slot about 93 px, pitch about 104 px (UX-144's estimate
  holds). Step 7 PASS: swipe, dots, card and "‹ All projects" all work (UX-115 to UX-119); the bell
  tap plays an audible chime (UX-129); a new red card plays the two-tone chime and jumps the page to
  the overview (UX-126, UX-127). Observed: with the iPhone on silent and Do Not Disturb the page still
  jumped but made no sound, and during a phone call no sound either; iOS mutes web audio then. That is
  platform behavior, not a defect. Step 4: Access did NOT ask for the PIN when the re-added icon first
  opened (the runbook expected one prompt; Terry then explained why: the icon shares Chrome's
  cookies, risk 8, UX-171). Step 8 (no sign-in four hours later, UX-171) pending, due about 4 pm. Demo milestones stopped; the board is empty.
- **MVP-08 PASSED: Terry, 2026-11-14, "Yes". T5 is open.** The `zz demo` milestones are stopped; the
  production board is empty (`feed` `no_data`). Remaining Terry gates: MVP-10's device checklist (the
  Access session is already 7 days and the icon is on his home screen; re-adding the icon MAY be needed
  after the home-screen title fix, because iOS caches the name), and MVP-12's demo and acceptance.
  **MVP-12 also needs a real project agent reporting through the CLI for a full turn** ("confirm
  MVP-06's real reports for a full turn"), so Terry has to point one project's agent at
  `docs/agents/swimcoach-reporting.md` before T6 can close.
- **Phone check, 2026-11-14 morning (done).** The empty board and six `zz demo` milestones
  rendered correctly on his iPhone. His changes, decided and shipped the same morning:
  - An empty or all-done board reads LIVE with the breathing dot (UX-136 to UX-138, superseding
    UX-016 to UX-018), and an arriving card fades in over 0.3 s `ease-in` via a keyed morph (UX-135).
    PR #31 (`30c9aed`), deployed as `main` `820ff36`; full suite 68/68 on test (run `shqq82`),
    clock-free 41/41 on production (run `oevov2`).
  - The UX ledger gained a V1 column; changed rows are superseded, never rewritten; the rows still
    standing become V1 requirements at MVP-12.
  - Relay rule 9 (`mvp-staffing-plan.md`): subagents only for parallel work or independent review.
  - **The overview is locked to a 3/6 slot grid for the MVP** (Terry: "three is plenty and we can
    revisit at V1+"). Seven demo cards under 4/8 spilled past the bottom of the home-screen app, whose
    card area is about 625 px (estimate; measure before MVP-12). PR #32 (`a12605e`, authored by the
    Lead per rule 9), deployed as `main` `dcdf18a`; UX-141 to UX-147 supersede the 4/8 rows (ledger:
    147 rows, 16 superseded). Full 68/68 on test (run `1ligdb`), clock-free 41/41 on production.
  - **A silent card is gray** ("not enough FRESH data to signal green/yellow", Terry) and draws no
    arrow (the Lead's call, UX-152). The color change in `GET /state` moved the **API date to
    `2026-11-14`**; `/api/2026-11-13/` now answers 404. PR #33 (`5f7bcdf`), deployed as `main`
    `e27f8ee`; full 68/68 on test (run `czsfgm`), clock-free 41/41 on production. Ledger: 152 rows,
    21 superseded. Earlier lines in this file that name `/api/2026-11-13/` are history.
  - Still open from the list below: the desktop column, SIGN IN, small-block hero spacing. The six
    `zz demo` milestones are still on production; stop them when the demo ends.

### How T4 went (kept for the record)

- `mvp/integration` holds MVP-08 B (#24, project display) and all of MVP-09: the harness (#26,
  `d9cc68b`) and 68 cases (#27, `cf66c20`). Every PR was reviewed by Opus 5.5 / high; #26 and #27 each
  needed one fix round. GitHub refuses `--approve` because one account authors and reviews, so
  reviewers post a `--comment` review headed "approval record" (precedent PR #23).
- **First real run of the suite: `--suite clock-free` against production passed 41/41** (run
  `nf0exo`, from a detached `mvp/integration` worktree, `--config` = `cli.json`). Production runs T3
  code, so this proves the T3 API matches the contract as the cases read it.
- Lead decision (main `869ceb1`): a clock-free case MAY send `Swimcoach-Test-Now` only to prove
  `400 test_clock_disabled`; the harness fails the run on any other answer. The `full` tier probes the
  test clock before its reset, so a `full` run against production stops nothing.
- **`swimcoach-test` is live behind Access** (2026-11-14). Terry's first attempt left the dashboard's
  default scope, "Previews only", which protects nothing at the workers.dev address; the second used
  All traffic, policies `swimcoach-cli` and `terry`, 7 days. Its AUD went in via #29 (`3668175`),
  read from the Access API rather than copied by hand. Deployed version
  `4e417847-fc83-4cfe-b8f9-97f26e501d3e`. Terry made `cli-test.json` with a one-line PowerShell
  command; an agent MUST NOT read or copy either config file's values.
- **`check-access.ps1 -ConfigPath ...\cli-test.json`: 3/3. `--suite full` against the test Worker:
  68/68** (run `31dvk3`, 34 s), so every golden fixture replays through the real Worker within the
  contract's tolerances.
- MVP-08 merged into integration: #25 (08-A, `7c4247d`, three review rounds), #28 (08-C,
  `8f93547`, three rounds). Reviewers proved in Chromium at 402 x 874 that an identical poll makes ZERO
  DOM mutations on `document` (the status clock's once-a-minute change is the only writer), including
  after Inter loads late. The visual review (57 screens, 0-1.06 % pixel diff) found 2 defects, fixed
  in #30 (`824c7ed`): a name ellipsized by `clientWidth` rounding, and a red display's hero repeating
  the ask instead of the call (new `CardView.callWhy`). The Needs Terry ask shows ONLY in the project
  display's "Go to keyboard" flag; the overview's GO TO KEYBOARD slot lists titles only.
- **For Terry at the MVP-08 phone check (his calls, not yet decided):**
  1. **Decided 2026-11-14: keep it** ("Yes laptop is good"; UX-153). The desktop view is a centered
     402 x 874 column with no bezel or side panel.
  2. **Decided 2026-11-14: keep it** (Terry took the Lead's recommendation; UX-154). SIGN IN: an auth
     failure (redirect, 401, 403) reloads once per 5 minutes so Access can show its
     login, then shows SIGN IN in OFFLINE's red with the displays grayed. If the reload itself is
     refused, the page shows the header and warning only.
  3. **Deferred by Terry to a later turn (2026-11-14): "Don't do it now put it in a later turn."** On a
     small-block display the hero label ("Under budget") was said to sit flush under the title. Terry
     said yes to 10 px, but the PR #34 review measured that the premise was wrong: the visible gap was
     already about 11 px, the same as a ratio hero's arrow, and 10 px more makes it about 21 px. PR #34
     is parked as a draft (code correct, wording false); UX-155 is reserved for it. The Lead
     recommends dropping it. Ask Terry: keep (fix the wording, merge) or drop (close #34).
  4. Whether to post a few `zz demo` milestones with the CLI so the board has cards during the demo.

## T3 closed (2026-11-13, Terry's evening)

- `main` at `086d930` holds all of T3: PRs #17-#22 (Lead HTTP helpers, report and stop routes, state
  route, CLI client, agent instructions, router wiring), each reviewed by Opus 5.5 / high. CI run
  43546488067 deployed it.
- **The API is date-versioned:** `/api/2026-11-13/report`, `/stop`, `/state`; `API_VERSION` lives once
  in `src/contract.ts`. Terry's rule (quoted in `contract/api.md`): rev the date when adding, changing
  the behavior of, or removing a method or endpoint; a non-breaking defect fix keeps it.
- **End-to-end proof against production:** `node cli/swimcoach.ts report` for "zz smoke test" T3
  stored a card (gray, too early, RTR 1.0667 = 0.40 / 0.375); `GET /api/2026-11-13/state` returned it;
  `swimcoach stop` removed it; state went back to `no_data`; unversioned `/api/state` answered 404.
- The CLI is its own npm package (`cli/package.json`) so `@types/node` never enters the Worker's type
  program; a root `postinstall` installs it. `src/**` also denies Node-only globals in Biome.
- The page still shows the mock's data. **Next: T4** (MVP-08 page on live data, MVP-09 API acceptance
  suite). Gate after T4: Terry's phone check of MVP-08 before T5.

## Access proven (2026-11-13, Terry's evening)

- Terry ran the runbook: Zero Trust org `snowy-queen-54cf` (already existed, Free plan), One-time
  PIN login added, Worker-level Access on All traffic (7-day app session), policies `terry` (Allow,
  `Terry.Ott@gmail.com`, 1-month session) and `swimcoach-cli` (Service Auth, non-expiring token),
  `cli.json` written (shape checked by the Lead without reading values). Google login was considered
  and dropped for the MVP: "Simple is good."
- PR #16 wired `verifyAccess` into the router with `run_worker_first: true`; deployed as `main`
  `923473c`, CI run 43540993578 green.
- **`scripts/check-access.ps1` passed 3 of 3 against production:** no credentials 302 to the Access
  login host, service token 200, wrong secret 401. **Risk 9 is resolved:** Access on `workers.dev`
  works on this account.
- **Terry's iPhone PIN login worked (2026-11-13, 8:35pm local):** Chrome on the iPhone 16 Pro loaded
  the board through Access, LIVE badge and all. The page still shows the mock's scenario data; real
  data arrives with MVP-07 (T3) and MVP-08 (T4). MVP-05 is complete. **T3 opens next** (MVP-06 CLI
  client, MVP-07 state and report API), Lead's call under relay rule 8.

## T2 closed (2026-11-14 01:03 UTC); waiting on Terry's Access steps

- `main` at `725a67e` holds all of T2: PRs #6-#15, each reviewed by Opus 5.5 / high and
  squash-merged into `mvp/integration`, then merged to `main` by the Lead. 935 tests pass.
- CI run 43538055066 passed `check` and `deploy`. **The CI token (Workers Editor) deployed the new
  `Board` Durable Object class with `exports`**, so Admin is not needed for that; version
  `24d4495d-6dbe-473d-aa19-5ea6d6cc3ef6`. Live: `/healthz` 200 with `no-store`, `/api/health` 404,
  `/` matches the mock by SHA2-256.
- `mvp/integration` is fast-forwarded to `main` for T3.
- **Gate: Terry runs `docs/runbooks/access-setup.md`**, then `scripts/check-access.ps1`. The Worker
  does not verify Access yet: the Lead wires `verifyAccess` into the router once Terry's steps give
  `ACCESS_TEAM_DOMAIN` and `ACCESS_AUD` (Worker variables, not secrets). Zero Trust organizations
  created on or after 2026-10-05 refuse bad service tokens with 401/403 rather than a redirect; the
  script accepts both.
- T3 (MVP-06 CLI client, MVP-07 state and report API) opens after the gate.
- Process cost seen in T2: small Lead config PRs took up to four review rounds over comment wording.
  Reviewers were then told to raise only inaccuracies and rule violations, not wording preferences.

## T1 closed (2026-11-14 00:03 UTC)

- `main` at `95d8f08` holds all of T1: PRs #1-#5, each reviewed by Opus 5.5 / high and
  squash-merged into `mvp/integration`, then merged to `main` by the Lead.
- CI run 43531397267 passed `check` and `deploy`; the CI token (Workers Editor) deployed version
  `2c82febc-8c96-47f4-aece-f12f7632c7dc`. The live `/` matches `mocks/index.html` by SHA2-256.
- `mvp/integration` is fast-forwarded to `main` for T2.
- Carried into T2's contract work: Ajv strict mode warns that `project`, `milestone` and `needsMe`
  lack a local `"type": "string"`; the schema says "every code point" but Go cannot test lone
  surrogates; `contract/fixtures/README.md` "Open for Terry" item 1 (midnight) is settled by api.md 6.9.
- **Lead work at T2 close:** add `jose`
  6.2.17 (MIT) to `THIRD-PARTY-NOTICES.md`; turn off Biome's framework-specific rules that preset
  "all" enables for a project with no such framework (`useQwikValidLexicalScope` misfired for two
  authors), with the count and reason in `biome.jsonc`; and update `t2-interfaces.md` to the
  `{ path, message }` shape of `problems` that MVP-03 B used, which the contract's `errorResponse`
  requires; add one sentence to `contract/api.md` 6.3 that `chance_on_time` is 1 when `p` rounds to 0
  and 0 when `1 - p` does (the prototype raises `ValueError` there, so a literal V2 port would crash;
  PR #9 review).
- Follow-up (non-blocking, PR #9 review): the chance tests miss two mutations, deleting the
  compensated sum and moving the Lanczos cutoff from 5 to 4; the "span too small" test never reaches
  the `p = 0` limit. Strengthen them in a later turn.
- Decided 2026-11-13: the status-line clock STAYS, even though the iPhone's own status bar shows the
  time above it in the home-screen app. Terry: "Keep it I don't want rework." **Superseded
  2026-11-15:** Terry had the clock removed as redundant (card #0046, UX-193); the Status line MUST NOT
  show a clock.
- Carried into MVP-10: iOS offered "open as web app" and the home-screen icon launches full-screen
  (standalone), not inside Chrome. Terry added the page to his iPhone home screen on 2026-11-13. The S1 icon is
  right, but the label reads "(1)swimcoach·c..." because iOS took the mock's `<title>` (needs-you count
  plus "swimcoach · clickable mock"). MVP-10 MUST set `apple-mobile-web-app-title` and the manifest
  `short_name` to `swimcoach`, and MVP-08 SHOULD drop "clickable mock" from the title.
- Carried into MVP-09: the Board's retention alarm prunes on the real clock, so on the test Worker,
  samples stamped more than 14 days before real time can vanish within a day (MVP-03 A hand-off).
  The test Worker SHOULD disable or re-base pruning.
- Carried into MVP-07: `snapshot().samples` is keyed by `milestoneKey()` from `src/board/store.ts`.
- Carried into MVP-07: the router answers unknown paths with a plain-text 404 and wrong methods with
  404; api.md requires `404 not_found`, `405 method_not_allowed` with `Allow`, and `errorResponse`
  bodies (PR #6 second review).
- **Next: T2** (MVP-03 Board Durable Object, MVP-04 metrics, MVP-05 Access). The Lead writes T2's
  frozen interfaces first. MVP-05's Access steps are Terry's gate and need the Zero Trust
  organization confirmed (risk 2).

## Where things stand

| Area | State |
| --- | --- |
| UI mocking | **Closed.** `mocks/index.html` is the approved design; every decision and its reason is in `docs/concept.md` sections 2, 3 and 13, and `docs/brand.md` |
| Hosted mock | Private claude.ai artifact, republished after every mock edit. The URL is in the Claude project memory (`swimcoach-mock-artifact-url`), not in this public repo |
| Build plan | MVP, then a greenfield V2: `docs/concept.md` section 14. The MVP is requirements discovery |
| MVP stack | **Decided:** one Cloudflare Worker, one SQLite-backed Durable Object, TypeScript, Cloudflare Access. Leading V2 candidate: Terry's static Go plus SQLite container |
| Decisions D1-D3 | **Decided** (`docs/planning/mvp-stories.md`): count-and-time cards for blocks under 3 stories; count tickets but accept optional `estimate_hours`; only Terry's own gates go red |
| Stories | 12 stories, MVP-01 to MVP-12, in 6 turns: `docs/planning/mvp-stories.md` |
| Diagram | `docs/planning/mvp-execution-plan-legal-portrait.pdf` (print) and the 300 ppi PNG, rendered from `mvp-plan.json` by `render-plan.py` |
| Staffing | `docs/planning/mvp-staffing-plan.md`: a per-turn relay, 28 authors and 18 reviewers, at most 6 at once |
| Code | **T1 merged and deployed** (see "T1 closed" above). `contract/` holds MVP-01; the Worker scaffold and CI are MVP-02 |

## Blocked on Terry, before T1 can deploy

**All five steps were done on 2026-11-13.** Nothing here blocks T1 any more. MVP-02's first deploy
still needs Terry's go-ahead at the time, because it creates the Worker on his account.

1. **Hostname: decided.** Terry, 2026-11-13: the MVP runs on `*.workers.dev` for now. So no zone, no
   DNS record and no zone-scoped token permissions are needed. A custom hostname MAY come later and
   would add Workers Routes Edit and DNS Edit on that zone.
2. **Create the local token as an account API token, not a personal (user) token** (Cloudflare
   dashboard, Manage Account, Account API Tokens). An account token belongs to the account, not to a
   person, and Cloudflare recommends it for CI and integrations; its compatibility table marks Workers,
   DNS and Access as supported. Give it the **Workers: Admin** role at Entire Account scope, Account
   Settings Read (Wrangler's account lookup), Access: Apps Write, Access: Policies Write and Access:
   Service Tokens Write. All of them sit in ONE policy scoped to **Entire Account**. If a later step is
   refused, add exactly the permission the error names.
   - The policy scope MUST be Entire Account. On 2026-11-13 the scope read "Specified Domains" with no
     domain chosen, and the dashboard kept **Review token** disabled with no message saying why.
   - The dashboard now offers Workers roles (Metadata Read-only, Content Read-only, Editor, Admin) and
     marks the old "Workers Scripts" permission **Legacy**; it MUST NOT be used. Legacy Workers
     Scripts Edit maps to Editor.
   - Admin is required here because Cloudflare's docs say Editor "can read, update, deploy, and
     rename existing Workers" and cannot create one. The first deploy creates the swimcoach Worker.
   - **Done 2026-11-13.** The token and the account ID are files in `%USERPROFILE%\.secrets\swimcoach`:
     `cloudflare-api-token-local.txt` and `cloudflare-account-id.txt`. The folder grants Full Control
     to Terry's account only, with inheritance removed. Cloudflare's `tokens/verify` reported the token
     `active` with no expiry.
3. **Create the CI token:** a second account API token with **Workers: Editor** instead of Admin and
   without the two Access permissions. CI only deploys the Worker the local token created. The docs do
   not say whether a Durable Object migration needs more than Editor; if a CI deploy with a migration
   is refused, raise the CI token to Admin. **Done 2026-11-13:** "swimcoach CI Deploy", Workers Editor
   and Account Settings Read on the entire account, no expiry, all IP addresses (GitHub's runner
   ranges are too wide and too changeable to allow-list). No copy is kept on this machine.
4. **Store the CI token as a GitHub secret. Done 2026-11-13:** Terry ran
   `gh secret set CLOUDFLARE_API_TOKEN --repo SixbucksSolutions/swimcoach`, and `gh secret list` shows
   it, set at 2026-11-13T22:49:41Z.
5. **Give CI the account ID. Done 2026-11-13:** the `CLOUDFLARE_ACCOUNT_ID` Actions secret is set, at
   2026-11-13T22:51:17Z, on Terry's go-ahead. The workflow reads it as a secret. Cloudflare
   does not treat it as a secret, but a GitHub secret masks it in this public repo's workflow logs,
   so it SHOULD be a secret. The value is in `%USERPROFILE%\.secrets\swimcoach\cloudflare-account-id.txt`.

### Local credentials: files, never environment variables

Terry, 2026-11-13: he will not set `CLOUDFLARE_API_TOKEN` or `CLOUDFLARE_ACCOUNT_ID` as User or
Machine environment variables. Storing the token on disk is fine, and an agent reads it when it needs
it. So:

- Every local Wrangler command MUST go through `scripts/wrangler.ps1`, for example
  `pwsh -NoProfile -File scripts/wrangler.ps1 deploy`. The script reads both files, sets the two
  variables at Process scope for one run, and clears them afterward.
- An agent MUST NOT print, copy or commit the token file's contents, and MUST NOT write either value
  to the User or Machine environment.
- Proven 2026-11-13: `wrangler whoami` through the script reports "logged in with an Account API
  Token" for account `Terry.ott@sixbuckssolutions.com's Account`. After the run, neither the calling
  shell nor the User environment held the token, and Wrangler's logs contained no `cfat_` string.
- Wrangler 4.162.0 reads an account token without trouble once `CLOUDFLARE_ACCOUNT_ID` is set. The old
  `wrangler login` on this machine expired on 2026-11-13 and is not needed.

Account changes stay Terry's to approve even with a token: the Access application, its policy, the
service tokens, and the Worker's first `workers.dev` deploy. Prepare each step and ask before running it.

## Risks to finishing in six turns (checked 2026-11-13)

1. **MVP-06's data source: `C:\Projects\localswim`, and nothing else.** Terry, 2026-11-13, in his
   words: "just c:\projects\localswim period". localswim cut over to V2 on the night of 2026-11-12.
   - The reporter MUST use the localswim CLI from `C:\Projects\localswim` (the Go V2,
     `github.com/localswim/localswim`), which reads and writes boards. Its README builds it with
     `go build -o localswim.exe ./cmd/localswim` and points the CLI at the service with `LOCALSWIM_URL`
     and `LOCALSWIM_TOKEN` (`docs/windows-operations.md`). The help is multi-level: append `--help` to
     an object or action.
   - The reporter MUST NOT parse JSON files, and MUST NOT use any other localswim copy:
     not `localswim-v2` (corrected 2026-11-14: `C:\Projects\localswim-v2` was then the live installed
     service, which `scripts/localswim.ps1` used until card #0052 moved it to `C:\Projects\localswim`
     on 2026-11-15; this rule was written for a reporter that was never built), not
     `localswim-legacy-v1`, not `localswim-state-store` (V1, before the
     cutover; since 2026-11-15 the live service keeps its data in a localswim state store, which this
     rule never meant), and not the uv-installed `localswim` on `PATH`, a broken Python V1 install whose
     `localswim.pth` points at the removed `C:\Projects\localswim\src`.
   - **Superseded the same day by Terry's data path** (now in `mvp-stories.md` MVP-06): cards are not
     tied to time blocks, and there is **no relay**. Each running project's own agent, in Codex or
     Claude, runs the swimcoach CLI client and pushes its milestone's wall-clock hours and card count per lane
     straight to the Worker's API. No swimcoach agent, no state file on disk. MVP-01 freezes the
     CLI's command line. The localswim notes above are background only; swimcoach does not read
     localswim.
2. **The Zero Trust organization is unconfirmed.** The local token lists Access applications (there are
   none) but gets 403 on `access/organizations`, because it lacks an Organizations Read permission.
   MVP-05 needs an organization with a team domain. Terry SHOULD check the Zero Trust dashboard before
   T2.
3. **MVP-09 needs time control that production cannot give.** The suite replays timed reports, and the
   server computes RTR, staleness and health from its own clock. MVP-01's contract MUST make time an
   input (report timestamps) or MVP-09 MUST run against a separate test Worker with a clock override. A
   second Worker needs the local token: the CI token's Workers Editor cannot create one.
4. **Terry's gates set the pace:** MVP-02's first deploy, the MVP-05 Access steps, the MVP-08 phone
   check, MVP-10 on the phone, and MVP-12 acceptance.

5. **The CI token SHOULD get narrower, not wider.** Workers Editor at Entire Account scope can deploy
   over ANY existing Worker on the account, including FlickrGroupAddr's `fga-api`. Workers Admin would
   add creating and deleting them. After MVP-02's first deploy creates `swimcoach`, Terry SHOULD
   re-scope the CI token's Editor role to that one Worker. Creating any extra Worker (such as a test
   Worker) stays with the local token.

6. **Agent sandboxes and approval prompts can block or nag the CLI (MVP-06).** Codex's default
   workspace sandbox blocks outbound network, so a project agent's `swimcoach` push may fail there.
   Claude Code asks approval for a command it has not been allowed, so every card move could prompt
   Terry. Both need a one-time allow rule for the `swimcoach` command, which is Terry's call per tool.
7. **The CLI must be installed where every project's agent finds it (MVP-06):** on `PATH` for all
   projects, with its Access service token in a file it reads. Its language decides its LSP and linter
   under Terry's global rule.
8. **Resolved 2026-11-14: the home-screen app shares Chrome's cookies (MVP-10).** This risk assumed iOS
   gives a home-screen web app storage separate from Chrome, so Terry would sign in to Access again inside
   it. The premise was wrong for an icon added from Chrome: Terry reports it is a link into Chrome, and
   Chrome's cookie jar is unaffected, so the app asked for no PIN at device check step 4. The 7-day Access
   session in Chrome is the only session. Device check step 8 still checks that it holds after four hours.
9. **Access in front of `workers.dev` (MVP-05):** believed supported, not yet verified. MVP-05 MUST
   confirm it before building on it; a custom hostname is the fallback.

Checked and fine: the mock and the report agree on lanes. Backlog and Blocked never appear on the
dashboard (`concept.md`, 2026-11-13), and the report carries neither. The account's `workers.dev` subdomain is `sixbuckssolutions`, so the URL will be
`swimcoach.sixbuckssolutions.workers.dev`. The account already runs the `fga-api` and `fga-m28-stage`
Workers.

## Live (2026-11-13)

- **First deploy done** from `mvp/integration` at `c935e71`, by the Lead through `scripts/wrangler.ps1`:
  `https://swimcoach.sixbuckssolutions.workers.dev`, version `146ddcd3-5908-4953-a637-e10abf529c29`.
  `/` serves `mocks/index.html` byte-identical (SHA2-256 match), `/api/health` answers `{"ok":true}`,
  `/tools/` is 404.
- **It is public until MVP-05** puts Access in front of `workers.dev`. Today it serves only the mock,
  which is public in this repo anyway, and the health route.
- Deferred from MVP-02 review: a Vitest test for `GET /` needs `miniflare.assets` in
  `vitest.config.ts`; MVP-11's browser checks cover `/` meanwhile.

## Terry's go-aheads for T1 (2026-11-13)

- **First deploy: pre-approved.** When MVP-02 passes review, the Lead runs the first deploy through
  `scripts/wrangler.ps1` without stopping. It creates only the `swimcoach` Worker.
- **Pacing: the Lead decides** (Terry, 2026-11-13, replacing the earlier "stop after T1"). The Lead
  opens each next turn under relay rule 8 and stops only at Terry's own gates. The first is MVP-05's
  Access steps in T2, which also need the Zero Trust organization confirmed (risk 2).
- **Open questions for Terry** collect in the contract's "Open for Terry" lists and wait for a natural
  stop; work proceeds on the prototype's behavior meanwhile. A decision Terry already made (D1-D3)
  outranks the prototype without asking.
- **Subagents: as planned** in `mvp-staffing-plan.md`, five T1 authors at once.
- A reboot is no longer needed for credentials: nothing reads environment variables.

## Next action when unblocked

Start **MVP T1** per `docs/planning/mvp-staffing-plan.md`: five authors (MVP-01 A, B, C; MVP-02 A, B),
reviewers relaying in as authors finish. Before dispatch, the Lead writes the frozen interfaces the
splits depend on (MVP-02: the npm script names).

## Known loose ends (none block T1)

- **TypeScript language server:** not available on TypeScript 7 (no `tsserver`); recorded, not skipped.
  Biome is the TypeScript linter, wired in MVP-02. Terry said in chat on 2026-11-13: "Waived for now
  until TS 7.1 drop in a few months." By his global rule only an override he writes in this project's
  `CLAUDE.md` counts, and an agent MUST NOT write it for him; until he does, report the gap.
- **Python linting in this repo:** `ruff` and `pyright` are not wired to a gate for `mocks/tools/*.py`
  and `docs/planning/render-plan.py`; checks so far were run by hand.
- **`render-logo.py`** stamps 300 DPI without the retry `render-mock.py` has; it runs rarely.
- **Codex leftovers, by Terry's choice:** the paused `swimcoach-project-watch` Codex automation still
  points at the deleted `v001` folder; `~/.codex` is otherwise untouched.
- **Global hook health:** the `hook-health.py` sweep reported stale at the start of the 2026-11-13 session. It is
  Terry's global setup, not this repo.
- **Rest of the palette and AAA:** only white on the good-news green is held to AAA; the red card's
  white text is 4.83:1 (`docs/brand.md` section 5).
