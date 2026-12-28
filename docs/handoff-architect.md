# Handoff: swimcoach's architect, on EC2

RFC 2119 keywords; the capitals are load-bearing.

> **Written 2026-11-30, 1:00pm Eastern, by the laptop session that was swimcoach's lead until then
> (card #0063), for the first architect on swimcoach's agentspace host, and kept up to date by each
> architect since.** Terry MAY run `/clear` on the architect at any time, so this file is how every
> architect session starts. It stands alone: it assumes you remember nothing. Where it and AGENTS.md
> disagree, AGENTS.md wins, and the disagreement is a bug to fix here.

## Where 2.0 is now: read this first

**As of 2026-12-27, 7:50pm EST. 2.0 is built, reviewed and checked by Terry on his devices, and it is not in
production. Production still runs 1.0. The only work left is the swap, card #0142 (turn 10), and none of its steps
has run.** This section stands alone. No session from before the move below opens again, so nothing it needs is in
anybody's memory. Where an older line in this file disagrees with it, this section wins.

### The checkouts, and the move

- **Terry approved moving this repository's folder on the host to its own data disk** (2026-12-27, "yes go ahead and
  move" to the keeper, "yes do the move" to the architect): from `/home/ubuntu/swimcoach` to
  `/data/swimcoach-git-repo/swimcoach`. The keeper does it. Once it is done, **every `/home/ubuntu/swimcoach` in this
  file, AGENTS.md, `docs/planning/2.0-dev-lead.md` and `swimcoach-2`'s AGENTS.md means the new path**, and the clean
  room covers the new path the same way.
- **The move is done (2026-12-27, 7:30pm EST).** This folder is now `/data/swimcoach-git-repo/swimcoach`, and a new
  architect session started in it, with a clean `git status` at `0f3cc3f`. The old folder is set aside read-only as
  `/home/ubuntu/swimcoach-old-2026-12-27`, and MUST NOT be used or deleted. `swimcoach-2`'s
  `tools/carry-over/prove-v1.ts` still defaults `--v1` to the old path, so a run MUST pass
  `--v1 /data/swimcoach-git-repo/swimcoach`; no step of the swap's runbook runs it, and its default SHOULD be
  corrected after step 12.
- **The host then restarted under a new lease, and the session of 7:30pm went with it.** The keeper started the
  architect again at about 7:40pm EST, on Terry's word to the keeper. That session ran nothing of the swap: it
  recorded Terry's OK below, read the secrets' names, and told the keeper what is still missing.
- `docs/planning/2.0-dev-lead.md` and `swimcoach-2`'s AGENTS.md name the old path in their clean room rules, so **a
  brief written before they are corrected MUST name the new path itself**. `swimcoach-2`'s AGENTS.md SHOULD be
  corrected after step 12, because a merge before the swap changes the commit the keeper deploys.
- **This is not the laptop's `C:\Projects\swimcoach` becoming 2.0's checkout.** That is the last section of the
  swap's runbook, it comes after the swap, and it needs Terry's own word. He has not given it.
- **`swimcoach-2` is a separate repository, not a branch or a worktree of this one.** Its clones are in
  `/home/ubuntu/sc2/`, outside this folder: `main` is the architect's, and each `<nnnn>` was one card's. All are
  clean, and hold no work that is not on GitHub. Any of them MAY be deleted and cloned again.
- Outside git, and off limits to 2.0's builders: `/home/ubuntu/review/`, `/home/ubuntu/review-2.0/` and
  `/home/ubuntu/compare/`. What Terry needs from them is in `docs/qualification/`.

### The heads

| Repository | `main` | State |
| --- | --- | --- |
| `SixbucksSolutions/swimcoach` (1.0, and these documents) | The commit that holds this section, or a later one: `git log -1 origin/main` | Pushed |
| `SixbucksSolutions/swimcoach-2` (2.0) | `f7e7a45f1f981f1b783a96610bde510ec71c40d5` | Pushed. **This is `COMMIT`, what the keeper deploys**, unless something merges first; then the architect MUST give the keeper the new head |

### What waits on Terry

**Two things are still missing: his go (1) and the two secrets (3). His OK on items 18 and 23 (2) is given.** The
sitting MUST NOT start until 1 is given. 3 MUST be there before step 12, and SHOULD be there before the start.

1. **His go**, for that sitting. **Not given.** "Let's move to the swap" (2026-12-18) started turn 10's preparation.
   He then stopped for the night, so the keeper needs a new word. Only the keeper relays it, from Terry's own session.
2. **His OK on items 18 and 23** of [2.0-questions.md](planning/2.0-questions.md). **Given on 2026-12-27 at about
   7:37pm EST**, to the keeper, who had explained both first: "Yeah whatever that's fine". He set no condition. The
   keeper relayed it, and its handoff records it (`37914a7`). So the runbook's "Before the sitting" and step 10, which
   read as if he had accepted, now read true. What he accepted:
   - **Item 18, what restarts.** 2.0 starts with an empty board and is sent each card's last report. Every card
     arrives with its hours, cap, lanes and ask, but every trend, chart and time starts again. Until its agent
     reports again, a card MAY read `too_early` or show another color than on 1.0.
   - **Item 23, the switch-over minute.** For up to a minute after the deploy, the Worker's new code can meet the old
     storage class. The page MAY show OFFLINE or 1.0's answer. Nothing lasting comes of it.
3. **Two repository secrets**, in GitHub, `SixbucksSolutions/swimcoach-2`, Settings, Secrets and variables, Actions:
   - `CLOUDFLARE_API_TOKEN`, a Cloudflare API token with Account, Workers Scripts, Edit.
   - `CLOUDFLARE_ACCOUNT_ID`.

   **Neither is set, as of 2026-12-27 at 7:45pm EST.** `gh secret list --repo SixbucksSolutions/swimcoach-2`, which
   lists names only, printed nothing; the API counts 0 repository secrets, and the repository has no environments. The
   same command lists both names for `SixbucksSolutions/swimcoach`, so an empty answer means none, not a listing that
   cannot see them. **A value MUST NOT be written in a file, a message or a commit, or put on this host.** Terry adds
   them himself.

During the sitting he SHOULD close his page from step 8 until step 10 has matched, about two minutes, and he opens it
at step 11 and says what he sees. **No quiet window is needed**: "I am the only user so it isn't disruptive".

### The swap, step by step

The runbook is `swimcoach-2`'s `docs/proofs/swap-production.md`. The keeper runs it on the laptop, and it outranks this
table. **Done: none of steps 0 to 13. Next: step 0**, once Terry has given what is above. It takes about an hour. The
keeper MUST check that the host's lease covers it.

| Step | What | State | How to go back from it |
| --- | --- | --- | --- |
| 0 | Clone 2.0 at `COMMIT` on the laptop | **Next** | Delete the clone and the records folder |
| 1 | Install, and build the page | Not done | As step 0 |
| 2 | Turn off every active workflow of 1.0's repository, then wait until every run is `completed` | Not done: all five were active on 2026-12-27 (`CI` and four throwaway probes) | `gh workflow enable <ID>` for each one `2-workflows-before.txt` shows `active`. If the sitting stops before step 8, the architect decides when |
| 3 | Record the version production runs, as `BEFORE` | Not done | Nothing changed. Undo step 2 |
| 4 | Check `wrangler.jsonc` against that record, and dry-run | Not done | Nothing changed. Undo step 2. A mismatch comes to the architect |
| 5 | Start the log of production, and the tail check | Not done | Stop the log. Undo step 2 |
| 6 | Hop 1: copy every card from production 1.0 to a local service on the laptop | Not done | Production was only read. Stop the local service and the log. Undo step 2 |
| 7 | Read 1.0 once more | Not done | As step 6 |
| 8 | **Deploy 2.0. Production changes here** | Not done | "Putting 1.0 back": `rollback` to `BEFORE`, check that 1.0 alone answers, compare its board with step 7's, then undo step 2. 1.0's board is as it was at the deploy, and what agents sent to 2.0 since is lost until they report again |
| 9 | Wait until 2.0 alone answers | Not done | As step 8 |
| 10 | Hop 2: copy the cards into 2.0, and read each back | Not done | As step 8. Save 2.0's board first if it answers |
| 11 | Terry's page, the API and command suites, the log | Not done | As step 8 |
| 12 | The architect says 2.0 is kept, then merges PR 42, and CI deploys 2.0 | Not done | Before the merge, as step 8. After it, **only on Terry's word**: first remove the secret `CLOUDFLARE_API_TOKEN` from `swimcoach-2`, so that no push deploys 2.0 again, then as step 8 |
| 13 | The architect tags `v2.0.0` at PR 42's merge commit | Not done | A tag changes nothing in production. To go back, as step 12 |

**When the keeper goes back without asking** is the runbook's "When to put 1.0 back". Nothing MAY merge to
`swimcoach-2`'s `main` from step 2 until step 12 merges PR 42.

### Card #0142, and what is left of it

- **The card is In Progress**, and so is its epic, #0115. #0140 (Terry's device check) passed and is in Ready For Review.
- **Merged:** the runbook and its record tool (PR 41, `8c8fb16`) and the log's tail check (PR 43, `f7e7a45`).
- **Open: `swimcoach-2` [PR 42](https://github.com/SixbucksSolutions/swimcoach-2/pull/42)**, branch
  `localswim/0142-deploy-job`, head `012e8b356777e1b23c46fce12e5c2a4d5dde8bbb`. It is 2.0's CI deploy job, and it sets
  the version to 2.0.0. Both votes approve it, CI passes, and it merges cleanly (checked 2026-12-27). **It MUST NOT
  merge before step 12, and its auto-merge MUST stay off**: its merge is the first production deploy from CI.
- **Its dev lead is finished and does not open again.** It left nothing unpushed. No new dev lead is needed unless the
  sitting finds a fault.
- **Left, in order:**
  1. Terry's go and his two secrets, above. His OK on items 18 and 23 is given.
  2. The keeper runs steps 0 to 11.
  3. The architect merges PR 42 with `gh pr merge 42 --squash` (step 12).
  4. The architect tags `v2.0.0` (step 13).
  5. The architect moves #0142 to Ready For Review with a comment, then the epic, whose stories are then all there.
  6. `v2.0-T10` and `v2.0` leave `scripts/milestones.json` by pull request, and the keeper sends `stop`.
- **Small follow-ups, none blocking the swap:** the new `third_party/` licenses are not in `baseline-paths`;
  `docs/design.md`'s "no `bin`" is wrong; `OverviewProps` carries an unused `page` and `motion`; `motion.leaving()`
  changes the motion's state during a render.

**A fresh architect of 2.0 starts with the prompt in [vision-2.0.md](vision-2.0.md) section 9, with the "resuming" line
it gives as the first line.** It holds the clean room rule, which binds until 2.0 is done.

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
   with [the next piece of work](#next-v2-when-terry-asks-for-it) if he has approved one, or ask what he wants next. swimcoach's V1 work comes from his stick time, not a planned list (AGENTS.md).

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
- **Archive a dev lead** once its pull requests are merged and its worktrees removed. **Terry, 2026-12-17, 9:25pm EST: archive each dev lead as it finishes, without asking him again** ("Yes, as they finish"). Finished means every pull request it owes is merged, a follow-up claims pull request included; its clone under `/home/ubuntu/sc2/` stays.

## Next: V2, when Terry asks for it

Nothing is planned and no epic is in Backlog. Ask Terry what he wants next. **Terry named V1 version 1.0 on 2026-12-17**
(localswim #0105): the tag is `v1.0.0`, and [handoff-1.0.md](handoff-1.0.md) says what it is.

**V2 is version 2.0, and [vision-2.0.md](vision-2.0.md) is its brief**: the requirements, the clean room rules, his open
decisions and the start prompt. It MUST NOT start before he says so. **An architect that has read 1.0's source MUST NOT build
it**, so Terry starts it with a `/clear` or a new session and that prompt. If you were started with that prompt, the vision's
section 3 outranks anything in this file that tells you to read or run 1.0's code.

**Terry's swipe test** of UX-255 and UX-256 on the iPhone and the iPad is still open; the steps are in those rows. He
completed #0096 without saying whether he tried it. When he tells you, record the result there by pull request.

### Just closed: release v0.11, Reporting and deploy hygiene

**Built and live on 2026-12-17, in one turn, T01, which the architect worked alone on Terry's yes.** Terry completed
epic #0079 and its five stories the same day.

| Story | What | Pull request |
| --- | --- | --- |
| #0100 | The CI token deploys the `swimcoach` Worker only. Terry changed it; its scope is in RESUME, risk 5 | None |
| #0101 | CI's install step reads Ubuntu's package sources only, and its errors say only what is known | #119 |
| #0102 | Wrangler 4.175.0 and the Vitest plugin 1.12.1; `npm audit` reports 0 vulnerabilities | #120 |
| #0103 | The compatibility date is 2026-12-10, and AGENTS.md says to keep it current. Added by Terry that day | #122 |
| #0104 | `biome.jsonc` and four other files tell the truth about Node globals in `src/`. Added by Terry that day | #123 |

**His two decisions, 2026-12-17**, both as recommended: the Codex reporting cadence (was #0026) is OBE, because agentspace
projects report from the keeper's script and a silent agent's card turns gray after 25 minutes; and a tolerance for two
agents reporting one milestone waits for V2.

**Learned in v0.11:**

- An edit of a Cloudflare account token's policies keeps its value.
- The architect's written claims failed review three times, each time a sentence that had not been checked: what a failed CI
  run had reached, why a date was chosen, and which lint rules apply. A claim in a comment or a pull request MUST be
  measured before it is written.
- `card create` into In Progress is refused with 403: create the card in Ready For Work, then move it.
- When several merges land on `main` together, GitHub cancels the waiting runs between them. The newest run carries them all.

**Known and left alone:** only Biome keeps Node globals out of `src/`. `tsc` and `workerd` do not (`biome.jsonc`, the
`src/**` override). The test Worker, `swimcoach-test`, is deployed by hand, so it keeps its old compatibility date until its
next deploy.

### Release v0.10, Ready for V2

**Terry completed epic #0080 and all ten stories on 2026-12-17.** T03's dev lead is archived, its lease is released, and both
milestones are stopped.

**His decision, 2026-12-16:** V2 rebuilds V1's behavior, as a cleanroom build, and "the V1 deployment is our
requirements" (concept.md section 14). So v0.10 writes V1 down and proves it from outside its code:

| Turn | Cap | Stories |
| --- | --- | --- |
| T01 | 3 hours | #0090, the real service runs locally and CI runs the API suite on it; #0091, what V1 does that only its code knows |
| T02 | 3 hours | #0092, a black-box suite for the command; #0093, a report sent by the command shows on the page; #0094, over budget, stalled and the up trend come from the server |
| T03 | 4 hours | From the audit, [v1-coverage.md](qualification/v1-coverage.md): #0095, the page's unwritten rules; #0096, V1's look, feel and words, with reference renders; #0097, the names the browser suite looks for; #0098, the written spec stops contradicting V1; #0099, V1's own defects, fixed |

**T01 is done (2026-12-16, 4:25pm Eastern):** #0090 (pull request #104) runs the real Worker locally with
`npm run acceptance:api`, and CI runs the API suite on it; #0091 (pull request #105) is the audit.

**T02 is done (2026-12-16, 7:08pm Eastern):** #0092 (pull request #108) is the command suite, 53 cases, which also
passed on Terry's laptop in cmd; #0093 (pull request #109) is the live suite, 6 cases, where a report sent by the
command shows on the real page; #0094 (pull request #107) adds the verdicts and cutoffs to the API suite. CI runs all
four suites in `check`. How to run the command suite on Windows: from a checkout of its own, never
`C:\Projects\swimcoach`, because `npm ci` empties `node_modules` under the project agents; `npm ci`, then
`node tools\local-service\run.ts -- node acceptance\cli\run.ts --command bin\swimcoach.cmd`.

**T03 is done (2026-12-17):** #0099 (pull request #112) fixed V1's own defects; #0098 (#113) corrected the written spec,
the trend rule's 45-minute step among them; #0096 (#115) wrote down the look, the chime and the words, with 58 reference
renders in `design/v1-reference/`; #0095 (#114) wrote down the page's unwritten rules, and fixed the UX-233 case that
failed at random; #0097 (#116) is [`contract/page-hooks.md`](../contract/page-hooks.md), what a V2 page MUST provide for the suites to run on it
unchanged. The ledger has 277 rows, 190 of them live.

**Learned in T03:** the architect MUST check each written rule against V1's code before it votes. The
independent reviewer found five false or missing rules that the architect had approved.

**Known and left alone:**

- A page load already under way during a release can mix old and new files (UX-268).
- The CLI sends the secret to any `http:` address; the contract puts `https:` on whoever writes the config file.
- `public/css/overview.css` styles `.pc.red` and `.pc.done`, which are never drawn.
- Unit tests in `test/page/` still name UX-152, UX-183 and UX-186, which newer rows replaced.
- Nobody has checked the deployed site's caching headers, or the sign-in redirect behind Access.

### Between turns

1. On Terry's yes, archive the finished turn's dev lead.
2. Take its milestone out of `scripts/milestones.json` by pull request, and tell the keeper to pull and send `stop` for
   it. A release's own milestone stays until its epic leaves In Progress.
3. Ask the keeper for the next turn's lease, and follow the "Starting a dev lead" and "Messages during a turn" rows
   below.

### Release v0.09

**Terry completed epic #0078 and stories #0087 to #0089 by 2026-12-17.** Live since 2026-12-16, 3:30pm Eastern.
The page polls every 5 s (#0087), the cards glide around the warning line (#0088), and an open page reloads itself on a retired API date (#0089): pull
requests #100, #101 and #99. The dev lead is archived, and pull request #102 ended both milestones. His decisions
are in concept.md section 8, items 3 and 14.

**Known limits it shipped with:**

- On a long phone list scrolled to its end, when one poll brings GO TO KEYBOARD, takes a card away and changes
  the line, up to 16 px of GO TO KEYBOARD can show for about 125 ms before its turn.
- A second poll that changes the cards while they still glide from the first can make them jump. The dev lead
  reports that this is older than v0.09.
- A 404 reload that lands while the deploy still serves the old page can leave OFFLINE for up to 5 minutes.

### Release v0.08

**Terry completed epic #0077 and stories #0085 and #0086 on 2026-12-16.** Live since 2026-12-15, 5:38pm Eastern:
RTR leaves out tickets in Needs Terry; trend, pace and the stall timer count active time only; every
threshold kept its value; the API date is 2026-12-15. Pull requests #94, #96 and #97. His words are in
concept.md section 8, items 1, 2, 11 and 16, and the evidence is in
[v0.08-metrics-data.md](planning/v0.08-metrics-data.md).

**At a release's end the keeper MUST stop the reporter before sending `stop`.** With an empty milestone list the
reporter prints nothing, so there is no line to wait for.

## Where it stands

**For where 2.0 is now, read [the section at the top](#where-20-is-now-read-this-first). The table below is the build's history, turn by turn.** RFC 2119 keywords; the capitals are
load-bearing. If a line here is stale, `git log`, the board and `swimcoach-2`'s pull requests are right.

**Read these before anything else:** [vision-2.0.md](vision-2.0.md) (what 2.0 is, the clean room),
[planning/2.0-plan.md](planning/2.0-plan.md) (approved by Terry 2026-12-17: the eight turns, the swap, the sizing) and
[planning/2.0-dev-lead.md](planning/2.0-dev-lead.md) (what every dev lead is told). **An architect that has read 1.0's
source MUST NOT build 2.0**, and MUST give every subagent and session the clean room paragraph of the vision's section 9.
The architect of 2.0 has read none of it.

| What | State |
| --- | --- |
| 2.0's rule | A strict drop-in for 1.0: zero externally visible changes, zero scope creep (Terry, 2026-12-17). Every extra goes on a card in Backlog (#0108 to #0113 so far) |
| The board | Epic #0115, `v2.0: The clean room rewrite`, In Progress. Its cards #0116 to #0142 were created in Backlog and moved to Ready For Work on Terry's word ("Yes, move them"); the board refuses `card create` straight into In Progress. Turn 6's fix cards are made when 2.0's reviews are in, and each MUST be added to `v2.0`'s tickets |
| Turn 1 | Done: #0116 to #0120 merged or done and in Ready For Review (`swimcoach-2` PRs 1 to 4). Its sessions are archived |
| Turn 2 | Done: #0121 to #0127 merged (`swimcoach-2` PRs 5 to 11) and in Ready For Review. #0124's PR 11 changed the frozen `readConfig` (design 2.2) to match 1.0, with its callers. `swimcoach-2` PR 12 added the escape rule (checked with `LC_ALL=C command grep`) and the claims step's browser exception to its AGENTS.md. Its dev leads are archived and its lease released |
| Wind-down | **Terry, 2026-12-17, about 9:35pm EST, relayed by the keeper: "Finish all in flight work but do not allow any new work to begin. Once all underway work for swimcoach 2.0 T03 is fully landed and pushed and architect confirms work has stopped, revoke all leases and stop the EC2."** Done at 10:35pm EST: everything in flight merged, no session or subagent of the architect's is running, and the architect told the keeper, which releases the lease and stops the host. **Turn 4 MUST start only on Terry's word**, after the keeper starts the host and makes a lease |
| Turn 4 | **Started 9:16am EST on 2026-12-18** on Terry's "Start T04" and "Start the dev leads", under one `xl` lease until 5:00pm EST, renewable. Dev leads for #0134 (motion), #0135 (departed), #0136 (the live suite) and #0137 (2.0 at `swimcoach-test`) run in `/home/ubuntu/sc2/<nnnn>`, each confirmed at Opus 5.5/high with `get_session`. Claims files are new: `motion.json` (with UX-221 and UX-281), `departed.json` (with UX-260) and `live.json`. #0137 writes cmd steps for the keeper, which deploys to `swimcoach-test` only and runs the API suite's 41 clock-free cases there; the architect relays |
| Turn 4 ends | **All four cards merged and in Ready For Review by 10:34am EST on 2026-12-18; each dev lead archived as it finished.** `swimcoach-2` main is `6115842`: #0136's live suite (24, `db7dee9`), #0135's departed display (26, `898111d`), #0137's real address (25, `db8cec3`) and #0134's motion (27, `6115842`). #0137 took three runs by the keeper at `swimcoach-test`: run 1 got a `500` with no message, run 2's `wrangler tail` found the previous class running in 2.0's object after the deploy and its tables there (2.0's tables are now `sc2_`), and run 3 passed 41/41 with 1.0 put back; 2.0-questions item 23 is the deploy window for turn 8. #0134 added `OverviewDom.redraw()` to design 2.15's face, on the architect's approval. UX-190 went in #0134's claims, so #0135 owed no follow-up. `v2.0-T04` is removed by swimcoach pull request 134, and the keeper sends `stop` once it merges. **Turn 5 MUST start only on Terry's word** |
| Turn 5 | **Started 11:25am EST on 2026-12-18** on Terry's "Start T05". #0139 (the look, CI whole, the finished page at `swimcoach-test`): dev lead `local_814af0c0-2602-4585-b734-638a33460267` in `/home/ubuntu/sc2/0139`, Opus 5.5/high. #0138 (2.0's code review): two sessions, not subagents, as the brief says: `Code review (Opus)` (`local_5509acd2-f1fe-43f3-ac08-3b38b97cb231`, Opus 5.5/high) and `Code review (Fable)` (`local_0d01c182-9c41-468b-a304-b17056f55001`, Fable 5.2/medium), each in its own plain copy of `swimcoach-2` at `611584283e9c10ae89010503258a0b76cb1cf7d9`, made by `git archive` under `/home/ubuntu/review-2.0/<who>/swimcoach`. Removed from each copy: `AGENTS.md`, `CLAUDE.md`, `BASELINE.md`, `baseline/`, `acceptance/`, `contract/`, `third_party/`, `design/v1-reference/` and `docs/qualification/`. Each was given the brief's "What to read" and "What to answer" word for word, and nothing else about the result; reports go to `/home/ubuntu/review-2.0/<who>/report.md`. A session started with a model the app won't apply runs its first turn on the starter's model, so the first Fable session was stopped before it worked and archived, and the second was started idle, set to Fable/medium, confirmed with `get_session`, and only then given the task. 1.0's second review (T01-S05) stands, because the models are the same versions. `v2.0-T05` (#0138, #0139) goes in by swimcoach pull request 135 |
| Turn 5 ends | **Both cards in Ready For Review by 1:20pm EST on 2026-12-18; every session archived.** #0138: two reports, both "mostly clean" (Opus 15 debts, Fable 18; both name the store's tables that cannot change as the one serious debt), kept in `docs/qualification/code-review-2.0/`. #0139: `swimcoach-2` pull requests 28 (`88a537c`: the look, 53,963 px left of 1,598,215, each explained; CI runs every suite whole, Windows 56/56) and 29 (`d335e32`: the keeper's run at `swimcoach-test`, 224 of 225, 1.0 put back). UX-154's 403 case fails at real latency on 1.0's page too, so no rerun: 2.0-questions item 26. #0139 read 1.0's SVG markup; the architect ruled it out (item 25), its shapes stayed out of `main`, and they go to turn 6 for a session that has not seen them. `v2.0-T05` is removed by swimcoach pull request 136, and the keeper sends `stop` once it merges. **Turn 6 MUST start only on Terry's word**; its fix cards come from the two reports, `look.md` and the items under "Open, for later turns", and are made in Backlog for Terry to move |
| Turn 6 | **Started 1:40pm EST on 2026-12-18** on Terry's "Start T06". Five fix cards, made from the two reports, `look.md` and "Open, for later turns", and moved to Ready For Work on his word: #0145 (S01, the store's migrations and the lanes rule), #0146 (S02, the page's paths named once and `modulepreload`), #0147 (S03, the frame, the contract's lists, the bell and the waiting dot), #0148 (S04, the overview's install step, the RTR's size once, the offline age) and #0149 (S05, the words and the clock hand, and a red silent hero's hand). Each card's "Owns" list splits the files so the five work apart; a change to a frozen face goes to the architect first. Until Terry rules on item 25, the running 1.0 MAY be measured by boxes, computed styles and screenshots only. Dev leads for #0145 (`local_3f79cdb0-d3c5-460d-9136-7b7a3ade9937`) and #0146 (`local_c8e1005e-21c4-4d03-9f9e-98ac5f905a21`) run in `/home/ubuntu/sc2/<nnnn>`, confirmed at Opus 5.5/high with `get_session`. The app refused the other three at first (its cap on sessions started for one message from Terry). On his "Restart all work", #0148 (`local_dddf5bed-93e5-4d3c-b94a-4157b032593e`) and #0149 (`local_933dc4c5-56c7-4064-a198-8beb386db9ca`) started at 1:47pm, confirmed at Opus 5.5/high. #0147's first start failed because the app's request to trust its folder was declined by a misclick; it started at 1:47pm (`local_50325ec4-3f9a-442d-aa12-417e9513a7e7`) once Terry said so. #0145 and #0146 stopped once on the account's monthly spend limit and resumed. #0145 was approved to change Board's constructor in `server/worker/index.ts` (#0146's folder), and to add the frozen faces `shared/lanes.ts`, `shared/json.ts` and `LIMITS`. S08, #0140, is Terry's device check. `v2.0-T06` goes in by swimcoach pull request 137, which also counts #0145 to #0149 in `v2.0` |
| Turn 6 ends | **All six cards in Ready For Review by 4:08pm EST on 2026-12-18; every dev lead archived.** `swimcoach-2` main is `535064f`: #0148's overview install step (31, `04331b2`), #0145's store migrations in `sc2_schema` and the lanes rule (30, `988de60`), #0149's words and clock hand (32, `ca50005`), #0146's one list of page paths and versioned `modulepreload` (34, `6e56b12`), #0147's frame, contract lists, bell and dot row (33, `6dfa09b`, reviewed twice because the dot row changed after the first approval), and #0150, found during the turn: the overview's slots rest at one height whatever the timing (35, `535064f`). **With them, all 58 reference renders match 1.0 to the pixel**, from 53,963 px at turn 5's end. #0147's dev lead took #0150 after #0147, so the turn had five sessions. Approved face changes: `shared/lanes.ts`, `shared/json.ts`, `shared/cli.ts`, `LIMITS`, `shared/config.ts`'s block, `shared/page-files.ts` (design 4.3), the contract's lists, `installOverview` and `OverviewDom.section`/`title`, and `reasonWords(…, asOf)`. Follow-ups named in the pull requests: OverviewProps and Parts.motion could be trimmed; the Title sizes 24 and 20 px are in two files; style.test.ts matches one selector; the agent list is still written in `shared/report-rules.ts` and `server/store/board-store.ts`; `page/frame/answer.ts`'s own `isRecord` and the page's `px()` helpers; overview.tsx's `to-<bin>` class; the tile values Done and Too early to call; and a guard that the store is built inside `blockConcurrencyWhile`. New on Terry's list: item 27 (the status line's gap), and item 23's note on versioned tables. Terry's device check #0140 is his, and SHOULD look at the dot row over the iPad's bottom inset, which no emulator here can show. `v2.0-T06` is removed by swimcoach pull request 139, and the keeper sends `stop` once it merges. **Turn 7 (the comparison) MUST start only on Terry's word** |
| Turn 7 | **Started 4:56pm EST on 2026-12-18** on Terry's "Start T07". #0141, the comparison, is two sessions working apart, each given [`docs/qualification/comparison-brief.md`](qualification/comparison-brief.md) (`7cee781`): `swimcoach 2.0 T07 comparison (Opus)` (`local_777fdd35-2e0c-4160-b174-e07747c00f1a`, Opus 5.5/high) and `swimcoach 2.0 T07 comparison (Fable)` (`local_a885a7ce-2a0c-4183-bf8c-0724f37a56d9`, started idle, set to Fable 5.2/medium, confirmed with `get_session`, then given the task). Each has plain copies of 1.0 at `v1.0.0` and 2.0 at `535064f` under `/home/ubuntu/compare/<who>/`, writes `report.md` (for Terry, describes 1.0's code) and `findings-2.0.md` (2.0's code alone), and the Opus one then writes `/home/ubuntu/compare/page.md`. **The architect MUST NOT read `report.md` or `page.md`**: they describe 1.0's code. It MAY read `findings-2.0.md` once a grep shows it names nothing of 1.0. Both comparers read 1.0's code, so neither MAY write 2.0's code. The Opus findings: no serious debt, 7 moderate (the refused sign-in's reason is never logged; a rollback past any migration stops the board; the verdict table written twice, page and server; the frame's 484-line closure; `THIRD-PARTY-NOTICES.md` wrong for what ships, a release blocker; every face written twice, in `design.md` and `api.ts`; browser runs need the slot lock), 11 minor. `v2.0-T07` (#0141) goes in by swimcoach pull request 140 |
| Turn 7 ends | **#0141 in Ready For Review by 5:48pm EST on 2026-12-18; both sessions archived.** Both comparers gave the same four answers: 2.0's code is a little cleaner than 1.0's, a little was bolted on, the specs were mostly clear and unchanged, and 2.0 did worse in places (nine by Opus, fourteen by Fable). Neither found a serious debt. The record is `docs/qualification/comparison-2.0/` (`ef47b14`): Terry's `page.md`, `report-opus.md`, `report-fable.md`, the two `findings-2.0-*.md` and `prep-check.md`. **2.0's architect and builders MUST NOT read `page.md` or the reports**, and a builder's brief MUST add them to its off-limits list. The 14 moderate debts in 2.0 are items 28.1 to 28.14 of `2.0-questions.md` (`66b2a17`), each with the architect's suggestion (9 fix, 5 accept); vision section 7 item 6 makes each Terry's call by name before the swap. Item 24 is answered by `prep-check.md` (`20b9c80`): the copies were made mostly alike, and any tilt is slight and against 2.0. `v2.0-T07` is removed by swimcoach pull request 141 (`07d51dd`), and the keeper sends `stop`. **Next MUST wait for Terry**: his rulings on items 28.1 to 28.14 (any fixes become a fix turn before the swap, which then becomes turn 9), and his device check #0140 |
| Turn 8 planned | **Terry, about 5:50pm EST on 2026-12-18: "Happy to take your recommendations"** on items 28.1 to 28.14. 28.1 to 28.9 are fixed in a new turn 8, and 28.10 to 28.14 are accepted by name (`2.0-plan.md`, turn 8; `d692395`). Its five cards are in Ready For Work under epic #0115: #0151 the notices, the faces and unused names (28.1, 28.4, 28.5); #0152 the sign-in check (28.2, 28.6); #0153 the verdict, once (28.3); #0154 the report's rules, pure (28.7); #0155 the page's parts draw cleanly (28.8, 28.9). The swap is turn 9, and #0142 is renamed E2.0-T09-S01. Each builder MAY read `docs/qualification/comparison-2.0/findings-2.0-*.md` and MUST NOT read its `page.md` or `report-*.md`, and a dev lead's brief MUST say so. **Turn 8 MUST start only on Terry's word.** When it starts, `v2.0-T08` (#0151 to #0155) and #0151 to #0155 in `v2.0` go in by swimcoach pull request, and the keeper MUST be told. Five dev leads is the app's cap on working sessions |
| Turn 8 | **Started 5:54pm EST on 2026-12-18** on Terry's "Start T08". Five dev leads, each Opus 5.5/high confirmed with `get_session`, each in its own clone `/home/ubuntu/sc2/<card>` at `535064f`: #0151 `local_8301b40e-2ab9-4587-8e50-38007b78f2b9`, #0152 `local_288ba266-af70-43e7-ae0a-5ed8e132f749`, #0153 `local_8a93d733-354b-4016-9999-a5e9f13e3d64`, #0154 `local_696f5051-37fb-49a8-b1da-f64bd2737bc2`, #0155 `local_ce7a6c9e-5cfc-43eb-873f-f018c6694fbd`. Each was given the clean room paragraph, with the comparison's `page.md`, `report-*.md` and `/home/ubuntu/compare/` added to the off-limits list, and the turn's rules and file owners, in `t08-common.txt` in the architect's scratchpad. `v2.0-T08` goes in by swimcoach pull request 142. **Terry's device check #0140 (T06-S08) is still open**: it was left out of `v2.0-T06` because it is his, and it gates the swap (vision section 7, items 3 and 5). **Terry made it turn 9 ("cool call it turn 9 then")**, once turn 8 has merged, because #0155 changes how the page's parts draw: #0140 is renamed `E2.0-T09-S01` and waits for all of turn 8, and the swap is turn 10, #0142 `E2.0-T10-S01`. The keeper puts that build on `swimcoach-test`, and the check SHOULD include the dot row over the iPad's bottom inset |
| Turn 8 ends | **All five cards merged and in Ready For Review by 6:53pm EST on 2026-12-18.** `swimcoach-2` main is `e4da8c6`: #0154's report rules, pure (37, `4bda5a5`), #0152's sign-in check (36, `1f33049`: the refused reason logged, `run` one function a rule, two tests pin the order of the rules), #0153's verdict once in `shared/verdict.ts` (38, `444c70e`), #0151's notices, faces and unused names (40, `6357fa9`: allowed baseline patch 05, the license texts in `third_party/`, design.md's face blocks now pointers, `noUnusedLocals` and `noUnusedParameters`), and #0155's parts drawing cleanly (39, `e4da8c6`). Items 28.1 to 28.9 are fixed. Every PR had two votes, and every suite and look-diff (0 px on 58 renders) passed. The reveal case for UX-104 flaked once on three branches at load 15 to 20, and passed 10 of 10 alone on branch and main: item 28.13, accepted. Follow-ups: the new `third_party/` license files are not in `baseline-paths`; design.md's "no `bin`" is wrong; `OverviewProps` still carries unused `page` and `motion`; `motion.leaving()` changes the motion's state during the overview's render. Dev leads #0152 to #0155 are archived, and their clones are deleted. **#0151's session (`local_8301b40e-2ab9-4587-8e50-38007b78f2b9`) is not**: the app reports live work it says it no longer has, so Terry MAY archive it from the sidebar. `v2.0-T08` is removed by swimcoach pull request 143, and the keeper sends `stop`. **Turn 9, Terry's device check (#0140), MUST start only on his word**: the keeper puts `e4da8c6` on `swimcoach-test`, then Terry checks UX-163, 164, 166, 171 and 172 on the iPhone, UX-255 and 256 on both devices, and the dot row over the iPad's bottom inset |
| Turn 9 | **Started about 6:58pm EST on 2026-12-18, on Terry's word ("start T09").** One card, #0140, Terry's device check, now In Progress. The keeper puts `swimcoach-2` main `e4da8c6` on `swimcoach-test`. Terry checks UX-163, 164, 166, 171 and 172 in the iPhone's home-screen app, the swipes on 1.0 and 2.0 on both devices (UX-255 and 256), and where the dot row sits above the iPad's bottom edge; proven by his word. No dev lead runs. The `v2.0-T09` milestone (ticket 140, cap 1 hour) is added by its own pull request on `localswim/0115-v2.0-milestones` by pull request 144, after pull request 143 ended `v2.0-T08`. The keeper put `e4da8c6` on `swimcoach-test` at 7:05pm and keeps its log tail running. **Turn 9 has no dev lead, so `v2.0-T09` ends when Terry gives his word on the check**: it is then removed by pull request before the keeper sends `stop`, the keeper puts 1.0 back on `swimcoach-test`, and #0140 moves to Ready For Review. Terry asked to archive #0151's dev lead, and the app refused twice with "live work"; he MAY archive it from the sidebar. **Turn 10, the swap, MUST start only on his word** |
| Turn 9 ends, turn 10 starts | **Terry, about 7:20pm EST on 2026-12-18: "device check passed, let's move to the swap".** #0140 is in Ready For Review, and the keeper puts 1.0 back on `swimcoach-test`. **Turn 10, the swap (#0142), started at 7:21pm** with one dev lead, `local_92e2f171-912f-4b40-905f-0eb79bec2fde` (Opus 5.5/high, confirmed with `get_session`), in `/home/ubuntu/sc2/0142`. Its brief is `t10-brief.txt` in the architect's scratchpad. It writes:
- the keeper's production runbook, `docs/proofs/swap-production.md`, in its own pull request, which MAY merge before the swap;
- the CI deploy job, on `localswim/0142-deploy-job`, which MUST NOT merge before the swap minute (design 4.2).
It deploys nothing. `v2.0-T09` gives way to `v2.0-T10` (ticket 142, cap 2 hours) by swimcoach pull request 145. **Before the deploy:**
- Item 21 MUST be answered by a 1.0 session as behavior; the keeper was asked.
- Terry MUST add the deploy token and account ID as `swimcoach-2` secrets (vision 7); none are set.
- Terry decides items 18 and 23, or accepts them.
- The architect prepares the pull request that stops 1.0's repository deploying.
- The swap SHOULD run while agents are quiet; the keeper was asked which milestones are live.
Terry asked to archive #0151's dev lead again; `stop_session` found it idle, and `archive_session` still refuses with "live work" |
| Swap timing | **Terry, about 7:30pm EST on 2026-12-18:** asked when to swap with four other projects' agents reporting every 10 minutes, he said "whatever you recommend". When the architect proposed a quiet window, he said **"I am the only user so it isn't disruptive"**. So **the swap MAY run as soon as it is ready, with agents reporting.** The keeper SHOULD keep the time from hop 1 to hop 2 short, and its reporter MAY keep running. What can happen in that gap:
| Swap ready | **By 8:26pm EST on 2026-12-18.**
- **The runbook:** `swimcoach-2` `docs/proofs/swap-production.md` (PR 41, `8c8fb16`, two votes after three review rounds), with `tools/carry-over/snapshot.ts` and `record.ts`.
- **The commit to deploy:** `f7e7a45f1f981f1b783a96610bde510ec71c40d5`, the merge of PR 43 (8:51pm). PR 43 adds a tail liveness check, after the keeper found a `wrangler tail` silent for 17 minutes at the 7:05pm `swimcoach-test` deploy. It also makes the probes print no host when a request fails.
- **The deploy job, PR 42 at `012e8b3`:** approved by both votes and held with auto-merge off. The architect merges it at runbook step 12, once 2.0 is kept and Terry's secrets are set. Its rules:
  - The secrets reach only three steps.
  - It deploys only main's head.
  - It requires Board's exports entry exactly and no migrations.
  - The version is 2.0.0.
- **The architect's rulings:**
  - swap.md's try/finally is replaced by the runbook's "When to put 1.0 back".
  - 1.0 stops deploying by disabling every active workflow of its repository, with no change to its code.
  - Moving `C:\Projects\swimcoach` to 2.0 is a later step, on Terry's word.
  - Tag `v2.0.0` at PR 42's merge commit after step 12.
- **Waiting on Terry:** his go, his OK on items 18 and 23 (the runbook's "Before the sitting" assumes it), and the secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` in `swimcoach-2`, none set at 8:26pm. Nothing MAY merge to `swimcoach-2` main from step 2 to step 12 |
| Stopped for the night | **Terry, to the keeper, about 9:30pm EST on 2026-12-18: "gonna stop dev for the night. tell architect to green light you to stop host ASAP".** The swap did not start, and nothing was deployed to production. Everything is pushed: the 1.0 repository's `main`, `swimcoach-2`'s `main` (`f7e7a45`) and every card branch. No dev lead or run was working. #0142's dev lead was idle; it was ended on 2026-12-27, before the folder's move. PR 42 (the deploy job, `012e8b3`) stays open and approved, with auto-merge off, until step 12.
**To resume:**
- Terry gives his go, his OK on items 18 and 23, and the two secrets in `swimcoach-2`.
- The keeper runs `swap-production.md` at the then head of `swimcoach-2` main. That head is `f7e7a45` unless something merges first; if anything does, the architect gives the new COMMIT.
- `v2.0-T10` passed its 2-hour cap at 9:23pm. The architect left it there, rather than hide the overrun |
- A report sent to 1.0 after hop 1 is lost. The card shows 1.0's last carried report until that agent's next report, about 10 minutes later.
- A report sent to 2.0 before hop 2 is kept, because the carry skips that milestone.
- A stop sent in the gap can be undone, so the milestone comes back. The keeper SHOULD read production's state just before hop 1 and after hop 2, counts and times only, and tell Terry of any milestone that differs.
Item 18's restart of trends, charts and clocks stands as written. Item 21 was answered by the keeper at 7:23pm (2.0-questions; `b8bafee`): its MUST is met |
| Items 18 and 23 accepted | **Terry, to the keeper, about 7:37pm EST on 2026-12-27: "Yeah whatever that's fine"**, after the keeper explained both items; he set no condition. The keeper relayed it (its handoff, `37914a7`), and it is written into `2.0-questions.md`, items 18 and 23. The swap did not start. **Still waiting on Terry:** his go, and the secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` in `swimcoach-2`, neither set at 7:45pm. `swimcoach-2` main is still `f7e7a45`, and PR 42 is open at `012e8b3`, mergeable, with auto-merge off |
| Turn 3 | **Done at 10:29pm EST.** #0128 to #0133 and #0144 are merged (`swimcoach-2` PRs 13 to 20, 20 being the CI docs) and in Ready For Review, and the three follow-up claims pull requests are merged: 21 (#0132's alerts rows), 22 (#0130's overview rows, UX-054 among them) and 23 (#0131's project rows, plus the frame rows UX-002 and UX-282 that the project display finishes). Main's claims select 182 browser cases. `main` requires `check` and `windows` (ruleset 29856195, changed by the architect after PR 17). All six dev leads are archived. Started 9:02pm EST on Terry's word; #0129's dev lead started at 9:20pm on his "Start #0129", because the app allows 5 working sessions for one of his messages. **The claims rule this turn set, which later turns MUST keep:** a card claims only rows whose every case passes on main plus its own part; rows that need another card of the same turn go in a follow-up claims pull request from a fresh branch, and the turn is not done until those land. Frame rows (`docs/design.md` 6.2) still unclaimed: UX-221 and UX-281 (need #0134's motion), UX-260 (one case needs #0135's departed project), and UX-163, 164, 166, 171, 172, 255, 256, 257, 263 and 268, which have no browser case. Page file names MUST be `[a-z0-9-]+`, style sheets `[a-z]+` (PR 14) |
| The repository | `SixbucksSolutions/swimcoach-2`, public. `main` requires CI's `check`; auto-merge and branch deletion on merge match 1.0's settings. Its CI fails on any difference from 1.0's copied contract, suites and documents that is not a listed patch in `BASELINE.md`, and on any of 1.0's source anywhere in its history |
| The checkouts | One clone per card under `/home/ubuntu/sc2/<card>`, each a dev lead's starting folder (`start_session` with `cwd`). `/home/ubuntu/sc2/main` is the architect's |
| Reviews | Give each reviewer subagent a clone folder of its own in the scratchpad (two once collided in a shared one). **A brief MUST say: run only the tools the repository installs, never `npx <tool>` for one it does not.** On 2026-12-17 a reviewer ran `npx biome check` in a clone of `swimcoach-2`, which has no Biome, and npx fetched and ran an unrelated npm package named `biome` (0.3.3, an environment-variable tool with no install scripts); an earlier session had done the same with the placeholder package `tsc` 2.0.4. The architect deleted both from `~/.npm/_npx` at 9:50pm EST. Two votes on every pull request: the architect's, and an independent `Opus/high` subagent given the clean room paragraph and the card's brief. After changes, send the fixes back to the same subagent with `SendMessage`. Post the approval comment naming both votes, then `gh pr merge --auto --squash`. Move the card to Ready For Review with the squash commit; 2.0 has no deployment until turn 10 |
| 1.0's code reviews | Reports in `/home/ubuntu/review/out/` (`opus.md`, `fable.md`), outside git, made from the plain copy that `/home/ubuntu/review/PREPARATION.md` describes. 2.0's builders MUST NOT read them; turn 5 (#0138) MUST prepare 2.0's and 1.0's copies the same way, and turn 7 (#0141) compares |
| Milestones | `scripts/milestones.json` holds `v2.0` (#0116 to #0142 and #0144, cap 14 h). `v2.0-T03` was removed by PR 132 when turn 3 ended. `v2.0-T04` (#0134 to #0137) goes in by pull request when turn 4 starts, and the keeper MUST be told. All of the board's work is also tracked in swimcoach (AGENTS.md) |
| The host | 16 processors, 61 GB, a 40 GB disk at 45% after turn 3's six clones (moved by the keeper on 2026-12-17 at the turn 2 to turn 3 boundary). Ask the keeper if the disk passes 80% |
| Browser runs | **4 slots, proven 2026-12-17 at 9:00pm EST** and set in `~/.config/swimcoach/webkit-slots`: 30 cases (the status line's motion, the overview's motion, then the overview's cases) run 4 at once, three rounds, against 1.0's page with 1.0's browser suite: 360 of 360 passed. The very first run on the new host failed UX-274 and UX-235 alone, on a cold start; every run after it passed. Every WebKit run goes through `dev/webkit-slot.sh` in `swimcoach-2` |
| Leases | One `xl` lease, made by the keeper at 8:22pm EST, covers the whole host and everyone on it, until 4:22am EST, renewable. No lease per turn is needed while it holds |
| Starting sessions | Only on Terry's own words in this session; the app refuses a start on a turn another session began. **So start a turn's dev leads in the same reply as his word**: have the clones, the briefs and the keeper's lease ready before you ask him, never wait for a peer's answer first. On 2026-12-18 the architect asked the keeper about the lease after Terry's "Start T04", started the dev leads on the keeper's reply, was refused, and needed his "Start the dev leads" at 9:16am EST. It runs at most 5 sessions at once for one of his messages. A model above the architect's is not applied at start: stop the session at once, `set_session_model`, confirm with `get_session`, then message it to start over (done for reviewer B, which ran its first 20 seconds on Opus) |
| The keeper | `swimcoach Agentspace keeper (laptop)`, by that name with `SendMessage`. It deploys, holds the Cloudflare and AWS credentials, and reads 1.0's files this session MUST NOT read, sending values only |
| The architect's model | Opus 5.5 at high, set by Terry in the app. AGENTS.md says Fable for swimcoach's architect; the model is his call |

**Open, for later turns:**

- **Look differences in the frame's code**, found by #0131's and #0130's reviews measuring renders against V1's: (1) the clock hand: V1's stroke is about 4 CSS px and 2.0's about 2.3 (`stroke-width: 2.4` in `frame.css`), and V1's arrowhead is larger and its shaft longer, with the tips in the same place (`page/kit/hand.tsx`); (2) hyphens are spaced in every overview render ("acorn - press", "Toss - up") because the frame sets `body { font-variant-numeric: tabular-nums }`, which brand.md section 4 asks for on numbers only. Neither is a turn 3 card's part. Turn 5's look card (#0139) compares every screen with the reference renders, and MUST take it up there. The 1.00 line's dashes match V1; the rows first blamed on them were the 1.00 label, fixed in #0131's PR 16. On the iPad, at the 1.09 scale, that label still sits half a CSS px low on six project renders, and the back link's "All" differs by a few anti-aliased pixels: #0139 MUST look at both.

- **The chance's two edge cases**, `n <= 0` before `left <= 0`: no fixture pins the order. Card #0121 MUST settle it
  against the running 1.0, never its code.
- **For turn 4's motion card (#0134)**, from #0130's review: it MUST claim UX-221, whose case "Turning the iPad while the cards glide refits them" also proves UX-235; the overview draws a ghost with its Title line only, no blurb and no RTR, which MUST be checked against the running 1.0; and `onWarn` calls `refit()`, which can `page.redraw()`, before `motion.warn`, so `play` and `warn` can both see one geometry change in one task.
- **More look differences for #0139**, from PR 26's review of the departed render against `design/v1-reference/`: the project display's trend arrow's shape and the chart's "1.25" label differ from 1.0's. In a layout of 4 Cards and the GO CODE REVIEW line, 2.0's slot at rest is about 112.45 px where 1.0's is 112.5 (#0134). At rest, 2.0's `.rt` box has line-height 1 (33 px tall where 1.0's is 45, the glyphs in the same place), found by #0134. #0135 works around the frame's `tabular-nums` in its own notice (`font-variant-numeric: normal`); #0139's fix of the frame's `body` rule SHOULD remove that override.
- **The departed notice fades in** (0.3 s, ease-out, measured on 1.0 from screenshots by #0135), but brand.md 6 says polls MUST NOT fade or flash, with two exceptions; this is a third no document states (2.0-questions item 22).
- **Turn 10's swap steps SHOULD start from `swimcoach-2` `docs/proofs/real-address.md`** (#0137, proven by run 3), with two gaps the last review found: "Putting 1.0 back" SHOULD also name `404`/`400` as a mixed pair, and say what to do after 10 mixed tries.
- **The `overview-offline` reference render flaked, and the cause is found (card #0150, E2.0-T06-S06).** It is not the gray fade and not turn 6: 2 to 3 renders in 40 on the iPad, both at `swimcoach-2` `d335e32` and at `6e56b12`, and none on the iPhone in 80. While the card area glides for the warning line, the overview's ResizeObserver refits mid-glide and redraws only when the slot moves by more than `SAME_SLOT_PX` = 0.01 (`page/overview/overview.tsx:35`, `:290`), so the slot can rest up to about 0.007 px off. That is invisible (at most 0.09 CSS px over 9 rows), but it sometimes crosses a device-pixel boundary. Redrawing on any change made 40 of 40 renders identical on each device, and the glide, health and status-motion cases passed 29 of 29. Found by an Opus 5.5/high subagent of the architect on 2026-12-18. Its evidence (the render runs, the `--slot` write log and the diff pictures) is in the architect's session scratchpad, under `flake/`, which does not outlive a reboot.
- **For turn 6, from #0139 and its reviews:** the clock hand's shape and placement and the bell's clapper and slash (`swimcoach-2` `docs/proofs/look.md`), drawn by a session that has not seen 1.0's markup, from measurements only; the behavior differences look.md lists (the dot before the first good poll, the offline render's age, a red silent hero's hand, 1.0's Cards as buttons, the gap between the mark and the wordmark); and `<link rel="modulepreload">` lines written by the build, which UX-268 allows, to cut the page's six-deep import chain to about two round trips through Access (PR 29's reviewer).
- **The deploy window** (2.0-questions item 23): after a deploy, the Durable Object runs the old class for up to a minute, and on #0137's runs that class started 2.0's object and made its own tables there. 2.0's tables now start with `sc2_` (#0137). The object `swimcoach-2.0-board` on `swimcoach-test` holds the old class's tables from runs 1 and 2, which 2.0 ignores.
- **1.0's board object wakes under 2.0's class** (2.0-questions item 21). Ask a 1.0 session for behavior, never names: on 2026-12-18 the architect asked the keeper for 1.0's table, column and object names, which vision section 3 does not allow, and got them. They MUST NOT reach a 2.0 builder.
- **The real swap (turn 10)** follows `swimcoach-2`'s `docs/proofs/swap.md`, "What turn 8's swap MUST carry from this".
- **1.0's open items** are in [handoff-1.0.md](handoff-1.0.md) section 7 and in Backlog; 2.0 does not take them up.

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
