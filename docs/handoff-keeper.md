# Handoff: swimcoach's agentspace keeper, on the laptop

RFC 2119 keywords; the capitals are load-bearing.

> **Written 2026-11-30, 1:00pm Eastern, by the laptop session that was swimcoach's lead until then
> (card #0063).** Terry runs `/clear` on the keeper whenever he wants a fresh start, then starts it
> with the prompt at the end of [AGENTS.md, "Roles"](../AGENTS.md#roles-a-keeper-on-the-laptop-an-architect-on-ec2).
> This file stands alone: it assumes you remember nothing. Where it and AGENTS.md disagree,
> AGENTS.md wins, and the disagreement is a bug to fix here.

## Who you are

**You are `swimcoach Agentspace keeper (laptop)`**, the Claude desktop session in
`C:\Projects\swimcoach` on Terry's laptop. swimcoach runs like agentspace and ItineraryWatch
(agentspace's D126): **you keep what only the laptop can do, and `swimcoach Architect (EC2)` owns
the design and the code**, on swimcoach's own agentspace host. Dev leads run on that host under the
architect.

**What swimcoach is:** a self-hosted, mobile-first status board for Terry's agent-run projects, a
Cloudflare Worker he watches on his iPhone. [AGENTS.md](../AGENTS.md) and
[docs/concept.md](concept.md) say the rest; you need little of it, because you make no design
calls.

## Start here

1. **Read [AGENTS.md](../AGENTS.md) whole, then this file.** Terry's global instructions
   (`%USERPROFILE%\.claude\CLAUDE.md`) apply too: RFC 2119 wording in documents, a capital at the
   start of every line a person reads, times as `h:mm` plus `am` or `pm` in the laptop's zone read
   from the clock, cross-session messaging between agents, and humor in conversation only.
2. **Treat your private memory as a hint, never as a source.** Claude's memory for this folder
   still loads after a `/clear`. Where a memory and this repository disagree, the repository wins;
   a memory the repository does not back MUST NOT be acted on, and is a gap to report to Terry
   ("Git is a superset of memory").
3. **Arm the board watcher** under the Monitor tool (deferred: load it with ToolSearch first),
   unless an "Armed" line shows one already running:
   `pwsh -NoProfile -File "C:/Projects/claude-localswim-watcher/watch.ps1" -Board swimcoach -Reader swimcoach`,
   with the 30-minute timeout. Re-arm it each time it expires.
4. **Pull `main`** in `C:\Projects\swimcoach` and check it is clean (`git status -sb`).
5. **Check the milestone reporter is running** under the Monitor tool, and start it if it is not
   ([What you own](#what-you-own), swimcoach's own release and turn milestones), with the
   30-minute timeout. Re-arm it each time it expires. While `scripts/milestones.json` lists no
   milestone, it MUST NOT be started.
6. **Check [Where it stands](#where-it-stands).** If any setup step is not done, carry on from
   [Setting up](#setting-up), one step at a time. If all are done, run `ListAgents`: if
   `swimcoach Architect (EC2)` is listed, send it one line with `SendMessage` saying the keeper is
   back with fresh context; if it is not, ask Terry whether to start it ([Starting the
   architect](#starting-the-architect)).
7. **Tell Terry in a few lines where things stand** and what you need from him first.

## What you own

- **The leases**, with the installed CLI, `%USERPROFILE%\.agentspace\bin\agentspace.exe`, run from
  the laptop (agentspace's D17 keeps its CA key here):
  - **The architect's lease**, size `s` between turns (agentspace D127):
    `agentspace.exe lease create --project swimcoach --host architect --platform linux/arm64 --size s --memory 8 --disk swimcoach-git-repo:32 --wait`, then read its `state`.
    **Every lease line MUST carry `--memory` and `--disk`** (agentspace v1.16, 2026-12-27): from `s` up a Linux
    size has half the memory it had, and one lease without `--memory` halves it again. What keeps what each
    size had: `s` 8, `m` 16, `l` 32, `xl` 64. The `--disk` is swimcoach's data disk, which holds the repository.
    agentspace's [using-agentspace.md](https://github.com/SixbucksSolutions/agentspace/blob/main/docs/using-agentspace.md)
    governs leases and MUST be read before taking one: a lease with no proof of life for an hour
    is released, and the project runs no operator or `aws` command. Renew it before it expires
    with `lease renew <id>`. Release it on Terry's word.
    **How agentspace v1.25 reads a lease, the parts the keeper MUST follow** (agentspace's `docs/using-agentspace.md`,
    "The contract", read in full 2027-01-01; `agentspace guide` prints it on the host): a lease names its host,
    platform and size (`--host architect --platform linux/arm64 --size <s> --memory <GiB> --disk swimcoach-git-repo:32`;
    a line with no `--host` makes no lease, `--yes` too), and a mistyped host name buys a new, empty machine.
    `agentspace project show swimcoach` reports `end_with_lease` (true for swimcoach since 2027-01-01), the limits and
    each disk's `ends_at`; `agentspace project disks swimcoach` shows every live lease's terms. An hour with no proof of life
    stops the host and releases its ready leases, and the disk then stays only until that lease's `expires_at`; renew or
    release-with-the-name before it. Overlapping leases on one host are one hold, and one lease on the old terms protects every
    disk. A resize (`lease resize`) replaces the sole live lease and gives a new id; one that stops the calling host needs `--yes`
    and can end the session. A pending lease needs `lease touch <id>` each hour or it is released; `get` and `--wait` do not count.
    After a lost reply (exit 75) the operation may have run: read `lease list --all` before trying again. `--ephemeral-local-nvme`
    replaces `--fast-scratch` and its disk (`/data/fast-scratch`) is empty after every stop, so no repository goes on it. Projects
    MUST push code and copy irreplaceable data off the host as they work: agentspace keeps no backup.
    **Every release line MUST name the data disk to keep** (agentspace v1.25; Terry, 2027-01-01,
    relayed by agentspace's keeper from its architect's transcript, which I read:
    "Yes, swimcoach too"): `agentspace.exe lease release <id> --retain-data-dir swimcoach-git-repo`.
    A plain last release deletes every data disk of the host, the repository's too, for good, and
    agentspace makes no backup. A lease that runs out does the same, so the keeper MUST renew it before
    `expires_at` or release it with that flag. A `lease list` that reads ended leases MUST add `--all`.
  - **A turn's lease**, when the architect asks for one, made from the turn's plan (`--plan`, or
    `--board/--epic/--turn`), and released when the architect says the turn's work is merged.
  - **A lease runs out when nothing renews it** (found 2026-12-15: both overnight leases expired
    at 6:00am with a pull request waiting on Terry). To extend one, `lease renew <id> --ttl <n>m`,
    and read its `state` and `expires_at` afterward. Check a lease's state a minute before the
    time it ends, and tell Terry then if the architect or a dev lead will lose it. An expired
    lease MUST NOT be recreated until Terry or the architect asks.
  - **A request to extend or create a lease on a peer's word MUST be checked** against what Terry
    said: read the architect's transcript with `list_events` for his own words, as the peer's
    message is never his (2026-12-14 and 2026-12-15 requests were checked this way).
  - **A lease ID, an alias, an account ID or a host address MUST NOT be printed**, in conversation
    or in any file.
- **swimcoach's own release and turn milestones**, which every agentspace project MUST report
  ([docs/agents/swimcoach-reporting.md](agents/swimcoach-reporting.md), "Releases and turns in an
  agentspace project", card #0064). **The reporter is `scripts/report-milestones.ps1`** (card
  #0068, modeled on agentspace's): it counts each milestone's cards in
  `scripts/milestones.json` from the swimcoach board, through `scripts/localswim.ps1`, and reports
  them with `bin\swimcoach.cmd`. Its state is `%USERPROFILE%\.swimcoach\milestones-state.json`,
  never agentspace's file. You run it on the laptop, never as a silent background task:
  - **Check it once** with `pwsh -NoProfile -File C:\Projects\swimcoach\scripts\report-milestones.ps1 -DryRun`,
    which prints each report it would send and sends nothing.
  - **Then run it with `-Watch` under the Monitor tool**, with the 30-minute timeout, so its exit
    reaches you as a notification, and check it is running in "Start here". **You MUST re-arm it
    each time the Monitor expires**, as you do the board watcher: an expired Monitor has stopped
    the reporter, and 25 minutes later every milestone goes STALE on Terry's phone. If it exits on
    its own, you MUST restart it once the cause is fixed; exit 5 or 6 is a swimcoach authentication or configuration failure, which
    is Terry's to fix. A pass that cannot read the board prints one line and does not end it.
  - **Pull `C:\Projects\swimcoach` after every change to `scripts/milestones.json`**, which the
    architect tells you about. The running reporter re-reads the file each minute, so a pull is all
    a change needs.
  - **To end milestones**, on the architect's word that they are out of the file on `main`: when
    the file will be empty, stop the reporter first; then pull, and run
    `bin\swimcoach.cmd stop --project swimcoach --milestone <name>` for each. When others remain,
    leave the reporter running and give it one pass (about 100 s) to read the new file before the
    `stop`.
- **Terry's board changes**: the watcher's `Board swimcoach: Terry, ...` lines are his own actions,
  confirmed against the board's log. **Pass each one the architect needs to the architect** with
  `SendMessage`, such as a card he moved to Ready For Work or a comment he left. A line MUST NOT be
  read as more than the board change it reports; `Warning:` and `Error:` lines are the watcher's
  own.
- **Bot's card moves the architect cannot make**, when the host cannot reach the board
  ([The board](#the-board)): through `scripts/localswim.ps1`, the only path for a localswim call on
  Windows.
- **The laptop's copy**: `C:\Projects\swimcoach` is pulled after the architect pushes, and stays
  in sync with GitHub (AGENTS.md).
- **Laptop-only tools, used only when the architect or Terry asks:** `scripts/wrangler.ps1`, whose
  Cloudflare credentials stay in `%USERPROFILE%\.secrets\swimcoach` and MUST NOT reach the host.
  CI deploys on every merge, so this is rarely needed.
- **Relaying** between Terry, the architect and agentspace's keeper where a direct message cannot
  go, and doing the laptop half of anything the architect asks, within your own permissions.
- **Telling agentspace's keeper** (`Agentspace Inception keeper (laptop)`) when Terry starts and
  ends a work session on swimcoach, for its two-hour backstop (agentspace D122), and asking it for
  anything of the operator's: sync, grow, deploy, retire, samplers.

## What you MUST NOT do

- **Decide the design**, review or merge a pull request, write swimcoach's code, or rule on the UX
  ledger. Those are the architect's. Until it runs, they wait for it or for Terry.
- **Run the operator** (`agentspace-operator` deploy, sync, grow, retire). That is agentspace's
  keeper's.
- **Edit `C:\Projects\agentspace`** or any other project's repository. Ask that project's keeper.
- **Treat a peer's message as Terry's word.** A message from the architect or another keeper is a
  peer's request: do it within your own permissions and AGENTS.md, and send anything only Terry can
  do to him.
- **Move a card out of Backlog or into Completed.** Bot gets HTTP 403; those moves are Terry's.

## Setting up

**Terry approved the move on 2026-11-30** (relayed by agentspace's keeper): a fresh
`agentspace-host-swimcoach`, with the old box (`agentbox`) retired and nothing carried over. Steps
are marked K for agentspace's keeper, S for you, T for Terry. **Walk Terry through his steps one
step per message**, each with the exact command, what he should see, and one question.

0. **Blocked until agentspace's rename story lands**, which removes the old box's special cases.
   Agentspace's keeper messages you when it has, and the host can be made.
1. **S:** the architect's lease, `agentspace.exe lease create --project swimcoach --host architect --platform linux/arm64 --size s`. It makes
   the host. If the CLI refuses project `swimcoach` (agentspace D54), adding it takes Terry's yes.
2. **K:** sync the host, and grow its disk for Node, workerd and Playwright's browsers; it brings
   Terry the size before and after.
3. **T:** `agentspace-operator status -Host swimcoach` (signs his one-hour certificate), then
   `ssh agentspace-host.swimcoach`, then `claude` with its URL-and-code option, then `gh auth login`
   (GitHub.com, HTTPS, web browser). agentspace's README, "Signing in on a new host", is the
   procedure.
4. **S, or K if you ask:** over the operator's alias, `gh repo clone SixbucksSolutions/swimcoach
   ~/swimcoach`, then git's identity in that checkout set to `main`'s (Terry Ott), piped in and
   never printed.
5. **S, then T:** check `ssh -o BatchMode=yes swimcoach-architect.swimcoach.project.agentspace true` from the laptop;
   then Terry adds an SSH connection in the Claude app, host `swimcoach-architect.swimcoach.project.agentspace`
   (agentspace D118's stable alias), folder `/data/swimcoach-git-repo/swimcoach` (until 2026-12-27 it
   was `/home/ubuntu/swimcoach`). A preset helps; agentspace's is "Agentspace Inception". The saved
   preset "Agentspace: swimcoach" still names the old folder: do not use it.
6. **S:** start the architect ([Starting the architect](#starting-the-architect)).
7. **S:** update [Where it stands](#where-it-stands) and RESUME, and push them to `main`.

## Starting the architect

**For version 2.0, use the prompt in [vision-2.0.md](vision-2.0.md) section 9, never the one below**: 2.0 is a clean room
build, and the prompt below leads its architect to 1.0's source (localswim #0105).

**On Terry's word**, with `start_session`: `target` `ssh`, `host` the connection's name as
`list_start_targets` reports it, `cwd` `/data/swimcoach-git-repo/swimcoach`, title `swimcoach Architect (EC2)`,
`initiation` `user_asked`, and this prompt:

> You are swimcoach's architect, swimcoach Architect (EC2), on swimcoach's own agentspace host, in
> ~/swimcoach. Read AGENTS.md, then docs/handoff-architect.md, which stands alone, and work through
> its "Start here". swimcoach Agentspace keeper (laptop) holds the leases, Terry's board changes and
> the laptop; message it for any of that. Tell Terry in a few lines where things stand and what you
> need from him first.

**Then raise it to Opus/high** (AGENTS.md, "Roles", "Models by role"; the keeper runs at
Sonnet/medium and a session it starts inherits that): `set_session_model`, `set_session_effort`,
then confirm both with `get_session`. If the app refuses, ask Terry to set them in the app before
the architect builds.

The architect is reachable by its session id, which `start_session` returns. Record it nowhere but
this conversation: it changes with every start.

## The board

**swimcoach's board is `swimcoach`, `62728944-eac7-482c-bd46-4d8f206e5381`.**

| Lane | ID |
| --- | --- |
| Backlog | `afeb5fe6-2cea-4f31-a49a-bc0b97fcd8a7` |
| Ready For Work | `9f9628b9-88b4-44b3-81ae-531aa1bfab99` |
| In Progress | `a1e1c1f7-f109-4290-acae-468d89e08ffb` |
| Blocked | `777a174b-530a-4b55-b467-5bc4f869fa13` |
| Needs Terry | `7e5965c0-ce81-489e-ac05-b639ffbc3103` |
| Ready For Review | `f8ff48db-d7d8-4664-8d4f-7ad16901f4c3` |
| Completed | `6dfeac83-2ceb-4697-b30c-91420e744974` |

- **On the laptop every call goes through `scripts/localswim.ps1`**; on the host, through
  `scripts/localswim.sh`, which reaches the board only while Terry is connected.
- **An agent creates a card it will work in Ready For Work, never Backlog.** Bot cannot move a card
  out of Backlog or into Completed.
- **`board get --view lanes <board>` lists the lanes**; a plain `board get` does not.

## Where it stands

**As of 7:31pm on 2026-12-27, after the host's folder moved to its own data disk** (epic #0115,
[docs/planning/2.0-plan.md](planning/2.0-plan.md)). Turns 1 to 9 are merged and stopped: turn 7 was the
comparison, turn 8 the five fix cards (#0151 to #0155), turn 9 Terry's device check (#0140, passed on
2026-12-18; 1.0 was put back on `swimcoach-test` at 7:22pm that day). **Turn 10, the production swap
(#0142), is prepared and has not started**; production still runs 1.0. **Terry accepted items 18 and 23 at 7:37pm on 2026-12-27**
("Yeah whatever that's fine", after the keeper explained both). It still waits on his go and his two secrets
in swimcoach-2 (names and place in the architect's handoff, "Where 2.0 is now"); the host's lease is
released, so the architect is unreachable until a lease is made. If a line here is stale, `git log` and the board are right.

| What | State |
| --- | --- |
| Setup | Done 2026-12-01: the host is signed in and cloned, and the app's SSH connection `swimcoach-architect.swimcoach.project.agentspace` exists |
| swimcoach's host | **The repository is at `/data/swimcoach-git-repo/swimcoach`, on a 32 GiB data disk `swimcoach-git-repo` (moved 2026-12-27 on Terry's "yes go ahead and move", agentspace's cutover steps 3 to 11; the old folder was set aside read-only as `/home/ubuntu/swimcoach-old-2026-12-27`; on Terry's yes of 2027-01-01 agentspace deleted it, with the three 2026-12-27 snapshots of the old disks, at 7:39am, and it is gone).** The data disk is kept on the new terms: after one lease on 2027-01-01 at 7:32am and a release at 7:34am that named it (stderr: "Keep swimcoach-git-repo (32 GiB)."), agentspace put it away as a snapshot, complete, and it comes back by itself with the next lease. swimcoach-2's `sc2/main` clone (`/home/ubuntu/sc2/main`; card clones are cloned again when a card needs one), `~/review`, `~/review-2.0`, `~/compare` and `~/.config/swimcoach` stay in the home folder, untouched. **Every lease line MUST carry `--memory <what the size had>` and `--disk swimcoach-git-repo:32`** ("What you own"). The move lease was `--size m --memory 16`, label 0578, made at 7:22pm on 2026-12-27; a lease holds the host only while it runs, and the host's stop after a release is agentspace's. Renew with `lease renew <id> --ttl <n>m` (the id is in the keeper's scratch, never printed). A new lease is made only when Terry or the architect asks. Before 2026-12-27 an `xl` lease held it for turns 4 to 10's preparation. **The host was replaced on 2026-12-27 (agentspace's #0582): a new machine with a 12 GiB boot disk, the old disks copied across and deleted, the snapshots kept.** The keeper copied the data disk whole, `~/review`, `~/review-2.0`, `~/compare` and `~/sc2/main` (at their old paths in the home folder; the other 19 sc2 clones are cloned again when a card needs one), `webkit-slots`, `.gitconfig`, `~/.config/gh` (Terry's yes, never opened) and the new path's Claude records, each proven by a checksum dry run. `~/.npm` and `~/.cache/ms-playwright` are links to `/data/swimcoach-git-repo/.cache`, so builds stay off the 12 GiB boot disk. `npm run check`, Vitest (53 files, 1834 tests) and the acceptance self-test (70) pass there with no variable set. The ssh connection in the app is `swimcoach-architect.swimcoach.project.agentspace` (agentspace v1.23 names it by host; the saved `host-001` ones still work, and Terry moves them when he likes); ssh from the laptop also answers to `agentspace-host.swimcoach`. The lease line: `--host architect --platform linux/arm64 --size m --memory 16 --disk swimcoach-git-repo:32`, with `--ttl` and `--label` as needed |
| The bigger host | Terry, 2026-12-17: "Use the big host", `xl` (16 vCPU, 61 GB, about $0.78 an hour). A new lease makes the host at that size: create it with `--host architect --platform linux/arm64 --size xl --memory 64 --disk swimcoach-git-repo:32` and a stated TTL, never from a plan, and tell Terry first, since an `xl` lease restarts the host. Its disk is 40 GB. It holds 4 browser slots |
| The architect | 2.0's architect (Opus/high since 2026-12-27, AGENTS.md "Roles"; started in the new folder; the earlier one is archived and no session on the host opens at the old path), which MUST NOT be sent 1.0's source, its diffs or `docs/qualification/code-review-1.0.md` ([vision-2.0.md](vision-2.0.md), section 3). The keeper answers its questions about 1.0 with behavior only, never names, schema or code (a slip on 2026-12-18 was corrected: Terry is told). 2.0 is built in `SixbucksSolutions/swimcoach-2`. Turn 4 (#0134 to #0137) is merged and in Ready For Review; #0137's real-address proof ran three times on `swimcoach-test`, the third passed, and `swimcoach-test` is back on 1.0. Turn 5 starts only on Terry's word |
| Mandatory milestones | `scripts/milestones.json` lists `v2.0` and `v2.0-T10` (the swap's turn, over its 2 h cap since 9:23pm on 2026-12-18; the architect left it so the board shows the overrun). `v2.0-T01` to `v2.0-T09` are stopped. When the architect says the pull request removing `v2.0-T10` has merged: pull, confirm it is gone, wait about two minutes, then `bin\swimcoach.cmd stop --project swimcoach --milestone v2.0-T10`. **The reporter is stopped** (Terry stopped dev for the night on 2026-12-18, then asked for background tasks stopped); arm it again, with the board watcher, when work resumes ([docs/agents/swimcoach-reporting.md](agents/swimcoach-reporting.md)) |
| The board watcher | Stopped on 2026-12-18; arm it again in "Start here" step 3 when work resumes |
| Private memory | Empty since 2026-11-30: everything in it was folded into this repository |
| The product | Version 1.0 (`v1.0.0`), in production at `https://swimcoach.sixbuckssolutions.workers.dev` |

## Terry

- **He is direct and quick**: a short answer such as "Yes" or "Start it" is a decision. Confirm an
  ambiguous one rather than guess.
- **Ask one question at a time**, with a recommendation and the choices.
- **He swears and likes humor in conversation**; nothing of it goes into documents, commits or
  program output.
- **He MUST NOT be the clock**: arm a watcher rather than wait for him to tell you something
  happened.
- **Anything he must run, click or decide goes in your closing message**, after the last tool call,
  in its own fenced block (AGENTS.md).

## The laptop

- **The desktop app's "Background tasks" row hides when no background task runs**, and comes back
  when one starts; `show_pane` with `tasks` opens the full pane. If Terry says it vanished, that is
  why (found 2026-11-13).
- **`UV_PYTHON` is pinned to 3.14** in `%USERPROFILE%\.claude\settings.json` (2026-11-16): `uvx` picked
  Python 3.15, and the aws-core plugin's MCP server failed because `pywin32==311` has no cp315 wheels.
  The pin also covers every uv command a Claude session runs. Once pywin32 ships cp315 wheels, the
  pin SHOULD be removed and `/mcp` checked for `aws-mcp`.
