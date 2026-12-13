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
   30-minute timeout. Re-arm it each time it expires.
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
    `agentspace.exe lease create --project swimcoach --size s --wait`, then read its `state`.
    agentspace's [using-agentspace.md](https://github.com/SixbucksSolutions/agentspace/blob/main/docs/using-agentspace.md)
    governs leases and MUST be read before taking one: a lease with no proof of life for an hour
    is released, and the project runs no operator or `aws` command. Renew it before it expires
    with `lease renew <id>`. Release it on Terry's word.
  - **A turn's lease**, when the architect asks for one, made from the turn's plan (`--plan`, or
    `--board/--epic/--turn`), and released when the architect says the turn's work is merged.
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
1. **S:** the architect's lease, `agentspace.exe lease create --project swimcoach --size s`. It makes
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
5. **S, then T:** check `ssh -o BatchMode=yes agentspace-project.swimcoach true` from the laptop;
   then Terry adds an SSH connection in the Claude app, host `agentspace-project.swimcoach`
   (agentspace D118's stable alias), folder `/home/ubuntu/swimcoach`. A preset helps; agentspace's
   is "Agentspace Inception".
6. **S:** start the architect ([Starting the architect](#starting-the-architect)).
7. **S:** update [Where it stands](#where-it-stands) and RESUME, and push them to `main`.

## Starting the architect

**On Terry's word**, with `start_session`: `target` `ssh`, `host` the connection's name as
`list_start_targets` reports it, `cwd` `/home/ubuntu/swimcoach`, title `swimcoach Architect (EC2)`,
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

**As of 2026-12-13, 6:19pm Eastern, after the lease was released.** If a line
here is stale, `git log` and the board are right.

| What | State |
| --- | --- |
| Setup | Done 2026-12-01: the host is signed in and cloned, and the app's SSH connection `agentspace-project.swimcoach` exists |
| swimcoach's host | Terry said "release your lease and let the host stop" to the architect on 2026-12-13; the keeper confirmed those words in that session's transcript and released the lease at 6:19pm Eastern. The last release stops the host. The next lease starts it again |
| The architect | Its 2026-12-13 session ends with the host; start a fresh one as in "Starting the architect", archive the old session first (with Terry's OK), and raise the new one to Opus/high. Its handoff, `docs/handoff-architect.md`, was pushed that day |
| The board | #0073 (nine half rows on the iPad, PR #79) is in Completed. #0072 (WebKit host-timing failures) is in Backlog. On 2026-12-13 at 6:53pm Terry sent an iPad screenshot, after reopening the home-screen app, showing six Cards at the new, smaller size (UX-220); the 6:51pm one, before reopening, still showed the old size. Nine Cards on screen at once (UX-219) is not yet seen. The architect records this in the UX ledger |
| Mandatory milestones | Written into [docs/agents/swimcoach-reporting.md](agents/swimcoach-reporting.md) (#0064). `scripts/milestones.json` is empty, so the reporter is not running. Start it under Monitor when a milestone returns |
| The board watcher | Re-arm it in "Start here" after every `/clear` |
| Private memory | Empty since 2026-11-30: everything in it was folded into this repository |
| The product | V1, in production at `https://swimcoach.sixbuckssolutions.workers.dev`; nothing in flight |

## Terry

- **For the architect, to fold into [concept.md](concept.md): color is the product** (Terry,
  2026-12-13, on the iPad at UX-220's scale): the text is "perfectly readable, but honestly the
  color matters more than the text. The amount of signal from color alone is 85% of what I wanted
  from this project".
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
