# Handoff: swimcoach 1.0

RFC 2119 keywords; the capitals are load-bearing.

> **Written 2026-12-17 by swimcoach's architect, at the 1.0 release (localswim #0105).** Terry: "let's call this
> version 1.0, do a handoff doc for 1.0". It says what 1.0 is, how it runs, how to change it and what is open, for
> anyone who takes it over. [`vision-2.0.md`](vision-2.0.md) is the next version: the same board rebuilt in a clean
> room, with push updates to follow in 2.1. How the two standing sessions work day to day is in
> [`handoff-architect.md`](handoff-architect.md) and [`handoff-keeper.md`](handoff-keeper.md).

## 1. What 1.0 is

**swimcoach is a status board Terry watches on his iPad and iPhone.** Each project's own agent reports its milestone's
card counts and hours with the `swimcoach` command. The server works out whether the milestone will land on time, and
the page shows every project at a glance: what moves, what is late, and what waits for Terry.

- **1.0 is the version other documents call V1**: the MVP Terry accepted on 2026-11-14, and everything built on it
  through release v0.11. The git tag is `v1.0.0`.
- **It is live and in daily use** at `https://swimcoach.sixbuckssolutions.workers.dev`, behind Cloudflare Access.
- **It is the requirement for 2.0.** A change to what 1.0 does changes what 2.0 must do ([section 5](#5-changing-10)).

| Release | What it brought | Live |
| --- | --- | --- |
| v0.5.0 | The MVP | 2026-11-14 |
| v0.6 | The iPad as the primary viewer | 2026-12-01 |
| v0.07 | A browser suite that passes on the agents' host and in CI | 2026-12-15 |
| v0.08 | Metrics that count active work only | 2026-12-15 |
| v0.09 | A page that moves with the news, and a 5 second poll | 2026-12-16 |
| v0.10 | Everything 2.0 needs, written down and checked | 2026-12-17 |
| v0.11 | A narrow CI token, current tools, cleaner CI | 2026-12-17 |

Only v0.5.0 and v1.0.0 have tags; the others are epic cards on the `swimcoach` board.

## 2. Where everything is written down

| Question | Document |
| --- | --- |
| What it is for, every decision and its reason | [`concept.md`](concept.md) |
| What the API, the command and the page do, exactly | [`contract/`](../contract/README.md): `api.md`, `cli.md`, `ux-ledger.md`, the schemas and the fixtures |
| How it looks, moves and speaks | [`brand.md`](brand.md), and every screen in [`design/v1-reference/`](../design/v1-reference/README.md) |
| How it is proven | [`acceptance/`](../acceptance/README.md), and the record in [`qualification/`](qualification/README.md) |
| What an agent does to report | [`README.md`](../README.md), "Agents Directed To Post Updates", and [`agents/swimcoach-reporting.md`](agents/swimcoach-reporting.md) |
| How sign-in was set up | [`runbooks/access-setup.md`](runbooks/access-setup.md) |
| What happened, day by day | [`planning/RESUME.md`](planning/RESUME.md), a history rather than the current state |
| The rules of work in this repository | [`AGENTS.md`](../AGENTS.md) |

## 3. How it runs

| Part | What it is |
| --- | --- |
| Server | One Cloudflare Worker, `swimcoach`, in TypeScript (`src/`). It serves the API and the page |
| Storage | One SQLite-backed Durable Object, `Board`: every tracked milestone and its samples. Samples older than 14 days MAY be deleted (`api.md` section 10) |
| Page | Plain HTML, CSS and JavaScript modules in `public/`, with no build step. It polls every 5 seconds |
| Command | `cli/swimcoach.ts`, run by Node through `bin\swimcoach.cmd` on Terry's laptop |
| Sign-in | Cloudflare Access in front of every path: a one-time PIN for Terry, a service token for the command. The Worker checks Access's signature again on each request |
| Test Worker | `swimcoach-test`: the same code with the test clock on and a board of its own. It is deployed by hand, so it can be older than production |

**Credentials.** No value is in this repository, and none MAY be added.

| Credential | Where it is | Who can fix it |
| --- | --- | --- |
| The command's address and token | `%USERPROFILE%\.secrets\swimcoach\cli.json` on the laptop | Terry |
| The same for `swimcoach-test` | `cli-test.json`, in the same folder | Terry |
| The Cloudflare token and account ID for manual work | `cloudflare-api-token-local.txt` and `cloudflare-account-id.txt`, in the same folder, used only through `scripts/wrangler.ps1` | Terry |
| The token CI deploys with, which reaches the `swimcoach` Worker only | The GitHub secret `CLOUDFLARE_API_TOKEN`, with `CLOUDFLARE_ACCOUNT_ID` beside it | Terry |

The command's Access token does not expire. Terry's own sign-in to the page lasts 7 days, and then the page says SIGN
IN.

## 4. Running it

- **Deploy:** every push to `main` runs CI, and CI deploys when its `check` job passes. Nobody deploys by hand.
- **Undo a bad release:** revert its pull request. The revert goes through the same checks and deploys. Wrangler can
  also put an earlier version back at once (`scripts/wrangler.ps1 rollback`, on the laptop), but nobody has tried that
  on swimcoach, and it does not undo what was written to the board.
- **Deploy the test Worker:** `scripts/wrangler.ps1 deploy --env test`, on the laptop.
- **Is it up?** The page says LIVE. `scripts/check-access.ps1` checks the sign-in from the laptop.
- **There is no backup of the board, and no alarm when the service is down.** If the board were lost, the next report
  from each agent would put its card back with a new trend, and a milestone whose agent no longer reports would not
  come back.

| On the page | Means | First thing to do |
| --- | --- | --- |
| STALE | The page reaches the server, but no agent has reported for 25 minutes | Check the agents, or the keeper's reporter |
| OFFLINE | No good answer for 75 seconds | Check the network, then the last deploy, then Cloudflare |
| SIGN IN | The Access session has ended | Sign in again |
| A card that should be gone | Only `stop` removes a milestone | Have its agent send `stop` |

## 5. Changing 1.0

**1.0 stays live until 2.0 passes its bar and Terry accepts it** ([`vision-2.0.md`](vision-2.0.md) section 7).

- **The way of working is [`AGENTS.md`](../AGENTS.md)'s**, unchanged: a card, a branch, a pull request, two review
  votes, and auto-merge.
- **2.0's sessions MUST NOT work on 1.0's code**, because that would end their clean room (`vision-2.0.md` section 3).
  Once 2.0 is under way, a fix to 1.0 needs a session of its own, started on Terry's word, and that session casts the
  lead's vote.
- **The contract, the schemas, the UX ledger and the suites MUST move with the behavior, in the same pull request.**
  They are what 2.0 is built from, so a change made only in code would be lost.
- **Once 2.0 is under way, a change to what 1.0 does MUST also be told to 2.0's architect**, because it moves 2.0's
  requirements. Terry decides whether a change is worth making in 1.0 at all.
- **Wrangler's compatibility date is kept current** (AGENTS.md, "Working agreements").

## 6. How it is proven

CI runs all of these on every pull request and every push to `main`. The counts are from 2026-12-17.

| Suite | Command | Cases | Goes to 2.0 |
| --- | --- | --- | --- |
| Types, lint, internal tests and the suites' own selftest | `npm run check` | 1,834 internal, 70 selftest | The selftest only |
| API, every case | `npm run acceptance:api` | 105 | Yes |
| API, the cases that need no test clock | The same command | 41 | Yes |
| Command | `npm run acceptance:cli` | 56 | Yes |
| Browser, in WebKit | `node acceptance/ui/run.ts --local public` | 225 | Yes |
| Live: the real command, service and page together | `npm run acceptance:live` | 6 | Yes |

**CI runs the command suite on Linux only, and agents run the command on Windows.** All 56 cases passed in cmd on
Terry's laptop on 2026-12-17, at `161f402`. After a change to the command or its suite, it MUST be run there again
([`acceptance/README.md`](../acceptance/README.md), "On Windows").

The UX ledger has 190 live rows. Of what no suite can prove, the home-screen app (UX-163, UX-164, UX-166, UX-171 and
UX-172) was checked on Terry's iPhone. UX-255, UX-256 and UX-268 were not checked ([section 7](#7-what-is-open)). What
1.0 does not prove, and what 2.0 does about each gap, is in [`qualification/README.md`](qualification/README.md)
section 4.

## 7. What is open

None of these stops 1.0 from being used.

**Terry's to decide:**

- **Is a done milestone a GO TO KEYBOARD call?** Not decided ([`concept.md`](concept.md) section 8, item 15). Today it
  is the quiet GO CODE REVIEW line.
- **Two agents that report one milestone with slightly different hours** keep its card at "Too early to call"
  (`concept.md` section 8, item 17). One reporter sends each milestone today, so it does not happen.
- **The dimmed bell:** a tap that asked for sound never expires while sound stays off, so a tap hours later on a
  still-dimmed bell turns alerts off. A reviewer suggested an expiry.

**Not checked yet:**

- **Terry's swipe test** (UX-255 and UX-256), on the iPhone and the iPad. The steps are in those rows.
- **Nine slots at once** (UX-219), on Terry's iPad.
- **The live site's caching headers** (UX-268), and the sign-in redirect behind Access.

**Known limits:**

- A page load under way at the moment of a release can mix old and new files (UX-268).
- After a release that retires an API date, an open page can show OFFLINE for up to 5 minutes (UX-236).
- A second poll that changes the cards while they still glide from the first can make them jump. On a long phone list
  scrolled to its end, the edge of GO TO KEYBOARD can show for about an eighth of a second before its turn.
- A hidden tab can leave a gap under the last slot for one poll after it is shown.
- A phone turned sideways shows the laptop's column. It is not designed, and 2.0 is not held to it (`concept.md` 3.2).
- The command sends its secret to any address in its config file, `http:` included.
- `swimcoach-test` runs an older build than production.
- Only Biome keeps Node.js globals out of the Worker's code (`biome.jsonc`, the `src/**` override).
- One CI run crashed the browser in nearly every case, and the cause is not established
  ([`webkit-host-failures.md`](qualification/webkit-host-failures.md), E8).

- The browser case for UX-188 can fail when nothing is wrong: it has to catch the glide part way, and once it saw only the
  end (run 50136597503, 2026-12-17). It SHOULD be fixed before 2.0 is held to it.

The first code review, with 23 debts and none serious, is [`code-review-1.0.md`](qualification/code-review-1.0.md).

Small items put off on purpose are in [`planning/post-mvp.md`](planning/post-mvp.md).
