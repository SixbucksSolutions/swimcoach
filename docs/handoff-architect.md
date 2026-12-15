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
6. **Tell Terry in a few lines where things stand** ([Where it stands](#where-it-stands)) and ask
   what he wants next. swimcoach's V1 work comes from his stick time, not a planned list (AGENTS.md).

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
  once merged and deployed, with the pull request and commit commented. Bot cannot move a card out
  of Backlog or into Completed; those are Terry's.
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

## Where it stands

**As of 2026-12-14, 7:08pm Eastern.** Terry had the keeper take a size `m` lease and start the
architect on 2026-12-14 for one quick card, #0075; the lease expires 2026-12-15. If a line here is
stale, `git log`, the board and [docs/planning/RESUME.md](planning/RESUME.md) are right.

| What | State |
| --- | --- |
| The product | V1, in production at `https://swimcoach.sixbuckssolutions.workers.dev`, behind Cloudflare Access. The primary viewer is Terry's iPad Air 11 inch (M2) in portrait, home-screen app: since #0073 (PR #79, 2026-12-13) a 4/9 slot grid at scale 1.09, laid out at 752 x 1082 (UX-219 to UX-221, superseding UX-214, UX-215 and UX-218), no wake-lock cap (UX-217); the iPhone 16 Pro is unchanged |
| #0073 | Nine half rows on the iPad at 1.09: Terry chose it over a 13 inch iPad Air ($799 for the same one extra row; two columns did not feel like good UX to him). Merged as `c531a19`, deployed as Worker version `f933fd99`, and completed by Terry 2026-12-13 ("Reviewed & approved"). It ran as a lone card, not as a release or turn milestone |
| #0075 | Alerts start on (Terry: "it's very rare if ever that I'd run the swimcoach app and not want audio alerts on"). WebKit plays no sound before a tap, so the bell opens as the on bell at half strength, the first tap anywhere brings sound to life, and a tap on the dimmed bell goes to full on, never off, with a 1.5 s wait before a still-dimmed bell can be turned off (UX-222 to UX-224; UX-129 superseded). PR #80, merged as `005388f`, deployed as Worker version `1ae38535`, and completed by Terry 2026-12-14 ("Reviewed & approved"). **Checked by Terry on his iPad, 2026-12-14:** "all tests passed -- started dimmed, tapped it and it came full on. closed and tapped a card and it came full on. Tapped when on and it toggles off/on/off/on properly". Asked whether he heard the chime on the dimmed bell's tap: "Yes, heard it". The ledger's manual cells for UX-222 to UX-224 still read "not yet checked"; the ledger is code, so the next pull request that touches it SHOULD record this check there. The reviewer's open design note, Terry's call: an asking tap on the dimmed bell never expires while sound stays off, so hours later the next tap on a still-dimmed bell turns alerts off. It ran as a lone card, not as a release or turn milestone |
| The board | Every card through #0071, and #0073 to #0075, completed by Terry; Backlog holds only the five proposed release epics, #0076 to #0080 |
| Proposed releases | v0.08 to v0.11 are proposals until Terry pulls one: none has a milestone or a turn plan, and the numbers are only a suggested order. v0.07 is under way (next row). Numbering (Terry, 2026-12-14): two digits after the point, v0.07 to v0.11, following v0.6; he first wrote 1.07 to 1.11 and corrected it the same hour. v0.07 (#0076): a green browser suite on the host, was #0072. v0.08 (#0077): metrics that match real work, was #0024, #0028, #0029. v0.09 (#0078): a page that moves with the news, was #0025, #0030, #0041. v0.10 (#0079): reporting and deploy hygiene, was #0026, #0031. v0.11 (#0080): ready for V2, was #0021 to #0023 and #0027. Terry, 2026-12-14: "replace all cards in backlog with these epics", so each of the 13 story cards was folded into its epic's description word for word (#0072's comment too) and archived; `card unarchive` brings one back, and a story gets a card of its own again when its release is planned |
| v0.07, under way | Epic #0076, In Progress on Terry's word, 2026-12-14. Three turns, because stories in a turn must be independent (AGENTS.md, "Releases, turns and stories"); the plan is in the epic's description. Each turn gets its own dev lead at Opus/high on the host, under a turn lease the keeper makes from the plan, and its own milestone; the architect reviews and merges. Terry approved keeping #0084 and one dev lead per turn ("all recommendations approved"). **T01 is done:** E0.07-T01-S01 (#0081, Ready For Review) is `docs/qualification/webkit-host-failures.md`, on `main` as `0ab6098`. No failure is a page defect: five cases read the page before something they started has finished, four of those fail on a GitHub runner too, and two more fail only on a starved host; UX-183 failed once in 25 runs on an idle runner, cause not known. `v0.07-T01` left `scripts/milestones.json` in PR #82 (`1739a02`), and the keeper was asked to send `stop` and release T01's lease. Its dev lead was archived on Terry's word and the keeper sent `stop` for `v0.07-T01` and released its lease. **T02 is done:** `swimcoach v0.07 T02 dev lead (EC2)`, Opus 5.5/high, wrote both stories. E0.07-T02-S01 (#0082, PR #84, `01c07d5`): UX-072/076, UX-109/110, UX-103 to 106/147, UX-179 and UX-180 wait for the page before they read it. E0.07-T02-S02 (#0083, PR #85, `fbc4546`): UX-178 waits for the page to draw the ghost, and the record's new section E7 pins UX-183's late fade-in on a fresh runner on an empty Mesa shader cache, reproduced on the host; not a page defect, the 420 ms bound unchanged. Both had the lead's and an independent Opus 5.5/high vote, are deployed, and are in Ready For Review. **The full suite on `main` passed 153 of 153 on the host** (one run, 2026-12-14, about 5:05pm Eastern). `v0.07-T02` left the milestone file in PR #86 (`76cf858`); the keeper was asked to release T02's lease, and sends `stop` once the dev lead is archived, which needs Terry's yes. **T03 is running** (Terry, 2026-12-14: "Archive, start T03"): `swimcoach v0.07 T03 dev lead (EC2)`, confirmed on Opus 5.5/high with `get_session`, works E0.07-T03-S01 (#0084), CI runs the browser suite, on branch `localswim/0084-ci-browser-suite`. Its brief asks for ten GitHub runner runs of the browser job on the final head, E7's advice (full order, warm Mesa's cache first), and a recommendation on whether the job joins the required `check`; that choice is Terry's and goes to him with the pull request. It opens the pull request and the architect reviews and merges. `v0.07-T03` (ticket 84) is in the milestone file (PR #87, `3a22622`). **Terry, 2026-12-14: "go ahead and extend all caps to 6am, you can run overnight".** Both leases, the architect's and T03's, run to 6:00am Eastern on 2026-12-15 (the keeper renewed them), and both milestone caps end just past then (`v0.07` 17.25 hours, `v0.07-T03` 12.5; PR #89, `22e28a6`). The host is still released after an hour without activity, so a long quiet wait on it MUST be wrapped in `agentspace-touch -- <command>` (the keeper, 2026-12-14). As of 6:50pm Eastern the dev lead had draft PR #88 open with the suite inside the required `check`, a cache for WebKit's Ubuntu packages after a slow mirror took 24 minutes of one job, and a 45-minute job limit; the ten runner runs had just begun. The T02 dev lead is archived and `v0.07-T02` stopped. After #0084 merges: move it to Ready For Review, remove `v0.07-T03` from the file by pull request, tell the keeper, and archive the dev lead only on Terry's yes. When #0084 is in Ready For Review, every story of epic #0076 is, and Bot MAY move the epic to Ready For Review (AGENTS.md, "An epic card"), which ends `v0.07`: remove it from the file first. How a dev lead is started: on Terry's own words in this session (the app refuses a start on a turn a peer's message began); stop its first turn, set Opus and high, confirm with `get_session`, message it to begin again; it only reads until the keeper's lease go-ahead is passed on. |
| The UX ledger | 224 rows, 64 superseded. Nine slots at once (UX-219) is not yet seen on Terry's iPad; UX-220's scale is, in his 2026-12-13 screenshot of six Cards |
| Milestones | `scripts/milestones.json` is empty; nothing is being reported |
| In flight | Release v0.07: T01 and T02 done, T03 running under its dev lead (see "v0.07, under way") |
| Known gap | None known in the browser suite on the host since T02: it passed 153 of 153 on `main`. Run it alone: a second browser run or any CPU-heavy job at the same time makes UX-184 and others fail (`docs/qualification/webkit-host-failures.md`). The suite does not run in CI until #0084 |
| Still open from before | The fake-data motion test (RESUME, "Next") |
| The host | Architect on Fable 5.2 since 2026-12-14, on Terry's word (it was Opus 5.5/high). `npm ci` and `npm run check` pass; `gh` is signed in; `uv` is installed; Playwright's Chromium and WebKit are installed, with their system libraries. Root disk 19 GiB, 55% used; 2 vCPU, 7.5 GiB. Agentspace releases a lease after an hour with no proof of life (agentspace `docs/using-agentspace.md`, "Proof of life"); a working session is proof |
| The board from the host | `scripts/localswim.sh` answers. `card list` returns only its first 50 cards and refused the `--cursor` it returned (HTTP 400); `board get --view lanes <board>` returns every card with its lane, and is the one to use |
| The keeper | Not listed by `ListAgents` from the host (Remote Control off); reachable by its session id, which the architect's start prompt gives |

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
