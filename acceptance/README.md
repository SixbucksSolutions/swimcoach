# API acceptance suite

RFC 2119 keywords; the capitals are load-bearing. The suite is black box: it speaks HTTP to a running
swimcoach and checks every answer against [`contract/`](../contract/). It imports nothing from `src/`,
`cli/`, `test/` or `public/` (a Biome rule enforces it), so V2 runs it unchanged. Design and decisions:
`docs/planning/t4-interfaces.md`, "MVP-09".

It is its own npm package, like `cli/`. The root `postinstall` runs `npm ci --prefix acceptance`, so
`npm ci` at the root installs it. It is never part of `npm test` or `npm run check`: it needs a running
service. Its own selftest, which needs none, runs in `npm run check`.

## Run it on this machine

```
npm run acceptance:api
```

This needs no deployment, no credential and no network, and takes about 15 seconds. It starts the service
from this checkout with [`tools/local-service`](../tools/local-service/README.md) and runs both tiers on it:
`full` with the test clock on, then `clock-free` with it off. CI's required `check` job runs the same command
on every pull request and every push to `main`, before the browser suite, so a red API suite blocks a merge.

The suite knows nothing about that tool. It gets a config file, as it does for a deployment, so V2 brings its
own way to start a service and runs the suite unchanged.

## Run it against a deployment

```
node acceptance/api/run.ts --config <file> --suite clock-free|full
```

Both flags are required. There is no default config and no `--url`.

| Flag                 | Meaning                                                                                                                                                                                      |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--config <file>`    | A JSON file shaped like the CLI's config ([`contract/cli.md`](../contract/cli.md) section 5): `url`, `access_client_id`, `access_client_secret`. The secret goes only to the `url` beside it |
| `--suite clock-free` | Cases that send no `Swimcoach-Test-Now` header. MAY run against production                                                                                                                   |
| `--suite full`       | Every case. Needs a service with the test clock on: the local one, or the test deployment                                                                                                    |

Production uses `cli.json`. The test deployment uses `cli-test.json` beside it, which Terry makes by
copying `cli.json` and changing `url`. An agent MUST NOT read or copy either file's values.

`--cases <module>` also exists, for the selftest only. It defaults to `api/cases/index.ts`.

### What each tier does

- **`clock-free`** registers only the clock-free cases. It writes only projects named `zz acceptance
  <runId>`, never sends `needs_me`, never reports a Needs Terry card (a red card chimes and jumps Terry's
  phone), and ends by stopping any `zz acceptance` milestone still listed. The harness refuses anything
  else before it leaves (`api/guard.ts`), so a bad case fails and touches nothing.
- **`full`** registers every case. It starts by probing the test clock and stopping every milestone the
  deployment lists ([`contract/api.md`](../contract/api.md) section 9). A deployment that answers `400
  test_clock_disabled` to a timed request FAILS the run; it never skips.

Exit status is `node:test`'s: non-zero when any case fails.

## The live suite

```
npm run acceptance:live
```

The API suite never opens the page, and the browser suite in `ui/` answers the page's polls itself. The live
suite checks the join between them (localswim card #0093): the real command sends a report to a running service,
and the real page, open the whole time, polls that service and draws it. Nothing is intercepted and no clock is
faked. It follows one milestone: new, changed, asking for Terry in its own words and in the server's, done, stopped.
It takes about 40 seconds, most of it the page's 5 s poll, and CI's `check` job runs it after the browser suite.

The npm script starts the service from this checkout. Against a service that is already running:

```
node acceptance/live/run.ts --command node --command cli/swimcoach.ts --config <file>
```

| Flag                           | Meaning                                                                                                                                             |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--command <word>`             | The command under test, one flag for each word. It runs with `--config <file>` added, and with an empty home folder, so it never finds a real token |
| `--config <file>`              | As for the API suite. The page is loaded from its `url`, with its Access headers                                                                    |
| `--browser webkit` or `chrome` | WebKit when left out, as in the browser suite. The page is always the phone's                                                                       |
| `--allow-remote`               | Allows a service that is not on this machine. Without it the suite refuses one before it sends or loads anything                                    |

- **The suite turns a card red.** On Terry's board that sounds his iPad, so `--allow-remote` MUST NOT be given for
  the production board without his word.
- Its one milestone is named `zz acceptance <runId>`, and it is stopped at the end even when a case fails. It reads
  only its own card and display, so other milestones MAY be on the board.
- `live/` uses the browser suite's own helpers to find things on the page, and adds no V1 element name of its own.

## Files

| File               | Job                                                                                         |
| ------------------ | ------------------------------------------------------------------------------------------- |
| `api/types.ts`     | The frozen case format. Written by the Lead; not edited here                                |
| `api/run.ts`       | Parses the flags, loads the config, registers the cases                                     |
| `api/config.ts`    | Reads the config file; errors name keys and paths, never values                             |
| `api/transport.ts` | The one HTTP request: Access headers, test clock header, `redirect: "manual"`               |
| `api/guard.ts`     | The clock-free tier's production rules                                                      |
| `api/harness.ts`   | `createHarness`: `report`, `stop`, `state`, `replay`, the opening reset and the cleanup     |
| `api/runner.ts`    | Turns cases into sequential `node:test` tests                                               |
| `api/schema.ts`    | `expectSchema` over `contract/schemas`, with Ajv (2020 dialect)                             |
| `api/compare.ts`   | `expectClose`: numbers within 1e-9, everything else exact                                   |
| `api/fixtures.ts`  | Loads `contract/fixtures/*.json`                                                            |
| `api/selftest/`    | Proves the harness against a local `node:http` stub. `npm run selftest --prefix acceptance` |
| `api/cases/`       | The cases themselves (MVP-09 B)                                                             |
| `live/`            | The live suite: `run.ts`, `live.ts` (page and command), `cases.ts`, `guard.ts`, `selftest/` |

## Writing a case

A case is `{ id, title, tier, cites, run(h) }` ([`api/types.ts`](api/types.ts)). Notes the harness adds:

- `h.report`, `h.stop` and `h.state` take an optional `at` (epoch seconds), sent as `Swimcoach-Test-Now`.
  A `clock-free` run throws on any `at`.
- `h.state()` asserts `200`, `Cache-Control: no-store` and `state.schema.json`, then returns the body.
- `h.replay(fixture, project, milestone, startAt)` sends each sample at `startAt + at_hours * 3600` and
  returns the last time. Every time MUST stay within 7 days before the real time, so the Board's 14-day
  prune never reaches suite data.
- `h.expectClose(actual, expected, path)` walks the EXPECTED side's keys, so a state milestone with more
  keys than a fixture names still matches.
- In `clock-free`, a project name MUST start with `zz acceptance` (case-insensitive), so put any odd
  characters after the prefix. A case that needs `needs_me` or a Needs Terry card MUST be `timed`.
- Each case stops what it created in a `finally`.

## Not covered

The 14-day retention. It is an alarm on the real clock, and `contract/api.md` section 10 says MAY.
