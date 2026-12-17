# Vision: swimcoach 2.0

RFC 2119 keywords; the capitals are load-bearing.

> **Written 2026-12-17 by the architect of 1.0 (localswim #0105), for Terry and for the architect who builds 2.0.**
> Terry: "a doc for 2.0 vision (complete clean room rewrite with 1.0 UI, API, and docs as requirements)". Rules that
> are Terry's own words say so. The rest is the architect's reading of them, and Terry MAY change any of it. **2.0 has
> not started**: it has no epic, no repository and no code, and it MUST NOT start before Terry says so. The prompt
> that starts it is in [section 9](#9-the-start-prompt).

## 1. What 2.0 is

**swimcoach 2.0 does what 1.0 does, built again from nothing, and built right.** A person who uses 1.0 today SHOULD
NOT be able to tell which one they are looking at.

Terry's words, 2026-12-16 (localswim #0080):

- "do a cleanroom greenfield build of everything V1 did. We get a chance to reduce tech debt because the V1 deployment
  is our requirements."
- "We were run and gun for V1 as we should be, but now that I know I love it, let's 'build it right'."

**What "built right" buys**, since nothing on the screen changes: code designed for a known target rather than grown
toward an unknown one, a free choice of language and host, and one new ability that 1.0 was not built for, push
updates ([section 4](#4-what-20-adds)).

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
  2.0 is not asked to reproduce one, and SHOULD do better where that costs little.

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

## 4. What 2.0 adds

**One thing is decided: push updates.** Terry, 2026-12-16: "Push goes V2, let's do 5 second poll in V1". The page
learns of a change from the server instead of asking every 5 seconds. `concept.md` section 8, item 14, holds what is
known and the two tests 2.0 MUST make: an Access session that ends while a page is open, and an iPad that sleeps and
wakes.

**Push is required, so 2.0 is not complete without it**, whether it comes before the swap or after it (decision 2 in
[section 6](#6-terrys-decisions)).

**Nothing else is added.** An idea that comes up during the build goes on the list in
[`planning/post-mvp.md`](planning/post-mvp.md), or to Terry.

## 5. Where the requirements pull against each other

Found while writing this. Each needs an answer in 2.0's plan, before the part it touches is built.

1. **Push cannot pass 1.0's browser suite unchanged.** The suite answers the page's polls itself, stops the clock and
   counts them (UX-232, UX-248 and `page-hooks.md`, "The poll"). A page that does not poll fails. So push has to bring
   its own ledger rows, contract and cases, and "the suites pass unchanged" can only be proven on a page that still
   polls. Decision 2 below.
2. **Push needs a new API date, and the old one has to stay.** `api.md` section 3 gives every added endpoint a new
   date, says the server serves only the current date, and says V2 MUST serve 1.0's dated paths. All three cannot hold
   once push is added. The architect recommends serving both dates: the suites ask for `/api/2026-12-15/` by name, so
   they keep passing.
3. **The command's parser is named.** `cli.md` says the command parses with Commander, a TypeScript library, and that
   any other parser needs Terry's approval. In another language 2.0 needs that approval, and the contract's wording
   changed from a library's name to the behavior.
4. **Cloudflare Access is in the contract**, not only in 1.0's hosting: `api.md` section 2 requires it on every
   request, and the suites send its headers. Another host is allowed, but Access stays in front of it unless Terry
   changes the contract.

## 6. Terry's decisions

**2.0's architect MUST bring these one at a time, each with a recommendation, before any code.** The recommendations
here are the 1.0 architect's, as a start.

| # | Decision | Recommendation |
| --- | --- | --- |
| 1 | What to build it on, and where it runs | Go, as one static program with SQLite, which is Terry's own design (`concept.md` section 14). The host needs facts first, below |
| 2 | When push arrives | After the swap. First a 2.0 that polls like 1.0 and passes every suite unchanged, which is the cheapest proof that nothing was lost. Then push, as the next release. `concept.md` section 8, item 14, says push is required for V2, so swapping without it needs Terry's own yes |
| 3 | Which repository it lives in | A new one that holds the contract, the suites, the documents and the design, and none of 1.0's source. Then the clean room holds by construction, and 1.0 stays deployable while 2.0 is built. Two things have to be settled in the copy: `api.md` defines the math by three functions of the prototype, which belong in the contract as formulas, and `contract/tools/` runs the prototype |
| 4 | Whether a small difference in two agents' hours is forgiven (`concept.md` section 8, item 17) | Leave it out of the first 2.0, so that it matches 1.0, and decide it together with push |
| 5 | Whether a done milestone becomes a GO TO KEYBOARD call (`concept.md` section 8, item 15) | Do as 1.0 does: the quiet GO CODE REVIEW line. Change it later if he wants, as its own change |
| 6 | Which command-line parser, if decision 1 is not TypeScript | The architect proposes one that passes the command suite, with help text built by the library |

**On decision 1, what is known:**

| Choice | For it | Against it |
| --- | --- | --- |
| Go and SQLite, one program | Terry's design. The server and the command are each one file, so the laptop needs no Node.js for the command. It runs on any host | Something has to run it all day, and has to be watched and updated |
| ... on Terry's QNAP at home | Hardware he owns | A Cloudflare Tunnel is needed to reach it from outside, and a power or network failure at home shows OFFLINE |
| ... in a cloud container, such as AWS Fargate | Not at home | It costs money every month, and SQLite needs a disk that outlives the container. Not priced |
| Cloudflare Workers again | It has run swimcoach since 2026-11-14 with no server to look after | One page streaming all day would use about 332,000 GB-s a month of the 400,000 included for the whole account (read 2026-12-16), so push there needs care |

**What has to be found out first.** 2.0's architect MUST check and price the hosts before recommending one, and MUST
NOT spend money or create anything in an account without Terry's yes.

- **Any host but a Cloudflare Worker probably needs a domain of Terry's on Cloudflare.** Cloudflare's general Access
  pages ask for one in an active zone (`docs/runbooks/access-setup.md`); 1.0 runs on `workers.dev` and uses none.
- **Two deployments are needed, not one**: the timed cases need a test deployment with the test clock on (`api.md`
  section 9).
- **To ask Terry:** what he would pay a month, whether swimcoach MAY use an AWS account, which QNAP he has, and
  whether he wants backups and an alarm, which 1.0 does not have.

## 7. When 2.0 is done

2.0 replaces 1.0 only when **all** of these hold. The full bar, with its reasons, is in
[`qualification/README.md`](qualification/README.md) section 4.

1. **Every suite passes against 2.0, unchanged**, with no case removed, skipped or weakened: API, command (on Linux
   and on Windows), browser and live. If Terry wants push before the swap, only the cases that count or answer polls
   change with it, by pull request.
2. **2.0 has tests of its own for what the suites cannot reach**: above all each Access check in `api.md` section 2.
3. **The checks only a device can make are made again** by Terry: UX-163, UX-164, UX-166, UX-171 and UX-172 on the
   iPhone, and the swipes of UX-255 and UX-256 on both devices. The builder makes UX-268's check of a release against
   a deployment.
4. **The look is compared** with the reference renders, screen by screen, on both devices.
5. **Terry accepts it on his own devices.** This is a gate of its own, beside the suites: localswim's rebuild passed
   its technical checks and still failed his review.
6. **Push is in, or Terry has said yes to a swap without it**, with push as the next release.

**The swap, as far as 1.0 can tell:**

- **Agents MUST NOT need new instructions.** They run `C:\Projects\swimcoach\bin\swimcoach.cmd` by that path, so 2.0's
  command has to answer there.
- **The address is read from one file**, `cli.json` on the laptop, so a new host means Terry changes that file. A new
  address also means a new home-screen icon and a new sign-in on both devices.
- **2.0 starts with an empty board**, as the 1.0 architect would do it: moving 1.0's stored history is not planned.
  Each agent's next report brings its card back and every trend starts again, so the swap SHOULD happen between
  milestones. A finished milestone whose agent no longer reports does not come back, so those SHOULD be reviewed and
  stopped first.
- **The account work is Terry's**: deploy credentials and GitHub secrets for a new service or repository (1.0's CI
  token reaches the `swimcoach` Worker only), and an Access application with its two policies for each deployment.
- **1.0 SHOULD stay deployable** until Terry has used 2.0 for a while.

## 8. What 2.0 is not

- **Not a redesign.** A change to what Terry sees is his call, and gets its own ledger row.
- **Not more features.** 1.0's "Out of scope" list still holds (`concept.md` section 10).
- **Not a port.** Reading 1.0's code "just to check" ends the clean room.

## 9. The start prompt

**For Terry.** Run `/clear` on swimcoach's architect session first, so that it remembers nothing of 1.0's source, or
start a new one. Then paste this. It plans 2.0 and stops for his decisions; it builds nothing.

```text
You are swimcoach's 2.0 architect, swimcoach Architect (EC2), on swimcoach's agentspace host. This is a fresh start. swimcoach 1.0 is live and is tagged v1.0.0. You will plan swimcoach 2.0: a complete clean room rewrite whose requirements are 1.0's UI, API, command and docs.

CLEAN ROOM, from your first tool call. You MUST NOT read 1.0's source: src/, public/, cli/, test/, or the code in bin/, scripts/, tools/, mocks/ and reference/prototype/. You MUST NOT read it through git history, pull request diffs, or the live page's scripts and styles either. You MAY run what is in scripts/ and tools/. A document that names one of these files does not give you leave to open it. The only exception is the one section 3 of the vision names. Do not search the whole repository: name the folders you search. Give every subagent you start this same paragraph. If you read any of it by accident, tell me.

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
2. Bring me the decisions in section 6 of the vision one at a time, each with your recommendation and the facts behind it. Check the facts yourself first, prices included, and ask me for the ones only I know. Wait for my answer before the next one.
3. Write each answer into the vision as I give it.
4. When all are answered, bring me a plan: the releases, the turns and stories of the first one, how each story is proven with the 1.0 suites, and what it costs in money each month and in hours of work.

Do NOT create an epic, a repository or a cloud resource, spend money, or write 2.0 code until I approve that plan. Do not change 1.0's code.
```

**To resume 2.0's architect after a later `/clear`**, paste the same prompt with this as its first line. The older
architect prompt in [`handoff-keeper.md`](handoff-keeper.md) MUST NOT be used for 2.0, because it has no clean room
rule.

```text
You are resuming, not starting: docs/vision-2.0.md and your planning card say which steps are done. Carry on from the first one that is not.
```
