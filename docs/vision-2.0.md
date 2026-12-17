# Vision: swimcoach 2.0

RFC 2119 keywords; the capitals are load-bearing.

> **Written 2026-12-17 by the architect of 1.0 (localswim #0105), for Terry and for the architect who builds 2.0.**
> Terry: "a doc for 2.0 vision (complete clean room rewrite with 1.0 UI, API, and docs as requirements)". Rules that
> are Terry's own words say so. The rest is the architect's reading of them, and Terry MAY change any of it. **2.0 started
> on 2026-12-17**, when Terry approved its plan, [`planning/2.0-plan.md`](planning/2.0-plan.md). The prompt
> that starts it is in [section 9](#9-the-start-prompt).

## 1. What 2.0 is

**swimcoach 2.0 does what 1.0 does, built again from nothing, and built right.** A person who uses 1.0 today MUST
NOT be able to tell which one they are looking at.

**2.0 is a strict drop-in for 1.0** (Terry, 2026-12-17, localswim #0107): "We need to strictly limit 2.0 to a 1.0 dropin with zero
externally visable changes", and "2.0 needs to be apples to apples 1.0 with zero scope creep". So 2.0 MUST NOT change
anything that Terry, an agent or a suite can see from outside: the page, the API, the command and its words, the address
and the sign-in. The number `swimcoach --version` prints is the one exception. **Everything else that comes up goes on a
card in the board's Backlog lane** (Terry: "Record all extra stuff in backlog so we don't lose it"). On 2026-12-17 those
are #0108 to #0113.

Terry's words, 2026-12-16 (localswim #0080):

- "do a cleanroom greenfield build of everything V1 did. We get a chance to reduce tech debt because the V1 deployment
  is our requirements."
- "We were run and gun for V1 as we should be, but now that I know I love it, let's 'build it right'."

**Two decisions of 2026-12-17 fix its shape:**

- "let's make 2.0 a cleanroom rewrite with explicit plan to look at 1.0 code and 2.0 code and confirm tech debt came
  down sharply". That plan is [section 4](#4-proving-that-tech-debt-came-down).
- "2.1 will be a feature release with HTTPS push rather than poll". So 2.0 polls every 5 seconds, as 1.0 does, and
  adds nothing. 2.1 is in [section 8](#8-what-20-is-not-and-what-21-is).

**What 2.0 buys**, since nothing on the screen changes: code designed for a known target rather than grown toward an
unknown one, and a sound base for 2.1.

## 2. The requirements

**1.0's page, API, command and documents are the requirements.** They are written down and checked, so 2.0 needs no
requirements phase.

| What | Where it is fixed | How 2.0 proves it |
| --- | --- | --- |
| The API: routes, fields, rules, errors, versioning | [`contract/api.md`](../contract/api.md), the [schemas](../contract/schemas/) and the [fixtures](../contract/fixtures/README.md) | The API suite |
| The metrics and the call on each card | [`concept.md`](concept.md) section 4 and `api.md` section 6 | The API suite's golden fixtures |
| The command agents run | [`contract/cli.md`](../contract/cli.md) | The command suite, on Linux and on Windows |
| Every state and change of the page | [`contract/ux-ledger.md`](../contract/ux-ledger.md): the rows marked `Yes`, 190 on 2026-12-17 | The browser suite, and Terry's devices for the rows no suite can prove |
| How it looks, moves and speaks | [`brand.md`](brand.md) | [The reference renders](../design/v1-reference/README.md), side by side, and Terry's eye |
| The names the suites use to find things on the page | [`contract/page-hooks.md`](../contract/page-hooks.md) | The browser and live suites |
| Command, server and page working together | All of the above | The live suite |
| Why each thing is as it is | [`concept.md`](concept.md) | Reading it before changing anything |

- **When two of them disagree, the 2.0 architect MUST NOT guess.** Watch what the running 1.0 does, fix the document
  that is wrong, and ask Terry when the answer changes what he sees.
- **When none of them says, the running 1.0 is the answer.** The rule MUST then be written down, with a check, before
  2.0 builds it.
- **A ledger row marked `Yes` is a requirement as it reads.** Some still carry an old "needs Terry" or "inferred": he
  accepted every live row on 2026-11-14.
- **A 1.0 defect that the documents call a defect MUST NOT be copied.**
  [`v1-coverage.md`](qualification/v1-coverage.md) section 5 lists those found, and all but one are fixed. The other,
  a phone turned sideways, does not bind 2.0. [`handoff-1.0.md`](handoff-1.0.md) section 7 lists 1.0's known limits:
  2.0 is not asked to reproduce one, and MUST NOT set out to cure one (localswim #0112).

## 3. The clean room

**No code is inherited** (Terry, 2026-12-16: "do a cleanroom greenfield build of everything V1 did"). The architect's
rules for that:

**A 2.0 session MAY read** `contract/`, `acceptance/`, `design/`, `docs/`, `third_party/`, `README.md`, `AGENTS.md`,
`THIRD-PARTY-NOTICES.md`, and the READMEs under `tools/`. It MAY use 1.0 as Terry does: the live page, the command,
and 1.0 started on this machine with [`tools/local-service`](../tools/local-service/README.md). That service has its
own stand-in for Access: a browser gets in by sending the two headers from the service's config file, as the live
suite does.

**A 2.0 session MUST NOT read:**

- **1.0's source**: `src/`, `public/`, `cli/`, `test/`, and the code in `bin/`, `scripts/` and `tools/`. It MAY run
  `scripts/` and `tools/`.
- **The same source by another way**: git history, the diff of a 1.0 pull request, a 1.0 deploy's bundle, or the live
  page's scripts and styles in a browser's developer tools. The page MAY be looked at, measured and used.
- **The review of 1.0's code**, `docs/qualification/code-review-1.0.md` ([section
  4](#4-proving-that-tech-debt-came-down)).
- **1.0's ancestors**: the code in `mocks/` (it MAY be opened in a browser) and in `reference/prototype/`. One
  exception: `api.md` sends the reader to three functions of `reference/prototype/server.py`, `trend_of()`,
  `progress()` and `chance_to_finish()`, for the math. Those three MAY be read, as a formula and not as code to copy.

**A document that names a 1.0 file does not give leave to open it.** Many do, because they were written while 1.0 was
built: `brand.md` names a style sheet, ledger rows name unit tests, and the audit names functions. What the document
itself says MAY be used.

**These MAY be read but carry 1.0's design, so a 2.0 session SHOULD NOT**, unless a contract document sends it there
for a format: the interface notes `docs/planning/t1-interfaces.md` to `t6-interfaces.md`, every section of
[`v1-coverage.md`](qualification/v1-coverage.md) but 5, `contract/tools/`, and 1.0's build files (`package.json`,
`wrangler.jsonc`, `biome.jsonc`, `.github/`). The commands that run the suites are in
[`handoff-1.0.md`](handoff-1.0.md) section 6.

**Who does what:**

- **A session that has read 1.0's source MUST NOT write or review 2.0's code.** That rules out every session that
  built 1.0, the architect who wrote this included. 2.0 needs a fresh architect, and each of its subagents is bound by
  the same list.
- **A 2.0 session MUST NOT write or review a change to 1.0's code**, because that means reading it. When 1.0 needs a
  fix, Terry has another session started for it: "a 1.0 session" here, which works by `AGENTS.md` and casts the lead's
  vote on that change.
- **A session that reads some of the source by accident MUST say so**, and MUST hand the part it saw to another
  session.
- **A question the documents do not answer goes to the running 1.0 first.** If that cannot answer it, a 1.0 session
  MAY look in the source, and MUST answer with behavior, written into the contract or the ledger with a check, never
  with code.
- **Third-party parts are not 1.0's code.** 2.0 MAY use the same libraries, the Inter typeface and the swimcoach mark,
  each with its license.

## 4. Proving that tech debt came down

**Each version gets the same independent code review, and then agents who wrote neither compare the two.** Terry,
2026-12-17: "independent code review 1.0, do the same for 2.0, and have agents say 'yeah 2.0 is a much cleaner
codebase as nothing got bolted on, the specs were clear and unchanging from the starting line.'" That sentence is what
the comparison has to confirm or refute. It MUST NOT be assumed.

1. **1.0 has had its first review** (2026-12-17), at the tag `v1.0.0`, by an `Opus/high` and a `Fable/medium` agent
   working apart, with [one brief](qualification/code-review-brief.md). Both call it mostly clean, with no serious
   debt. The result is `docs/qualification/code-review-1.0.md`.
2. **2.0's builders MUST NOT read that review**, because it describes 1.0's code. They MAY read the brief.
3. **2.0 gets the same review, with the same brief**, when it passes the suites and before the swap. 1.0 is reviewed
   again beside it, because its first reviewers had been shown that a cleaner 2.0 was hoped for.
4. **Two fresh agents then read both code bases and both reviews** and answer: is 2.0 much cleaner, was anything
   bolted on, and what did 2.0 do worse? They MUST show the evidence, and MUST say no if the answer is no.
5. **What they find wrong in 2.0 goes to its builders in terms of 2.0's code alone.** An agent that has read 1.0 MUST
   NOT write 2.0's code.
6. **Terry gets one page**: the verdict, the two reviews side by side, and the counts.

**Keeping the specs unchanged is part of the bet.** A change to the contract or the ledger while 2.0 is built SHOULD
wait for 2.1. One that cannot wait MUST be recorded on 2.0's epic, so that the comparison can weigh it.

**The numbers are more data, not the proof.** 1.0's code is already tidy by the usual measures, so they cannot show a
sharp drop, and a count of lines means little between two languages. Measured at `ef8ecf7`, whose code is 1.0's, with
`lizard` 1.26.1, which reads Go too, and without generated types:

| Measure | Server (`src/`) | Page scripts (`public/js/`) | Command (`cli/`) |
| --- | --- | --- | --- |
| Lines of code, without blanks and comments | 1,830 | 2,137 | 724 |
| Functions | 134 | 221 | 58 |
| Average complexity of a function (cyclomatic) | 2.8 | 2.7 | 2.9 |

Over all three: the most complex function scores 14, four are over 10, the longest is 48 lines, none takes more than 4
parameters, 9 places switch off a lint or type rule, and there are 2 runtime dependencies (`jose` and `commander`).
The page also has 882 lines of CSS. Repeated code was not measured; the reviews look for it.

## 5. Choices the contract already makes

Two requirements read like design choices, and are not open.

- **Cloudflare Access is in the contract**, not only in 1.0's hosting: `api.md` section 2 requires it on every
  request, and the suites send its headers.
- **So is Commander**: `cli.md` names it as the command's parser, and any other needs Terry's approval.

## 6. Terry's decisions

**All of them are made** (2026-12-17, localswim #0107), and are below. What else in the requirements was unclear is in
[`planning/2.0-questions.md`](planning/2.0-questions.md).

**His test for anything 2.0 might add: is it in 1.0? "If no then they stay out"** (Terry, 2026-12-17, asked about backups and
an alarm). It settles every such question, so an architect SHOULD NOT bring him one again, and MUST put the idea in
Backlog instead ([section 1](#1-what-20-is)).

**Decided: 2.0 lives in a new public repository, `swimcoach-2`** (Terry, 2026-12-17, localswim #0107: "Yes, new repo"). It
is made only once he has approved the plan. What follows from it:

- **It holds** the contract, the suites, the design, the third-party parts with their licenses, and the documents 2.0
  needs. It MUST NOT hold 1.0's source, its git history, the review of 1.0's code, the mock, the prototype or
  `contract/tools/`.
- **The contract and the suites are then in two places.** The commit they are copied from MUST be written down, and a
  change to what 1.0 does MUST be carried into both.
- **The contract's math is written as formulas in the copy**, because the prototype stays behind. The golden fixtures
  stay as they are ([`planning/2.0-questions.md`](planning/2.0-questions.md), item 4).
- **1.0 stays in this repository and stays deployable.** The swap makes `C:\Projects\swimcoach` a checkout of 2.0,
  because agents run the command by that path.
- **Its CI runs on GitHub's standard runners, which are free for a public repository** (read 2026-12-17). Terry adds its
  deploy secrets.

**Decided: 2.0 does not forgive a difference in two agents' hours** (Terry, 2026-12-17, localswim #0107: "I will only ever
work one agent per project at any time", and "I may switch agent, but agents have a mutex on a project"). Hours that go
down start the trend again, as `api.md` 4.4 step 4 says. His answer also takes the fix off 2.1's list. A switch of agent
can lower the hours once, which costs up to 45 minutes of work at Too early to call; telling agents to carry on from the
last hours would avoid it, and waits in Backlog (localswim #0111).

**Decided: a done milestone stays the quiet GO CODE REVIEW line** (Terry, 2026-12-17, localswim #0107: "Keep it quiet"),
as 1.0 does it. A louder version would be a change of its own, after 2.0.

**Already decided: 2.0 runs on Cloudflare Workers, as 1.0 does** (Terry, 2026-12-17: "CF workers is preferable"). What
follows from it:

- **The server, the page and the command are in TypeScript**, and the command keeps Commander. Go with SQLite in a
  container, the earlier candidate (`concept.md` section 14), is dropped.
- **One Worker is enough.** The timed cases need the test clock (`api.md` section 9), and CI gives it to them by
  running the Worker on the runner itself (localswim #0090). 1.0's second Worker, `swimcoach-test`, is from before
  that.
- **2.1's push has a cost to plan for.** One page that streams all day would use about 332,000 GB-s a month of the
  400,000 included for the whole account (read 2026-12-16; `concept.md` section 8, item 14). 2.0's design SHOULD leave
  room for a cheaper way. Sending each report on is also not enough: a card goes stale or silent as time passes, with
  no report arriving.
- **No backups and no alarm**, because 1.0 has neither (Terry, 2026-12-17).

**Also decided: TypeScript's latest version 7, and Preact for the page** (Terry, 2026-12-17: "TS 7.latest yes, Svelte
or equivalent is up to you"). The 1.0 architect chose Preact, with its markup written as TSX, over Svelte. He asked
whether swimcoach has enough UI to justify Svelte, and the answer is no:

- **The page is small.** 1.0's is two displays and about 2,000 lines of script. Most of that is polling, timing,
  sound, motion, the wake lock and navigation, which a framework does not replace, and `page-hooks.md` fixes how the
  motion is made.
- **The part worth replacing is how the page updates itself.** 1.0 has its own code to write only what changed. Preact
  does that job: it compares and writes only the differences, which is the gain Svelte was liked for in localswim.
- **TypeScript checks TSX by itself.** Svelte files need a second checker, `svelte-check`, whose 4.8.1 accepts
  TypeScript 7.1 and later, while the latest release that day was 7.0.2. Every new TypeScript would wait for that
  tool.

**The first page story MUST prove it on a small page**: a poll that changes nothing touches no element, an element
keeps its identity and its running breath from poll to poll, and moves are made with `animate()`, all as
`page-hooks.md` asks. If Preact cannot, the 2.0 architect brings Terry the evidence and another choice.

## 7. When 2.0 is done

2.0 replaces 1.0 only when **all** of these hold. The full bar, with its reasons, is in
[`qualification/README.md`](qualification/README.md) section 4.

1. **Every suite passes against 2.0, unchanged**, with no case removed, skipped or weakened: API, command (on Linux
   and on Windows), browser and live.
2. **2.0 has tests of its own for what the suites cannot reach**: above all each Access check in `api.md` section 2.
3. **The checks only a device can make are made again** by Terry: UX-163, UX-164, UX-166, UX-171 and UX-172 on the
   iPhone, and the swipes of UX-255 and UX-256 on both devices. The builder makes UX-268's check of a release against
   a deployment.
4. **The look is compared** with the reference renders, screen by screen, on both devices.
5. **Terry accepts it on his own devices.** This is a gate of its own, beside the suites: localswim's rebuild passed
   its technical checks and still failed his review.
6. **The code comparison is done, and Terry has seen its page** ([section 4](#4-proving-that-tech-debt-came-down)). It
   informs his decision and does not block the swap by itself (Terry approved this with the plan, 2026-12-17). Serious and
   moderate debts it finds in 2.0 MUST be fixed first, or accepted by Terry by name.

**The swap, as far as 1.0 can tell:**

- **Agents MUST NOT need new instructions.** They run `C:\Projects\swimcoach\bin\swimcoach.cmd` by that path, so 2.0's
  command has to answer there.
- **The address stays the same**, because 2.0 is a strict drop-in. So `cli.json`, the home-screen icons and the sign-in
  stay too. How that is done is in [`planning/2.0-plan.md`](planning/2.0-plan.md), "The swap".
- **1.0's stored history is not moved.** 2.0 starts with an empty board, and each card's last report is sent to it again
  at the swap, so no card goes missing. Every trend starts again, so the swap SHOULD happen between milestones.
- **The account work is Terry's**: the new repository's deploy token and account ID, as GitHub secrets.
- **1.0 SHOULD stay deployable** until Terry has used 2.0 for a while.

## 8. What 2.0 is not, and what 2.1 is

- **Not a redesign.** A change to what Terry sees is his call, and gets its own ledger row.
- **Not more features.** 2.0 adds nothing. An idea that comes up during the build goes on a card in
  Backlog. 1.0's "Out of scope" list still holds (`concept.md`
  section 10).
- **Not a port.** Reading 1.0's code "just to check" ends the clean room. The comparison does that, with other eyes.

**2.1 is the first feature release: push instead of polling, over HTTPS** (Terry, 2026-12-17). The server tells the
open page of a change, so the page no longer asks every 5 seconds. It is not a notification to a sleeping phone, which
stays out of scope. 2.1 is planned after 2.0 is accepted. What is known so far:

- **It changes the requirements**, so it brings its own ledger rows, contract and cases. 1.0's browser suite answers
  the page's polls itself, stops the clock and counts them (UX-232, UX-248 and `page-hooks.md`, "The poll"), and a
  page that does not poll fails it.
- **It needs a new API date.** `api.md` section 3 gives every added endpoint one, says the server serves only the
  current date, and says V2 MUST serve 1.0's dated paths. All three cannot hold once push is added. The 1.0 architect
  recommends serving both dates.
- **Two things MUST be tried on Terry's devices**: an Access session that ends while a page is open, and an iPad that
  sleeps and wakes. `concept.md` section 8, item 14, holds these and what a stream costs on Cloudflare.

## 9. The start prompt

**For Terry.** Run `/clear` on swimcoach's architect session first, so that it remembers nothing of 1.0's source, or
start a new one. Then paste this. It plans 2.0 and stops for his decisions; it builds nothing.

```text
You are swimcoach's 2.0 architect, swimcoach Architect (EC2), on swimcoach's agentspace host. This is a fresh start. swimcoach 1.0 is live and is tagged v1.0.0. You will plan swimcoach 2.0: a complete clean room rewrite whose requirements are 1.0's UI, API, command and docs. It adds nothing and it polls, as 1.0 does: push over HTTPS is release 2.1. Independent agents will review its code and 1.0's with one brief and compare them, and 2.0 has to come out much cleaner: nothing bolted on, one design from the start.

CLEAN ROOM, from your first tool call. You MUST NOT read 1.0's source: src/, public/, cli/, test/, or the code in bin/, scripts/, tools/, mocks/ and reference/prototype/, or docs/qualification/code-review-1.0.md, which describes that code. You MUST NOT read it through git history, pull request diffs, or the live page's scripts and styles either. You MAY run what is in scripts/ and tools/. A document that names one of these files does not give you leave to open it. The only exception is the one section 3 of the vision names. Do not search the whole repository: name the folders you search. Give every subagent you start this same paragraph. If you read any of it by accident, tell me.

Read these first, in this order:
1. AGENTS.md
2. docs/vision-2.0.md, which is your brief. Its section 3 says exactly what you may and may not read, and outranks any other document on that
3. docs/handoff-architect.md down to "Dev leads", for how you work with the keeper, the board and this host. Do its "Start here" steps 3 to 5. You do not review 1.0's pull requests
4. docs/handoff-1.0.md
5. docs/concept.md and docs/brand.md
6. contract/README.md, api.md, cli.md, page-hooks.md, and the rows of ux-ledger.md marked Yes
7. acceptance/README.md, and docs/qualification/README.md section 4

Treat your private memory as a hint: where it and the repository disagree, the repository wins.

Make one card for this planning and work under it. You MAY push changes to documents straight to main. If the contract, the schemas, the ledger or a suite looks wrong, do not change it yet: put it on a list for me.

Then, in this order:
1. Tell me in a few lines what 2.0 is, in your own words, and anything in the requirements that you find unclear or contradictory.
2. Bring me the decisions in section 6 of the vision one at a time, each with your recommendation and the facts behind it. Check the facts yourself first, and ask me for the ones only I know. Wait for my answer before the next one.
3. Write each answer into the vision as I give it.
4. When all are answered, bring me a plan: the releases, the turns and stories of the first one, how each story is proven with the 1.0 suites, where the code review and comparison of section 4 fall, and what it costs in money each month and in hours of work.

Do NOT create an epic, a repository or a cloud resource, spend money, or write 2.0 code until I approve that plan. Do not change 1.0's code.
```

**To resume 2.0's architect after a later `/clear`**, paste the same prompt with this as its first line. The older
architect prompt in [`handoff-keeper.md`](handoff-keeper.md) MUST NOT be used for 2.0, because it has no clean room
rule.

```text
You are resuming, not starting: docs/vision-2.0.md and your planning card say which steps are done. Carry on from the first one that is not.
```
