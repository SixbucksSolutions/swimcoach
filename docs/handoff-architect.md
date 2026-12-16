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
3. **Pull `main`** and check the checkout is clean (`git status -sb`). After a `/clear` the session can still
   sit in a worktree under `.claude/worktrees/` with a detached HEAD, where `git pull` fails: run `git fetch`
   and `git checkout --detach origin/main` there. Run `npm ci` if
   `node_modules` is missing or stale.
4. **Send the keeper one line with `SendMessage`** saying the architect has started, or, after a
   `/clear`, that it is back with fresh context. Reply to the `from` on its messages. If `ListAgents`
   does not show the keeper when you need it, tell Terry.
5. **Check the board is reachable:** `scripts/localswim.sh card list 62728944-eac7-482c-bd46-4d8f206e5381`.
   It answers only while Terry is connected. If it refuses, ask the keeper for what you need from
   the board rather than work without a card.
6. **Tell Terry in a few lines where things stand** ([Where it stands](#where-it-stands)), then carry on
   with [the next piece of work](#next-plan-release-v009-a-page-that-moves-with-the-news) if he has approved one, or ask what he wants next. swimcoach's V1 work comes from his stick time, not a planned list (AGENTS.md).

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

## Next: plan release v0.09, a page that moves with the news

**Epic #0078, in Backlog until Terry's own words in this session move it.** He asked for this handoff on
2026-12-16, after completing v0.08; the prompt he starts you with says what he approves. Planning is not
building: a dev lead MUST NOT start until he has seen the turns and stories and says go.

**Work it the way v0.08 went**, which he approved at each step: gather the facts, bring him one decision at a
time with a recommendation and what it changes on his screen, then write the turns and stories with their
`agentspace-plan` block into the epic's description and show him the plan. Each story gets its own card then,
titled `E0.09-T<nn>-S<mm>: `.

### The three stories, and what is already known

Their original text is in the epic. What follows was checked against the code on 2026-12-16 at 7f5cc1c.

**1. Push updates instead of the poll (was #0025).** [concept.md](concept.md) section 8 item 14: "a goal for V1
and is REQUIRED for V2", with server-sent events (SSE) as the likely route.

- **What he would see:** little. The page polls every 20 s (`POLL_MS`, `public/js/format.js`), so news is at most
  about 20 s old on arrival, and push makes it about a second. Agents may report a milestone at most every 5
  minutes and MUST at least every 10 ([swimcoach-reporting.md](agents/swimcoach-reporting.md)), so the wait
  for a report dwarfs the wait for a poll.
- **It moves the API date.** Adding an endpoint MUST get a new date ([api.md](../contract/api.md), "Versioning"),
  and the old date then answers 404. Two things follow:
  - Any page open at the deploy shows OFFLINE until it is closed and reopened.
  - Every copy of the CLI must be updated. The keeper pulls on the laptop, whose copy the projects use.
- **The fix for the first is follow-up 1 in the comment on epic #0079:** reload once on a 404, as the page
  already does for a sign-in failure (`onAuthFailure`, `public/js/poll.js`). It helps only a page that already
  runs it, so it MUST be live, and Terry's page reopened on it, before the date moves. Taking it from v0.10
  into v0.09 is his call.
- **The rules it touches:** UX-204, UX-205 and UX-210 define LIVE, OFFLINE and the breathing dot by "a good poll
  in the last 75 s", and UX-110 says a quiet poll changes nothing. With push, "good poll" needs a new
  meaning, such as a heartbeat. The page MUST still read full state on wake.
- **The server side:** `src/routes/state.ts` builds the body, and one Durable Object (`src/board/board.ts`)
  holds all state. Colors and words also change as time passes with no report (silent, stalled), so sending
  only on a report is not enough.
- **Cost, from Cloudflare's pricing page, read 2026-12-16:** an object is billed while it cannot hibernate,
  and an open stream probably prevents that; no page says so for SSE. One object awake all day is
  86,400 s at 128 MB, or about 332,000 GB-s in a 30-day month. Terry has Workers Paid (concept.md section 14),
  which includes 400,000 a month for the whole account and then charges $12.50 per million. **Not checked:**
  what the account's other objects and the 20 s poll already use, and how a stream behaves through Access
  when its session expires.
- **Not checked either:** whether SSE survives the iPad's home-screen web app sleeping and waking. Prove it
  on the test Worker `swimcoach-test` before planning a turn around it; the keeper deploys that.

**2. Glide the slots when the warning line comes and goes (was #0041).** The smallest and best understood.

- **Today:** when STALE, OFFLINE or SIGN IN appears or goes, the card slots jump to their new sizes. UX-184 and
  [brand.md](brand.md) section 6 both call that an unfinished follow-up.
- **Why:** `write()` in `public/js/health.js` sets the warning line's text, the card area changes height, and a
  `ResizeObserver` in `public/js/main.js` calls `fitOverview()` with no motion. By then the old positions are gone.
- **The pieces exist:** `snapshot()` and `play()` in `public/js/motion.js` already glide cards across the 3/6 resize
  (4/9 on the iPad). The snapshot has to be taken before the warning line is written.
- **Watch for:** the refit lands at the Health box's swap, 0.3 s into its fade, and can cut off a card glide
  already running (the review of pull request #56). Nothing may move on the first render, under reduced
  motion, or while a project display is on screen (UX-190).
- **Ledger:** UX-184 gets a new row that supersedes it, and brand.md section 6 loses its "do not move yet" line.

**3. Confirm or drop the gray and dark slate card colors (was #0030).** Terry's decision, and perhaps already
made. Concept.md section 8 item 3 (written 2026-11-13) and the card (2026-11-14, 4:54pm Eastern) say he never
confirmed them. He said these on 2026-11-14, the first that morning and the second that evening, and neither
record takes them into account:

- **Gray:** "let's change agent silent to the 'too early to call' gray. We can describe that color as 'not
  enough FRESH data to signal green/yellow'" (concept.md section 3.2). He chose to use it more.
- **Slate:** "slate feels right. Red means 'blocked' so we need another action color" (concept.md section 8 item
  15), about the GO CODE REVIEW line. A done card no longer sits on the overview (UX-173), so slate shows
  only there and on a done project's own display.

So the question for him is a confirmation, not a design. If he confirms, no code changes: close item 3, the
"needs Terry" notes on UX-041 and UX-063, and AGENTS.md's "Open questions waiting on Terry".

### The architect's suggestion, which Terry has not seen

Suggestions from the architect that closed v0.08, to check rather than inherit:

- **Ask about the colors first.** It is one question, and it may finish a story.
- **Then ask whether push belongs in V1 at all.** The lean is to leave it to V2: the gain on his screen is
  seconds, and V2 is a zero-reuse rewrite that must build it again. Against that, he named it a V1 goal, and a
  trial in V1 would teach V2 what Access, sleep and cost do. Bring him the facts above and the missing ones.
- **Possible turns:** T01 with the glide and the reload on a 404, which touch different files and do not wait on
  each other; then T02 with push, only if he wants it. Without push, v0.09 is one small turn.

### Starting it, once he says so

1. Move #0078 to In Progress with a comment quoting him.
2. Add `v0.09` to `scripts/milestones.json` by pull request. The list is empty and the reporter is stopped, so ask
   the keeper to pull and arm it after the merge. The milestone needs tickets to count, so in v0.08 it
   started after the story cards existed (pull request #92).
3. When he starts a turn, follow the "Starting a dev lead" and "Messages during a turn" rows below.

### Just closed: release v0.08

**Terry completed epic #0077 and stories #0085 and #0086 on 2026-12-16.** Live since 2026-12-15, 5:38pm Eastern:
RTR leaves out tickets in Needs Terry; trend, pace and the stall timer count active time only; every
threshold kept its value; the API date is 2026-12-15. Pull requests #94, #96 and #97. His words are in
concept.md section 8, items 1, 2, 11 and 16, and the evidence is in
[v0.08-metrics-data.md](planning/v0.08-metrics-data.md).

**At a release's end the keeper MUST stop the reporter before sending `stop`.** With an empty milestone list the
reporter prints nothing, so there is no line to wait for.

## Where it stands

**As of 2026-12-16, 1:30pm Eastern.** Release v0.08 is live and closed, and v0.09 is next to plan. No dev lead or turn lease is held, and the
reporter has nothing to report until the next release. If a line here is stale, `git log`, the board and
[docs/planning/RESUME.md](planning/RESUME.md) are right.

| What | State |
| --- | --- |
| The product | V1, in production at `https://swimcoach.sixbuckssolutions.workers.dev`, behind Cloudflare Access. On Terry's iPad, a 4/9 slot grid at scale 1.09, laid out at 752 x 1082 (UX-219 to UX-221); alerts start on, with a dimmed bell until the first tap (UX-222 to UX-224) |
| The board | Epic #0077 (v0.08) and its stories #0085 and #0086 were completed by Terry on 2026-12-16. Three proposed release epics are in Backlog, #0078 to #0080. Terry has completed every other card |
| Releases | v0.07 (#0076, a green browser suite) was completed by Terry on 2026-12-15. v0.08 (#0077, metrics that match real work) was completed by Terry on 2026-12-16. v0.09 (#0078, a page that moves with the news) is next (above). v0.10 (#0079, reporting and deploy hygiene) and v0.11 (#0080, ready for V2) are proposals until Terry pulls one. Terry, 2026-12-14: "replace all cards in backlog with these epics", so 13 story cards were folded into the epics' descriptions word for word and archived; `card unarchive` brings one back, and a story gets a card of its own again when its release is planned |
| CI | The browser suite, 158 cases in WebKit, runs inside the required `check`, so it gates every merge and deploy (Terry, 2026-12-15: "recommendation approved"). `check` takes about 5 minutes. A failed `check` on `main` MUST be re-run only while its commit is still the newest there, or the re-run deploys the older commit. Everything found is in `docs/qualification/webkit-host-failures.md` |
| The browser suite on the host | Passed 158 of 158 on pull request #96, 2026-12-15. Run it alone: a second browser run or any CPU-heavy job at the same time makes UX-184 and others fail |
| Starting a dev lead | Only on Terry's own words in this session (the app refuses a start on a turn a peer's message began), under a turn lease the keeper makes from the epic's plan. A new session inherits the architect's model, so stop its first turn, set Opus and high, confirm with `get_session`, and message it to begin again. Each turn gets one dev lead and its own milestone, `v<release>-T<nn>`, which leaves the file before the keeper sends `stop`. Archive a dev lead only on Terry's yes |
| Messages during a turn | The keeper's reply to this session arrives only after the architect's turn ends, so a dev lead is started on HOLD inside Terry's turn and released by message once the keeper confirms the lease |
| Session tool calls | `stop_session`, `set_session_model` and `archive_session` usually fail once with "a hook changed this call's input". Send the call again with exactly the input the error quotes |
| The host | Size `m` lease, made 12:44pm, to 8:44pm Eastern on 2026-12-16; no turn lease is held. Released after an hour without activity, so a long quiet wait MUST be wrapped in `agentspace-touch -- <command>` (the keeper, 2026-12-14). 2 vCPU, 7.5 GiB. `npm ci`, `npm run check`, `gh`, `uv` and Playwright's Chromium and WebKit all work |
| The architect's model | AGENTS.md says Fable (Terry, 2026-12-14). Terry switched the session to Opus 5.5 with `/model` on 2026-12-15 and gave no reason. The model is his to set in the app |
| The board from the host | `scripts/localswim.sh` answers while Terry is connected. Use `board get --view lanes <board>`, which returns every card with its lane; `card list` returns only its first 50. Bot moved epic #0076 out of Backlog on Terry's word, so Backlog does not block Bot, but leaving it is Terry's call |
| The keeper | Not listed by `ListAgents` from the host; reachable by its session id, which is the `from` on its messages |

**Small things left open:**

- **Nine slots at once (UX-219)** is not yet seen on Terry's iPad.
- **The dimmed bell, Terry's call:** a tap that asked for sound never expires while sound stays off, so a
  tap hours later on a still-dimmed bell turns alerts off. The reviewer of #0075 suggested an expiry.
- **The WebKit crash in CI:** one run crashed the page in nearly every case after reusing another CPU's Mesa
  cache; the cause is not established, and the cache is now kept per CPU (the record, E8). If "Page
  crashed" recurs, make a card: stop the suite after a few crashes in a row, and retry once with that
  cache cleared.
- **Three small notes on CI's install step** are in PR #91's approval comment.
- **Finished worktrees:** five from before v0.08 are under `.claude/worktrees/`. The branch
  `localswim/0077-metrics-replay` is superseded by #94.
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
