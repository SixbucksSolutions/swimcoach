# Local service

Runs this checkout's Worker on this machine, so the black-box suites in [`acceptance/`](../../acceptance/) and
the CLI can talk to the real service without a deployment, a credential or a network (localswim card #0090).
RFC 2119 keywords; the capitals are load-bearing.

## Run

It needs Node 26 and `npm ci`. From the repository's root:

```sh
# Run one command on the service, then stop it. "--config <file>" is added at the command's end.
node tools/local-service/run.ts [--test-clock] -- <command> [arguments]

# Or keep the service up until Ctrl+C or SIGTERM.
node tools/local-service/run.ts [--test-clock]
```

- **With a command,** the exit status is the command's own. Scripts and CI SHOULD use this form: there is
  nothing to wait for and nothing to stop. `npm run acceptance:api` runs the API suite this way, in both tiers.
- **Without one,** it prints one line once the service answers, `Ready. Config file: <path>`. A script MAY wait
  for that line, and stops the service with SIGTERM (exit status 143). SIGKILL and SIGQUIT MUST NOT be
  used: they leave `workerd` and the config file behind.
- **The config file** has the CLI's shape ([`contract/cli.md`](../../contract/cli.md) section 5), with a secret
  made for that run. It sits in a temporary folder that is removed when the service stops.
- **`--test-clock`** turns the test clock on ([`contract/api.md`](../../contract/api.md) section 9). It is off
  otherwise, as in production, whatever the shell or a `.dev.vars` file says.
- A Worker that does not bundle or start ends the command with a message and exit status 1.

Each start is a new, empty board.

## What is real, and what stands in

| Part | Here |
| --- | --- |
| The Worker, its Durable Object and the page | This checkout's, bundled by Wrangler and run in `workerd` with the production settings in `wrangler.jsonc` |
| The Worker's own sign-in check | Real: `src/access.ts` verifies a signed assertion on every request. Only the team domain, the AUD tag and the signing key are made up |
| Cloudflare Access | A small proxy. No token gets a redirect to a login page, a wrong one gets `403`, and the right one gets a signed assertion, which replaces any the client sent |
| The team's published keys | Answered inside the process. Any other request the Worker makes fails |

- Every listener is on 127.0.0.1. Wrangler's telemetry is off.
- It shows nothing about Cloudflare itself: the real Access policies, the network and the deployed settings are
  proven only against a deployment.

## For V2

This folder is the one piece V2 replaces. `acceptance/` MUST NOT import it or depend on how it works: the suites
take a config file and nothing else.
