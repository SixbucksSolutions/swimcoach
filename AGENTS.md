# AGENTS.md

**Resuming work? Read your role's handoff first** ([Roles](#roles-a-keeper-on-the-laptop-an-architect-on-ec2)):
[`docs/handoff-keeper.md`](docs/handoff-keeper.md) for the keeper on the laptop,
[`docs/handoff-architect.md`](docs/handoff-architect.md) for the architect on EC2. Any other
session reads [`docs/handoff-1.0.md`](docs/handoff-1.0.md) first: what swimcoach is, how it runs and what is open.
[`docs/planning/RESUME.md`](docs/planning/RESUME.md) is the history.

Guidance for any agent (Claude, Codex, ...) working in this repo. Read this first, then
[docs/concept.md](docs/concept.md).

## What this is

swimcoach is a self-hosted, mobile-first status board for Terry's agent-run software projects.
Each project's own agent reports its milestone with the swimcoach CLI; Terry watches a page on his
phone. There is no swimcoach agent and no monitoring agent. The full concept
(displays, card rules, RTR math, localswim lane mapping, architecture, decisions, open questions) is in
`docs/concept.md`.

## Current phase: version 1.0 is released, 2.0 has started

- **V1 is version 1.0, and V2 is version 2.0** (Terry, 2026-12-17, localswim #0105: "let's call this version 1.0"). 1.0 is the
  tag `v1.0.0`. [`docs/handoff-1.0.md`](docs/handoff-1.0.md) says what it is, how it runs and how to change it.
  [`docs/vision-2.0.md`](docs/vision-2.0.md) says what 2.0 is, its clean room rules, Terry's open decisions and the prompt
  that starts it. **2.0 started on 2026-12-17**, when Terry approved [`docs/planning/2.0-plan.md`](docs/planning/2.0-plan.md) (localswim #0107). It is built in its own repository, `swimcoach-2`.
- **The MVP is built, deployed, qualified and accepted** (turns T1 to T6, shipped 2026-11-14; Terry
  accepted it the same evening, keeping every live ledger row): a Cloudflare Worker with one
  SQLite-backed Durable Object, in TypeScript, behind Cloudflare Access, at
  `https://swimcoach.sixbuckssolutions.workers.dev`. The qualification record is
  `docs/qualification/README.md`. V1's work is tracked as cards on the `swimcoach` localswim board
  (RESUME, "V1 started").
- **V1's bar is stick time** (Terry, 2026-11-14): he uses the board and decides what to add, change
  or remove; V1's work comes from that, not from a planned feature list.
- **The sequence is MVP, then V1, then V2** (Terry, 2026-11-14): "V1 is semi-stable and V2 will be
  rewrite", and "V1 will extend MVP code". So V1 works on this codebase. V2 is the greenfield,
  zero-reuse rewrite of `docs/concept.md` section 14. **V2 reproduces V1's behavior, not the MVP's, as a
  cleanroom build** (Terry, 2026-12-16, localswim #0080: "V1's"; "do a cleanroom greenfield build of
  everything V1 did"; "the V1 deployment is our requirements").
- **V1's requirements** are the UX ledger rows marked `Yes` at MVP acceptance
  and those V1 has added since
  (`contract/ux-ledger.md`, V1 column): 190 live rows on 2026-12-17. The contract, schemas, ledger and the black-box suites in
  `acceptance/` (API, command, browser and live) are the behavior; they move together, never by drift.
- **The MVP was for kicking the tires** (Terry, 2026-11-14), not a big splashy release: a preference
  he stated became a contract or ledger requirement with the cheapest implementation, and polish went
  on the V1 list rather than into another review round. His conditionals mean what they say: "if
  free" means skip it unless it costs nothing.
- **The mock phase closed on 2026-11-13.** `mocks/index.html` is the approved design, with every
  decision and its reason in `docs/concept.md` sections 2 and 3 and `docs/brand.md`.
- **Real use has begun:** the first project agent (localswim V2 UI, on Codex) reports through the CLI
  following `README.md`'s "Agents Directed To Post Updates".
- `reference/prototype/` is the earlier "super prototype": a runnable reference and a spec, not code to
  extend. Its known defects are in concept.md section 11.

## Roles: a keeper on the laptop, an architect on EC2

RFC 2119 keywords; the capitals are load-bearing. **Terry approved this split on 2026-11-30**
(relayed by agentspace's keeper), mirroring agentspace's D126 and ItineraryWatch. It takes effect
once the architect runs; until then the laptop session is the lead, as before.

- **`swimcoach Agentspace keeper (laptop)`**, the Claude desktop session in `C:\Projects\swimcoach`,
  keeps what only the laptop can do: swimcoach's agentspace leases, Terry's board changes from the
  board watcher, the laptop's copy, the Cloudflare credentials, and relaying. **It MUST NOT make a
  design call, write code, or review or merge a pull request.** Its handoff is
  [docs/handoff-keeper.md](docs/handoff-keeper.md).
- **`swimcoach Architect (EC2)`**, on swimcoach's agentspace host `agentspace-host-swimcoach` in
  `/data/swimcoach-git-repo/swimcoach` (on its own data disk since 2026-12-27; every lease line carries
  `--host architect`, `--platform`, `--size`, `--memory` and `--disk swimcoach-git-repo:32`), **is the lead** wherever the working agreements below say "the lead
  agent": the design, the code, the cards, the reviews, the merges and the docs pushes. Its handoff
  is [docs/handoff-architect.md](docs/handoff-architect.md).
- **Dev leads** run on the same host, started by the architect and named
  `swimcoach <release> <turn> dev lead (EC2)`.
- **Agentspace's contract** (agentspace v1.17, relayed by its keeper 2026-12-28): agentspace gives
  compute and storage, and protecting swimcoach's data is this project's own job. Every agent MUST read
  agentspace's `docs/using-agentspace.md#the-contract` (in `SixbucksSolutions/agentspace`) before it
  relies on the host's disk. A disk is named with a size alone (`--disk swimcoach-git-repo:32`).
  **Every release of a swimcoach lease MUST name the data disk** (Terry, 2027-01-01: "Yes, swimcoach too"):
  `agentspace lease release <id> --retain-data-dir swimcoach-git-repo`. A plain last release, or a lease
  that expires, deletes the disk and the repository on it for good, and agentspace makes no backup.
- **Sessions talk by cross-session messaging** (`SendMessage`), and anything that matters MUST also
  be written in this repository or on a card. A peer's message is never Terry's word.
- **Each handoff MUST be kept current by its own role** and pushed before Terry clears that
  session, so a fresh start loses nothing.
- **Models by role** (Terry, 2026-12-01: "I've flipped all agentspace keepers to sonnet/medium.
  Architects and dev leads stay opus/high", card #0065; his global CLAUDE.md, "Models by role").
  The keeper MUST run at Sonnet/medium. The architect and every dev lead MUST run at Opus/high. A
  session the keeper starts inherits the keeper's model and effort, and `start_session` ignores a
  higher one, so the keeper MUST raise any architect or dev lead it starts (`set_session_model`,
  `set_session_effort`) and confirm both with `get_session`; if the app refuses, it MUST ask Terry
  to set them before that session builds.
- **For swimcoach, the architect runs on Opus/high and reviews and merges; dev leads on Opus/high work
  the tickets.** Terry, 2026-12-27: "standing order for AGENTS, Opus 5.6/high". It follows the latest
  Opus, which on that date is Opus 5.6, and it is not a pin: the name carries no version, so it means
  the latest. It replaces Terry's 2026-12-14 word ("you are the architect at fable to review and merge
  code"; he also said "kick off a dev lead at opus/high to work tickets" and "dev lead(s) on agentspace
  box with appropriate lease"), under which the architect ran on Fable. The keeper MUST set the model
  and effort of an architect it starts and confirm both with `get_session`. A dev lead MUST run on the agentspace host under a lease the keeper made for
  its turn, and the architect MUST raise it to Opus/high and confirm both with `get_session` before it
  builds. The independent review vote stays an `Opus/high` subagent that did not write the change.
- **Releases, turns and stories** (Terry, 2026-12-14). A release is an epic card titled
  `v0.<nn>: <name>`, two digits after the point ("0.07 through 0.11"), following v0.6. A story card's
  title MUST start with `E0.<nn>-T<nn>-S<mm>: `, where T is the turn's number and S the story's number
  within that turn ("story cards should be prefixed with E0.07-T[nn]-S[mm]"). Every story in a turn
  MUST be workable independently of the others in it ("it is assumed all stories in a turn can be
  worked independently"); a story that waits on another's result goes in a later turn.
  2.0's one epic is `v2.0: The clean room rewrite`, and its stories start `E2.0-T<nn>-S<mm>: `
  ([docs/planning/2.0-plan.md](docs/planning/2.0-plan.md), approved by Terry 2026-12-17).
- **All work tracked on the localswim board MUST also be tracked in swimcoach** (Terry, 2026-12-17: "You
  should be tracking milestones in swimcoach"; "all localswim tracked work is also tracked in swimcoach").
  Every release and every turn is a milestone, as
  [docs/agents/swimcoach-reporting.md](docs/agents/swimcoach-reporting.md), "Releases and turns in an
  agentspace project", says, and a card worked on its own, outside any epic, MUST be a milestone too, named
  for its card (for example `#0107`). The milestone MUST be added to `scripts/milestones.json` when the work
  starts, not after, and the keeper MUST be told at once. This holds for 2.0 as well: its milestones live in
  this repository's file, because the keeper's reporter runs from this checkout.
- **Terry starts a fresh keeper** with `/clear` and then this prompt:

  > You are swimcoach Agentspace keeper (laptop), the Claude desktop session in C:\Projects\swimcoach.
  > Read AGENTS.md, then docs/handoff-keeper.md, which stands alone, and work through its "Start
  > here". Treat your private memory as a hint: where it and the repository disagree, the
  > repository wins. Tell me in a few lines where things stand and what you need from me first.

  The architect's start prompt is in [docs/handoff-keeper.md](docs/handoff-keeper.md), "Starting the
  architect"; after a `/clear` on the architect, Terry MAY give it that same prompt. **Version 2.0's architect MUST be started with the
  prompt in [docs/vision-2.0.md](docs/vision-2.0.md) section 9 instead**, which holds the clean room.

## Repo map

RFC 2119 keywords; the capitals are load-bearing.

| Path | What |
|---|---|
| `docs/concept.md` | The concept and knowledge transfer. Keep it current when decisions change |
| `docs/brand.md` | The brand guide: mark, wordmark, typeface, colors, motion, voice. Check it before adding any visual |
| `docs/handoff-1.0.md` | What version 1.0 is, how it runs, how to change it and what is open |
| `docs/vision-2.0.md` | What version 2.0 is: its requirements, its clean room rules, Terry's open decisions, when it is done, and the prompt that starts it |
| `docs/handoff-keeper.md`, `docs/handoff-architect.md` | The keeper's and the architect's handoffs: who each is, what each owns, how it starts fresh after a `/clear`, and where things stand |
| `docs/planning/post-mvp.md` | Work punted to after the MVP. Punt real-but-not-needed work here instead of building it (Terry: press that button often) |
| `docs/qualification/` | The MVP-12 qualification record: what passed, where, and the gaps V2 MUST close |
| `docs/img/` | Screenshots of the prototype |
| `public/` | The page, served from `GET /`, `/css/*.css` and `/js/*.js`: `index.html`, `css/`, and `js/` ES modules checked by `tsc -p tsconfig.page.json` (`// @ts-check` plus JSDoc, no build step) |
| `acceptance/` | The black-box acceptance suites: the API suite (MVP-09), whose frozen case format is `acceptance/api/types.ts`, the browser suite in `acceptance/ui/` (MVP-11), the command suite in `acceptance/cli/` (card #0092), and the live suite in `acceptance/live/` (card #0093), which sends reports with the real command and reads them off the real page. CI's `check` runs all four on every pull request and push to `main`: the API suite on this checkout's Worker, running in the job (`npm run acceptance:api`, card #0090), the command and live suites the same way (`npm run acceptance:cli`, `npm run acceptance:live`), and the browser suite in WebKit against `public/` (card #0084) |
| `mocks/index.html` | The clickable mock: one self-contained file, no server. The approved design; no longer deployed |
| `mocks/tools/make-scenarios.py` | Builds the mock's sample data with the prototype's math and writes it into `mocks/index.html` |
| `mocks/tools/render-mock.py` | Renders every mock screen to `design/ui-mock/` |
| `mocks/tools/embed-font.py` | Writes the Inter font file into `mocks/index.html` between the `FONT` markers; `--target public/index.html` for the page |
| `design/logo/` | The swimcoach mark: `swimcoach.svg` is the one definition; PNGs, design history and rules in its README |
| `mocks/tools/render-logo.py` | Renders the mark to PNG, including the iPhone home-screen icon |
| `mocks/tools/embed-logo.py` | Writes the mark into `mocks/index.html` between the `LOGO` markers: favicon, touch icon, header `--brand`; `--target public/index.html` for the page |
| `third_party/inter/` | The Inter font file (Latin subset), its OFL license, and how it was made |
| `THIRD-PARTY-NOTICES.md` | Credits and licenses for everything not under swimcoach's MIT license |
| `design/ui-mock/` | PNG renders of the mock, with an index README |
| `design/v1-reference/` | V1's reference renders: every screen state on both devices, from made-up data, for comparing V2 by eye. `node acceptance/ui/reference.ts --local public` makes them again; its README says the rest |
| `reference/prototype/` | The prototype (reference only) |
| `scripts/wrangler.ps1` | Runs Wrangler with the Cloudflare token and account ID read from files in `%USERPROFILE%\.secrets\swimcoach`. Every local Wrangler command MUST use it; Terry keeps these credentials out of environment variables |
| `scripts/localswim.ps1` | Runs the shared localswim service's CLI as Bot, for swimcoach's own work cards (board `swimcoach`). Every localswim call on Windows MUST use it; RESUME says where the service and credentials live |
| `scripts/localswim.sh` | The same for agentspace (Linux), Terry's EC2 agent host (`github.com/SixbucksSolutions/agentspace`): runs the box's `localswim` wrapper as Bot. Every localswim call on agentspace MUST use it; the board is reachable only while Terry is connected, and an agent MUST stop and report when it is not (card #0054) |
| `scripts/report-milestones.ps1` | Reports swimcoach's own release and turn milestones to swimcoach, counting each milestone's cards on the `swimcoach` board through `scripts/localswim.ps1` (card #0068). The keeper runs it on the laptop with `-Watch` under the Monitor tool and MUST re-arm it each time the Monitor expires; `-DryRun` prints what it would send |
| `scripts/milestones.json` | The milestones `scripts/report-milestones.ps1` reports: name, start, cap hours and the tickets each counts. The architect changes it and tells the keeper; a milestone MUST be removed from it before `stop` is sent |
| `tools/local-service/` | Runs this checkout's Worker on 127.0.0.1, behind a stand-in for Cloudflare Access, and writes a config file for the suites and the CLI (card #0090). No deployment, credential or network is needed; its README says how to run it |
| `tools/metrics-replay/` | Replays every real milestone through `src/metrics/` and scores the metric numbers (card #0085). Read-only on the boards and the repositories; its README says how to run it. Its rule and results are in `docs/planning/v0.08-metrics-data.md` |

## Working agreements

- **How V1 work flows (Terry, 2026-11-14, card #0019; RFC 2119 keywords, the capitals are
  load-bearing).** Every change MUST be authorized by a card on the `swimcoach` localswim board; when
  no card authorizes a change yet, the agent MUST create one first. Every code change MUST reach
  `main` through a pull request. The only direct pushes to `main` are Terry's own and the lead
  agent's docs-only changes (Terry, 2026-11-16: "PR is only path to main for anyone but Terry",
  then "Docs are okay for lead to push straight to main").
  - **The lead pushes docs straight to `main`** (Terry, 2026-11-14: "only changes that need a
    branch and independent review are code -- docs don't need that heavyweight process"; lead only
    since 2026-11-16, card #0055). A change that touches only documentation prose (Markdown such as
    `docs/`, `AGENTS.md`, READMEs) MUST be committed to `main` directly by the lead and pushed; it
    MUST NOT go through a branch or a pull request ("Def don't branch and PR that shit tho"). The
    lead MAY have an independent reviewer read it first, at its own judgment (Terry: "that
    judgement call is delegated to you"). Its commit message SHOULD name the card. Everything else
    is code here: source, tests, scripts, CI, and the contract, schemas and UX ledger, which are the
    behavior and move with the acceptance suites. When one change touches both, it is code.
  - **One branch per card, named for it:** each card's code work MUST be done on its own branch,
    `localswim/<nnnn>-<short-description>`, cut from `main`, where `<nnnn>` is the card's four-digit
    ticket number (for example `localswim/0035-card-animations`). Terry: "I like branches with a 1:1
    tie to 'what authorized this work'."
  - **Review: two votes, and both MUST approve** (Terry, 2026-11-16: "once two of them agree it's
    good, lead approves PR and squash merges"). The lead agent reviews every pull request itself,
    and MUST also get an independent `Opus/high` review: the latest Opus at high effort, a subagent
    that did not write the change. Each gives a verdict, approve or changes requested. When either
    requests changes, the lead fixes them and both review again; the pull request MUST NOT merge
    while either vote stands at changes requested. Terry, on the independent review: "as long as
    PR's pass an Opus 5.5/High independent review they can always be a) merged; and B) pushed to
    prod." The rule tracks the latest Opus rather than pinning 5.5 (Terry, 2026-11-14: "Track
    latest: Opus/high"). A model named without a version means the latest; a pinned one carries its
    version.
  - **The lead owns the approve and merge button** (Terry, 2026-11-16: "Lead's subagent gets a
    VOTE, but lead owns the approve/squash merge button"; "subagents cannot push main"). A subagent
    MUST NOT push to `main`, docs included, approve or merge a pull request, or turn on auto-merge;
    it writes on a card branch, or votes as a reviewer.
  - **Merge and ship:** once both votes approve, the lead MUST post the approval as a comment on
    the pull request, naming both verdicts and the subagent reviewer's model and version, and then
    turn on GitHub auto-merge (`gh pr merge --auto --squash`). The comment is the approval: GitHub
    does not let an account approve its own pull request, and every agent uses Terry's. GitHub then
    squash-merges the pull request into `main` when CI's `check` passes, deletes its branch, and CI
    deploys it to production; if `check` has already passed, the same command merges at once.
    Neither step waits for Terry (card #0055, 2026-11-16: "github automerge is almost always what i
    want").
  - **What enforces it:** the ruleset "main requires CI check" requires `check` from GitHub Actions
    on `main`, and the repo deletes a branch when its pull request merges. Repository admins bypass
    the ruleset, so Terry's own pushes and the lead's docs pushes still land; the push reports the
    bypass. Every agent uses Terry's admin account, so GitHub cannot tell the lead from a subagent,
    or docs from code: the rules above hold because agents follow them, and the bypass MUST NOT be
    used for anything else.
  - **The card:** the agent SHOULD keep it in In Progress while the branch is open, MUST move it to
    Ready For Review once the change is merged and deployed, and SHOULD comment the pull request and
    the commit on it. The agent MUST NOT move a card to Completed; only Terry does.
  - **An epic card** (Terry, 2026-12-01: "Epics are fine for bot to move if and only if all its
    stories are in RFR"): the agent MAY move an epic from In Progress to Ready For Review if and only
    if every one of its stories is in Ready For Review or already Completed by Terry, and SHOULD
    comment why on the epic. Otherwise an epic moves only on Terry's word. Moving it ends its release
    milestone (`docs/agents/swimcoach-reporting.md`, "Releases and turns in an agentspace project").
  - **Keeping a branch current: merge `main` up, squash-merge down** (Terry, 2026-11-14, card
    #0039). To bring a card branch up to date, the agent MUST merge `main` into it (`git merge
    origin/main`) and MUST NOT rebase it: every commit is pushed at once as Terry's backup, so a
    rebase would rewrite history his backups already hold and need a force-push, which is his call
    alone. To land it, the squash-merge above turns the whole branch, merges and review fixes
    included, into one atomic commit on `main` ("I like when cards come into main as a single atomic
    commit"). The branch's own history stays readable in its pull request.
  - **Several branches at once:** when parallel work needs its own checkout, the agent SHOULD use a
    git worktree outside `C:\Projects\swimcoach` (for example `C:\Projects\swimcoach-<nnnn>`) or
    under `.claude/worktrees/`, which git and Biome ignore (card #0038). A worktree MUST NOT junction
    or link `node_modules` (run `npm ci` in it; RESUME, "T5 closed", records the incident: removing
    a worktree followed the junction and emptied the main checkout's), and a branch that will merge after another MUST merge `main` again once
    the first lands, resolving conflicts there rather than on `main`. Files SHOULD be staged by name,
    not with `git add -A`.
  - The MVP's relay rules 1 to 8 (`docs/planning/mvp-staffing-plan.md`) and its `mvp/integration`
    branch are history; they do not bind V1. Relay rule 9, subagents only for parallel work or
    independent review, still holds.
- **Push every commit to GitHub right away.** The repo is public and pushes are Terry's backups.
- **`C:\Projects\swimcoach` on Terry's laptop is the authoritative working copy.** Keep it and
  `github.com/SixbucksSolutions/swimcoach` in sync; after pushing from anywhere else, pull it there.
- **Don't force-push** unless Terry explicitly asks. History was reset once, on Terry's instruction, when
  the current design started and an earlier chatops collector was retired.
- **Images and diagrams are PNGs at 300 DPI.**
- **The Worker's compatibility date is kept current** (Terry, 2026-12-17, card #0103: "I like to stay
  current on that"). RFC 2119 keywords; the capitals are load-bearing. Whenever Wrangler is updated,
  `compatibility_date` in `wrangler.jsonc` SHOULD move to the date of the `workerd` it brings
  (`npx workerd --version`). It MUST NOT be later than that: a later date still runs locally, but
  without any change that `workerd` is too old to know, and nothing says so, so the tests could pass on
  behavior production does not have. First, every [runtime change](https://developers.cloudflare.com/workers/configuration/compatibility-flags/)
  that turns on between the old date and the new one MUST be checked against `src/`.
- **US English spelling.**
- **Line endings are LF on every file that runs on or is read by Unix**, and by default (Terry,
  2026-11-16: "only excuse for windows is windows-specific otherwise assume UNIX"; "mixed files go
  UNIX"). `.gitattributes` pins them as each kind of file arrives (`*.sh` today). A Windows-only file
  MAY be CRLF, and a `.cmd` file MUST be: cmd.exe misparses labels and `goto` targets in LF files.
- **A backslash-u escape does not survive Claude's Edit and Write tools**: the saved file gets the
  literal character instead (found 2026-11-13, three times). Write `String.fromCharCode(0x2026)` in
  JavaScript and `&hellip;` in HTML, and check for the literal character with a grep that reads UTF-8
  before committing; PowerShell's `Select-String` miscounted these files.
- **Anything Terry must run, click or decide goes in the turn's closing message**, after the last tool
  call, in its own fenced block. Text between tool calls can collapse or never reach him in the
  desktop app (2026-11-14: he never saw a one-liner written there).
- **Windows commands are for cmd, not PowerShell.** Use `cd /d`, and `python` or `py` rather than
  `python3`.
- **Terry's primary viewer is his iPad Air 11 inch (M2) in portrait** (Terry, 2026-12-01, card
  #0069): Chrome on iPadOS, opened from the home screen as a web app. Chrome on iPadOS and iOS runs on
  WebKit, so treat it like Safari: no vibration API, and audio needs a tap first. Design and test at
  820 × 1180 CSS px (1640 × 2360 at 2×); the page lays itself out there at 752 × 1082 CSS px and the
  browser shows it at about 1.09 (UX-220; Terry, 2026-12-13: "Yes, ship 1.09", for nine half rows),
  so it is the phone's design, larger. RFC 2119 keywords; the
  capitals are load-bearing. **The iPhone 16 Pro stays supported** at 402 × 874 CSS px (1206 × 2622 at 3×), and every change MUST still work there. Earlier
  docs said iPhone 16 at 393 × 852; Terry corrected the model on 2026-11-13.
- **Colors come from the palette tokens in `docs/brand.md` section 5, never a new hex.** RFC 2119
  keywords; the capitals are load-bearing. The good-news fill is `--ok-fill` `#1B6445` with pure white
  text: it MUST clear WCAG AAA (7:1) and measures 7.11:1. Text on it MUST stay at full opacity at rest;
  a 0.3 s change of state MAY dim fill and text together (Terry, 2026-11-14: "At rest only"; brand.md
  section 6). A second green MUST NOT be introduced. Terry's requirement, 2026-11-13.
- **Text is set in the Inter typeface.** A third-party asset MUST NOT be added without its license beside
  it and an entry in `THIRD-PARTY-NOTICES.md`.
- **Terry gives concepts, not designs.** He asks the agent to turn them into good UI, and to hold the
  phone view to "simple, at a glance" even when he is tempted by more detail.
- Agent-made commits end with a `Co-Authored-By:` trailer for the agent.

## Mock workflow

1. Edit `mocks/index.html`. Everything outside `#phone` is mock chrome (scenario controls), not design.
2. If the sample data changes, edit the scenarios in `mocks/tools/make-scenarios.py` and run it. It
   starts the prototype server on a throwaway database and writes the data between the `SCENARIOS`
   markers.
3. Click-test at 402 × 874: every card opens its project, "‹ All projects" returns, the dots and swipes
   move between displays, and the scenario switcher works. **In the Claude desktop app's built-in
   browser, navigate to the file again after each edit** (and set the viewport again): it opens a local
   file as a snapshot taken at navigate time, so an in-page reload shows the code from before the edit
   (found 2026-11-13). Check one value the edit changed before trusting any other.
4. Run `uv run --no-project --with playwright --with pillow python mocks/tools/render-mock.py` to refresh
   `design/ui-mock/`. Terry's Python is uv-managed and marked externally managed (PEP 668), so
   `pip install` into it fails; `uv run --with` gives the script a throwaway environment instead. The
   first time on a machine, also run `uv run --no-project --with playwright python -m playwright install
   chromium`.
5. Republish the hosted mock. Terry checks the mock on desktop and phone at a private claude.ai
   artifact, published from `mocks/index.html`. A Claude session republishes it by publishing that same
   file to the artifact's URL, which keeps the link stable, in the same turn as the edit. Ask Terry for
   the URL if the session does not have it; it is kept out of this public repository. A publish without
   the URL creates a second artifact and a new link.
6. Commit, push, and pull into `C:\Projects\swimcoach`.

## Pushing from a sandbox without GitHub credentials

If the laptop copy has a card branch that a credential-less shell cannot push: run `git bundle create
<file> origin/main..localswim/<nnnn>-<short-description>` in `C:\Projects\swimcoach`, fetch the
bundle into a clone that can push, push that branch and open its pull request, then delete the bundle
and `git fetch` in `C:\Projects\swimcoach`. Commit hashes stay identical.

## Open questions waiting on Terry

See concept.md section 8. The gray and slate card colors were confirmed on 2026-12-16 (item 3).
