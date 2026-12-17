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
   with [the next piece of work](#next-release-v011-reporting-and-deploy-hygiene) if he has approved one, or ask what he wants next. swimcoach's V1 work comes from his stick time, not a planned list (AGENTS.md).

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

## Next: release v0.11, Reporting and deploy hygiene

**Epic #0079, in Backlog on 2026-12-17, when Terry asked for this handoff** ("we have 0.11 in backlog. Do a handoff to 0.11
and then give a post clear prompt to work it"). His start prompt says what he approves; what it does not name still
needs his word. Nothing here changes his screen. The card's description and its four comments are the source; every line
below was checked against the code and the docs on 2026-12-17.

**Recommended shape: one turn, T01, with no dev lead and no turn lease.** Two small code stories, which you write yourself,
each with an independent `Opus/high` review, and one account change that is Terry's. Suggested cap: 2 hours for both milestones.
A turn normally gets a dev lead (AGENTS.md, "Roles"), so working without one needs Terry's yes; his start prompt gives it.
With no dev lead, `v0.11-T01` runs from the start of the work until its last story is deployed.

| Story | Who | What |
| --- | --- | --- |
| E0.11-T01-S01: Narrow the CI token to the swimcoach Worker (was #0031) | Terry, on your steps | See "The token" below |
| E0.11-T01-S02: CI's install step uses only the package sources it needs | You | See "The install step" below |
| E0.11-T01-S03: Wrangler and the Vitest plugin without the `ws` advisory | You | See "The advisory" below |

**The token.** "swimcoach CI Deploy" is an account API token with Workers Editor and Account Settings Read on the entire
account, so a leaked one could deploy over `fga-api` and `fga-m28-stage` (RESUME, risk 5). Cloudflare now lets an
account-owned token name **Specified Workers** with the **Editor** role
(<https://developers.cloudflare.com/workers/authorization/workers/>), and Editor on one Worker is enough to deploy it.

- Terry does it in the Cloudflare dashboard: Manage Account, Account API Tokens, "swimcoach CI Deploy", edit. Walk him through it
  one step per message. Account Settings Read SHOULD stay. The docs read on 2026-12-17 did not say whether editing keeps the
  token's value; if the dashboard shows a new value, he sets it himself with
  `gh secret set CLOUDFLARE_API_TOKEN --repo SixbucksSolutions/swimcoach`. The value MUST NOT reach you or this host.
- **Do it before S02 and S03 merge**, so their deploys prove it. If a deploy is refused, production keeps the version it
  has, and he widens the token again.
- The new scope MUST be recorded in RESUME, risk 5 and step 3 of the credentials list.

**The install step** (`.github/workflows/ci.yml`, "Install WebKit and its system libraries"). It runs `apt-get update`
over every source on GitHub's image, Microsoft's included. `packages.microsoft.com` answered 403 three times on
2026-12-16 (run 49916058936, first attempt), and the required check failed before any test ran.

- Leave out the sources we install nothing from, for this job only.
- The final errors blame an Ubuntu mirror and say "not this change" whatever went wrong. They SHOULD say only what is
  known. Pull request #91's approval comment lists that and two smaller notes on the same step.
- The pull request's own `check` runs the step, so it is its own proof. The worst case MUST still fit the job's 45 minutes.

**The advisory.** `npm audit` in the root reports `ws` below 8.22.3 (GHSA-37g9-w4hg-h9qr, high, counted 4 times) through
Wrangler 4.162.0, Miniflare and `@cloudflare/vitest-plugin` 1.8.2. They are development tools and not in the deployed
Worker, so nobody using the page is exposed. On 2026-12-17 npm's fix was plugin 1.12.1, and the latest Wrangler was
4.175.0; the two SHOULD come from matching releases, because each brings its own Miniflare.

- Versions are pinned exactly. `happy-dom` brings `ws` too, so check `npm ls ws` as well as `npm audit` afterward.
- A new Wrangler can change the generated `src/worker-configuration.d.ts`, which `npm run check` compares: run
  `npm run types` and read the difference.
- All four acceptance suites MUST pass, because `tools/local-service` runs on these packages. Find out which Wrangler
  CI's deploy step uses, and say so in the pull request.
- Any other package update is out of scope.

**Two decisions for Terry, one at a time:**

1. **The Codex cadence (was #0026). Recommendation: close it as OBE.** The worry was that a report depending on an idle agent
   thread gets missed, as at 3:00pm and 3:10pm on 2026-11-14. What overtook it: agentspace projects now report from a script the
   keeper runs, not from an agent's thread ([docs/agents/swimcoach-reporting.md](agents/swimcoach-reporting.md)), and any silent
   agent's card turns gray after 25 minutes. Nobody has checked whether the localswim V2 UI agent kept its schedule since; ask him whether he
   has seen a wrong gray card. No card is needed if he agrees; say so on the epic.
2. **Two agents reporting one milestone with slightly different hours** (epic comment, 2026-12-15). Each small step down restarts
   its trend, so the card stays Too early to call. **Recommendation: leave it out, and decide it when V2 is planned.** One reporter
   sends each milestone today, so it does not happen, and a tolerance changes the contract (api.md 4.4 step 4).

**Order of work:**

1. Move #0079 to In Progress, if his prompt approves it. Write the plan into its description, keeping the words
   that are there, and create the three story cards in Ready For Work.
2. Add the milestones `v0.11` and `v0.11-T01` to `scripts/milestones.json` by pull request, with the start read from the
   clock, and tell the keeper to pull and start the reporter, which is stopped.
3. Walk Terry through the token. Start S02 while you wait for him.
4. Bring him the two decisions.
5. Close: the stories and then the epic to Ready For Review, the milestones out of the file by pull request, then the keeper stops
   the reporter and sends `stop`. Update this file.

### After v0.11: V2, when Terry asks for it

V2 is a release of its own and has no epic yet. It MUST NOT start before he says so. Its first decision is his: what to build
it on, his Go and SQLite design or Cloudflare again (concept.md section 14).

**Terry's swipe test** of UX-255 and UX-256 on the iPhone and the iPad is still open; the steps are in those rows. He
completed #0096 without saying whether he tried it. When he tells you, record the result there by pull request.

### Just closed: release v0.10, Ready for V2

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

### Just closed: release v0.09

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

### Just closed: release v0.08

**Terry completed epic #0077 and stories #0085 and #0086 on 2026-12-16.** Live since 2026-12-15, 5:38pm Eastern:
RTR leaves out tickets in Needs Terry; trend, pace and the stall timer count active time only; every
threshold kept its value; the API date is 2026-12-15. Pull requests #94, #96 and #97. His words are in
concept.md section 8, items 1, 2, 11 and 16, and the evidence is in
[v0.08-metrics-data.md](planning/v0.08-metrics-data.md).

**At a release's end the keeper MUST stop the reporter before sending `stop`.** With an empty milestone list the
reporter prints nothing, so there is no line to wait for.

## Where it stands

**As of 2026-12-17, 11:29am Eastern.** Releases v0.07 to v0.10 are live and completed by Terry, and all their milestones
are stopped. No dev lead is running, no turn lease is open, and no story is in work. `scripts/milestones.json` is empty
and the reporter is stopped, until v0.11's milestones are added. Your own lease ends at 3:48pm today; after that, ask the keeper. If a
line here is stale, `git log`, the board and [docs/planning/RESUME.md](planning/RESUME.md) are right.

| What | State |
| --- | --- |
| The product | V1, in production at `https://swimcoach.sixbuckssolutions.workers.dev`, behind Cloudflare Access. On Terry's iPad, a 4/9 slot grid at scale 1.09, laid out at 752 x 1082 (UX-219 to UX-221); alerts start on, with a dimmed bell until the first tap (UX-222 to UX-224) |
| The board | Epic #0077 (v0.08) and its stories #0085 and #0086 were completed by Terry on 2026-12-16. Epic #0078 (v0.09) and its stories #0087 to #0089 were completed by Terry by 2026-12-17. Epic #0080 (v0.10) and its stories #0090 to #0099 were completed by Terry by 2026-12-17. One proposed release epic is in Backlog, #0079. Terry has completed every other card |
| Releases | v0.07 (#0076, a green browser suite) was completed by Terry on 2026-12-15. v0.08 (#0077, metrics that match real work) was completed by Terry on 2026-12-16. v0.09 (#0078, a page that moves with the news) was completed by Terry by 2026-12-17. v0.10 (#0080, ready for V2) was completed by Terry on 2026-12-17. v0.11 (#0079, reporting and deploy hygiene) is next (above). The two swapped numbers on 2026-12-16 (Terry: "If those are backwards, renumber the versions"), because v0.11 holds nothing up and needs no dev lead. Terry, 2026-12-14: "replace all cards in backlog with these epics", so 13 story cards were folded into the epics' descriptions word for word and archived; `card unarchive` brings one back, and a story gets a card of its own again when its release is planned |
| CI | The browser suite, 225 cases in WebKit, runs inside the required `check`, so it gates every merge and deploy (Terry, 2026-12-15: "recommendation approved"). `check` takes 6 to 8 minutes. A failed `check` on `main` MUST be re-run only while its commit is still the newest there, or the re-run deploys the older commit. Everything found is in `docs/qualification/webkit-host-failures.md` |
| The browser suite on the host | Passed 225 of 225 on pull request #116, 2026-12-17. Run it alone: a second browser run or any CPU-heavy job at the same time makes its timed cases fail |
| Starting a dev lead | Only on Terry's own words in this session (the app refuses a start on a turn a peer's message began), under a turn lease the keeper makes from the epic's plan. A new session inherits the architect's model, so stop its first turn, set Opus and high, confirm with `get_session`, and message it to begin again. Each turn gets one dev lead and its own milestone, `v<release>-T<nn>`, which leaves the file before the keeper sends `stop`. Archive a dev lead only on Terry's yes |
| Messages during a turn | The keeper's reply to this session arrives only after the architect's turn ends, so a dev lead is started on HOLD inside Terry's turn and released by message once the keeper confirms the lease |
| Session tool calls | `stop_session`, `set_session_model` and `archive_session` usually fail once with "a hook changed this call's input". Send the call again with exactly the input the error quotes |
| The host | The keeper holds the leases and knows when yours ends; ask before starting a turn, since yours MUST outlast it. Released after an hour without activity, so a long quiet wait MUST be wrapped in `agentspace-touch -- <command>` (the keeper, 2026-12-14). 2 vCPU, 7.5 GiB. `npm ci`, `npm run check`, `gh`, `uv` and Playwright's Chromium and WebKit all work |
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
