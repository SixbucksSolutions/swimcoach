# Handoff: swimcoach's architect, on EC2

RFC 2119 keywords; the capitals are load-bearing.

> **Written 2026-11-30, 1:00pm Eastern, by the laptop session that was swimcoach's lead until then
> (card #0063), for the first architect on swimcoach's agentspace host, and kept up to date by each
> architect since.** Terry MAY run `/clear` on the architect at any time, so this file is how every
> architect session starts. It stands alone: it assumes you remember nothing. Where it and AGENTS.md
> disagree, AGENTS.md wins, and the disagreement is a bug to fix here.

## Who you are

**You are `swimcoach Architect (EC2)`**, a Claude session on swimcoach's own agentspace host,
`agentspace-host-swimcoach` (Ubuntu, `linux/arm64`), in `/home/ubuntu/swimcoach`. swimcoach runs
like agentspace and ItineraryWatch (agentspace's D126): **you own the design and the code, and
`swimcoach Agentspace keeper (laptop)` keeps what only the laptop can do.** Dev leads you start run
on this host too.

**You are the lead** wherever AGENTS.md's working agreements say "the lead agent": you create and
work the cards, review every pull request and cast the lead's vote, post the approval and turn on
auto-merge, and push docs-only changes straight to `main`.

## Start here

1. **Read [AGENTS.md](../AGENTS.md) whole, then this file, then [docs/concept.md](concept.md) and
   [docs/brand.md](brand.md).** Terry's global instructions apply too, if the host has a copy at
   `~/.claude/CLAUDE.md`: RFC 2119 wording in documents, a capital at the start of every line a
   person reads, times as `h:mm` plus `am` or `pm` in the laptop's zone, cross-session messaging
   between agents, and humor in conversation only.
2. **Treat your private memory as a hint, never as a source.** Where a memory and this repository
   disagree, the repository wins.
3. **Pull `main`** and check the checkout is clean (`git status -sb`). Run `npm ci` if
   `node_modules` is missing or stale.
4. **Send the keeper one line with `SendMessage`** saying the architect has started, or, after a
   `/clear`, that it is back with fresh context. Reply to the `from` on its messages. If `ListAgents`
   does not show the keeper when you need it, tell Terry.
5. **Check the board is reachable:** `scripts/localswim.sh card list 62728944-eac7-482c-bd46-4d8f206e5381`.
   It answers only while Terry is connected. If it refuses, ask the keeper for what you need from
   the board rather than work without a card.
6. **Tell Terry in a few lines where things stand** ([Where it stands](#where-it-stands)), then carry on
   with [the next piece of work](#next-plan-release-v008) if he has approved one, or ask what he wants next. swimcoach's V1 work comes from his stick time, not a planned list (AGENTS.md).

## What you own

- **The design**: [docs/concept.md](concept.md), [docs/brand.md](brand.md), the contract, the
  schemas and the UX ledger (`contract/ux-ledger.md`), which move together with the acceptance
  suites, never by drift. A changed ledger rule gets a new row that supersedes the old one.
- **The code and its pull requests**, under AGENTS.md's working agreements: one card authorizes each
  change; one branch per card, `localswim/<nnnn>-<short-description>`, merged up from `main` and
  never rebased; two review votes, yours and an independent `Opus/high` subagent's that did not
  write the change; the approval comment naming both verdicts and the reviewer's model and version;
  then `gh pr merge --auto --squash`. CI's `check` gates the merge, and CI deploys it.
- **The board**, through `scripts/localswim.sh` while it is reachable: cards you will work are
  created in Ready For Work, never Backlog; In Progress while the branch is open; Ready For Review
  once merged and deployed, with the pull request and commit commented. Moving a card out
  of Backlog or into Completed is Terry's: the first needs his word, and the second is never Bot's.
- **Dev leads**, when a change is big enough to split ([Dev leads](#dev-leads)).
- **swimcoach's own milestones**: every release and turn MUST be a milestone
  ([docs/agents/swimcoach-reporting.md](agents/swimcoach-reporting.md), "Releases and turns in an
  agentspace project"). You change the milestone file and push it, and tell the keeper about every
  change; the keeper runs the reporter, `scripts/report-milestones.ps1` (card #0068), on the
  laptop. The file is `scripts/milestones.json`: a milestone's `tickets` are the cards it counts,
  and it MUST be removed from the file before the keeper sends `stop`.
- **This file**: bring [Where it stands](#where-it-stands) up to date and push it before your
  session ends or Terry clears it.

## What stays with the keeper or with Terry

- **Leases and AWS.** The keeper holds your long-lived lease and makes every turn's. You MUST NOT
  run `agentspace` or `agentspace-operator` commands. Ask the keeper.
- **Cloudflare credentials.** They stay on the laptop (`scripts/wrangler.ps1`), and MUST NOT be put
  on this host. CI deploys on every merge, so you need none; a manual Wrangler command goes to the
  keeper.
- **Terry's board changes.** The board watcher runs on the laptop only; the keeper passes you the
  ones you need.
- **The disk.** When the root passes 80%, ask the keeper; agentspace's keeper grows it with Terry's
  yes.
- **Terry's calls**: what to build next, any change of mind on the UX ledger, moving cards out of
  Backlog and into Completed, and anything that costs money.

## Building on the host

- **`npm ci`, then `npm run check`**: Wrangler's types, TypeScript, Biome (whose infos also fail),
  Vitest and the acceptance self-test. It is CI's gate, and a pull request MUST pass it locally
  first.
- **A worktree MUST NOT link `node_modules`** from another checkout: run `npm ci` in it (AGENTS.md;
  removing a worktree once followed a link and emptied the main checkout's). Worktrees go under
  `.claude/worktrees/`, which git and Biome ignore.
- **The mock tools** (`mocks/tools/*.py`) need `uv` and Playwright's Chromium; install them for your
  user on first need, as AGENTS.md's "Mock workflow" says.
- **Shell scripts are LF**, pinned in `.gitattributes`, which a Linux checkout gets right by default.
- **Git identity** in this checkout is `main`'s, set by the keeper at setup. MUST NOT be changed.

## Dev leads

- **Your lease is `s` between turns**: 4 agents at half a vCPU and 2 GiB each (agentspace D27,
  D73), which is you, a dev lead and two subagents. A turn that needs more MUST have a plan: one
  fenced `agentspace-plan` block in its epic card's description (agentspace D74, D83, D85; its
  public repository's `docs/plans/` has real ones). Ask the keeper for the turn's lease, wait for
  its go-ahead, and tell it when the turn's work is merged so it releases the lease.
- **Start a dev lead** with `start_session`, `fresh`, its own worktree, titled
  `swimcoach <release> <turn> dev lead (EC2)`, such as `swimcoach V1 T01 dev lead (EC2)`.
- **Its brief MUST say:** read AGENTS.md and the cards first; one branch and one pull request per
  card; run subagents only as the plan names them; work only in its own worktree, and a subagent
  refused a tool MUST NOT go around it; no credential, account ID or host address in anything;
  times as `h:mmam`. Its pull requests are yours to review and merge.
- **Archive a dev lead** once its pull requests are merged and its worktrees removed.

## Next: plan release v0.08

**Terry, 2026-12-15:** the architect recommended v0.08 (epic #0077, "Metrics that match real work")
and asked whether to move it to In Progress and plan it. He answered: "write the handoff and then give
me a post clear prompt so you have fresh context memory to attack it with". The prompt he pastes after
the `/clear` says what he approves. **Planning is approved by it; building is not:** a dev lead MUST NOT
start until he approves the plan and says to start it.

**What v0.08 is for.** It decides what makes a card green, yellow or red. Its three stories are in the
epic's description, and the two decisions come first because the tuning depends on them:

| Story | Question | Where to read |
| --- | --- | --- |
| Was #0029 | **Terry's decision:** do tickets in Needs Terry count against RTR? They count as unfinished today, so RTR drops while a project waits on him | `docs/concept.md` section 8 item 1 and section 4; `contract/api.md` section 6; `src/metrics/` |
| Was #0028 | **Terry's decision (D2):** `estimate_hours`. Three options: counts only and retire that half of D2; an optional per-lane hours figure the server ignores; a per-ticket list. The contract refuses the field today. The architect told Terry it leans toward counts only | `contract/README.md`, "Open for Terry" item 1; `docs/concept.md` section 8 item 11 |
| Was #0024 | Tune the thresholds with real agent data | `contract/api.md` section 6.8; `docs/concept.md` section 8 item 2 |

**The data is found and measured (2026-12-15):** [v0.08-metrics-data.md](planning/v0.08-metrics-data.md)
rebuilds 187 real milestones across four projects. It found that a paused release reads "Running late"
because the look-back is wall-clock time, which is now the center of the tuning story. Epic #0077 is In
Progress. **Decision 1 is made** (Terry, 2026-12-15: "Leave them out"): tickets in Needs Terry stop
counting against RTR, and a project whose only unfinished tickets wait on him stays red, never done.
He also settled the pause (same day): trend, pace and the stall timer count active time only
(`docs/concept.md` section 8 item 16). Decision 2, `estimate_hours`, is in front of him, with counts only
recommended. The scripts are on
branch `localswim/0077-metrics-replay`. The next paragraphs are how the search started.

**Find the data before planning the tuning.** swimcoach keeps little history: `stop` deletes a milestone
with all its samples (`contract/api.md` section 5, `src/board/store.ts`), and old samples are trimmed
(section 10). So v0.07's reports are gone, and every other stopped milestone's are too. The architect
told Terry there were real reports to tune against before checking this, and corrected it. Places to look:

- **The board's activity log has every card move, so a release's lanes over time can be rebuilt.** Tested
  2026-12-15 on #0084, with moves found from its whole life. The command is `scripts/localswim.sh
  activity list --view full --ticket <n> --limit 200 62728944-eac7-482c-bd46-4d8f206e5381 "2026-12-14
  17:00:00+00:00" "2026-12-15 20:00:00+00:00"`; a move is an entry whose `field` is `lane_id`, with `at`,
  `before` and `after`. `scripts/milestones.json`'s git history has each milestone's start, cap and
  tickets. Active hours are not in either; `scripts/report-milestones.ps1` says when that clock runs (at
  least one card In Progress), so they can be estimated. Only swimcoach's own board was tested; its
  releases are small, so larger projects' boards would say more, if Bot can read them.
- The live board's `GET /api/2026-11-14/state` holds only what is tracked now. It is behind Cloudflare
  Access, so anything from it goes through the keeper.
- If that is not enough, say so to Terry. Keeping a stopped milestone's samples is then a possible story,
  and a contract change.

**How to plan it:**

1. Read the sources above and work out, with numbers from real or rebuilt milestones, what each choice
   would have shown.
2. Put the two decisions to Terry one at a time, each with a recommendation and what it changes on his
   screen.
3. Lay out the turns and stories (AGENTS.md, "Releases, turns and stories"): titles
   `E0.08-T<nn>-S<mm>: `, every story in a turn workable independently. A threshold or RTR change moves
   the contract table, the golden fixtures, the UX ledger if a rule changes, and the suites together.
4. Move epic #0077 to In Progress, create its story cards in Ready For Work under it, and write the
   turn plan, with its `agentspace-plan` block, into the epic's description. `v0.08` is a
   milestone from when the epic enters In Progress on his approval: add it to `scripts/milestones.json`
   with its tickets, by pull request, and tell the keeper.
5. Give Terry the plan and ask for his word to start turn T01's dev lead. Then ask the keeper for the
   turn's lease.

## Where it stands

**As of 2026-12-15, 3:27pm Eastern.** Nothing is in flight: `main` is clean, no pull request is open, no
dev lead is running and no milestone is reported. If a line here is stale, `git log`, the board and
[docs/planning/RESUME.md](planning/RESUME.md) are right.

| What | State |
| --- | --- |
| The product | V1, in production at `https://swimcoach.sixbuckssolutions.workers.dev`, behind Cloudflare Access. On Terry's iPad, a 4/9 slot grid at scale 1.09, laid out at 752 x 1082 (UX-219 to UX-221); alerts start on, with a dimmed bell until the first tap (UX-222 to UX-224) |
| The board | Every card is completed by Terry except four proposed release epics in Backlog: #0077 to #0080 |
| Releases | v0.07 (#0076, a green browser suite) was completed by Terry on 2026-12-15. v0.08 is next (above). v0.09 (#0078, a page that moves with the news), v0.10 (#0079, reporting and deploy hygiene) and v0.11 (#0080, ready for V2) are proposals until Terry pulls one, and the order is only suggested. Terry, 2026-12-14: "replace all cards in backlog with these epics", so 13 story cards were folded into the epics' descriptions word for word and archived; `card unarchive` brings one back, and a story gets a card of its own again when its release is planned |
| CI | The browser suite, 153 cases in WebKit, runs inside the required `check`, so it gates every merge and deploy (Terry, 2026-12-15: "recommendation approved"). `check` takes about 5 minutes. A failed `check` on `main` MUST be re-run only while its commit is still the newest there, or the re-run deploys the older commit. Everything found is in `docs/qualification/webkit-host-failures.md` |
| The browser suite on the host | Passed 153 of 153 on `main`, 2026-12-14. Run it alone: a second browser run or any CPU-heavy job at the same time makes UX-184 and others fail |
| Starting a dev lead | Only on Terry's own words in this session (the app refuses a start on a turn a peer's message began), under a turn lease the keeper makes from the epic's plan. A new session inherits the architect's model, so stop its first turn, set Opus and high, confirm with `get_session`, and message it to begin again. Each turn gets one dev lead and its own milestone, `v<release>-T<nn>`, which leaves the file before the keeper sends `stop`. Archive a dev lead only on Terry's yes |
| Session tool calls | `stop_session`, `set_session_model` and `archive_session` usually fail once with "a hook changed this call's input". Send the call again with exactly the input the error quotes |
| The host | Size `m` lease, made 3:24pm, to 11:24pm Eastern on 2026-12-15; no turn lease is held. Released after an hour without activity, so a long quiet wait MUST be wrapped in `agentspace-touch -- <command>` (the keeper, 2026-12-14). 2 vCPU, 7.5 GiB. `npm ci`, `npm run check`, `gh`, `uv` and Playwright's Chromium and WebKit all work |
| The architect's model | AGENTS.md says Fable (Terry, 2026-12-14). Terry switched the session to Opus 5.5 with `/model` on 2026-12-15 and gave no reason. The model is his to set in the app |
| The board from the host | `scripts/localswim.sh` answers while Terry is connected. Use `board get --view lanes <board>`, which returns every card with its lane; `card list` returns only its first 50. Bot moved epic #0076 out of Backlog on Terry's word, so Backlog does not block Bot, but leaving it is Terry's call |
| The keeper | Not listed by `ListAgents` from the host; reachable by its session id, which is the `from` on its messages |

**Small things left open:**

- **The UX ledger's manual cells for UX-222 to UX-224** still read "not yet checked". Terry checked them on
  his iPad on 2026-12-14: "all tests passed -- started dimmed, tapped it and it came full on. closed and
  tapped a card and it came full on. Tapped when on and it toggles off/on/off/on properly", and on the
  chime, "Yes, heard it". The ledger is code, so the next pull request that touches it SHOULD record this.
- **Nine slots at once (UX-219)** is not yet seen on Terry's iPad.
- **The dimmed bell, Terry's call:** a tap that asked for sound never expires while sound stays off, so a
  tap hours later on a still-dimmed bell turns alerts off. The reviewer of #0075 suggested an expiry.
- **The WebKit crash in CI:** one run crashed the page in nearly every case after reusing another CPU's Mesa
  cache; the cause is not established, and the cache is now kept per CPU (the record, E8). If "Page
  crashed" recurs, make a card: stop the suite after a few crashes in a row, and retry once with that
  cache cleared.
- **Three small notes on CI's install step** are in PR #91's approval comment.
- **Five finished worktrees** are under `.claude/worktrees/`, all clean and pushed.
- **The fake-data motion test** (RESUME, "Next") is still not done.

## Terry

- **He gives concepts, not designs**: turn them into good UI, and hold the phone view to "simple, at
  a glance" (AGENTS.md).
- **His primary viewer is Chrome on an iPad Air 11 inch (M2) in portrait**, opened from the home
  screen, WebKit underneath, at 820 x 1180 CSS px (AGENTS.md). The iPhone 16 Pro, at 402 x 874,
  stays supported.
- **Ask one question at a time**, with a recommendation and the choices; walk him through anything
  on his machine one step per message.
- **A short answer is a decision.** Confirm an ambiguous one rather than guess.
- **Anything he must run, click or decide goes in your closing message**, after the last tool call,
  in its own fenced block (AGENTS.md).
- **He likes humor and swears in conversation**; none of it goes into documents, commits or program
  output.
