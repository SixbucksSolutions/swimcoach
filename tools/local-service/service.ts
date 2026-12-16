// The real Worker from this checkout, on 127.0.0.1, behind a stand-in for Cloudflare Access.
//
// Wrangler's test harness bundles the Worker and runs it in workerd with the production settings in
// wrangler.jsonc, so there is no second copy of them here. A small proxy does what Access does in
// front of the real one: it checks the service token and adds a signed Cf-Access-Jwt-Assertion
// header. The Worker verifies that header with its own code (src/access.ts), against a key made for
// this run.

import { randomBytes } from "node:crypto";
import { once } from "node:events";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createServer, type IncomingMessage, request, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import process from "node:process";
import { exportJWK, generateKeyPair, SignJWT } from "jose";
import { createTestHarness } from "wrangler";

const REPO = resolve(import.meta.dirname, "../..");
const LOOPBACK = "127.0.0.1";

// Made up. A .invalid name never resolves, so nothing here can reach a real Access team.
const TEAM_DOMAIN = "local-service.invalid";
const TEAM_URL = `https://${TEAM_DOMAIN}`;
const AUDIENCE = "local-service";
const CLIENT_ID = "local-service.access";
const ALGORITHM = "RS256";

interface Signer {
  /** A new assertion for the service token, as Access writes one. */
  readonly sign: () => Promise<string>;
  /** The body of the team's published keys. */
  readonly certs: string;
}

async function createSigner(): Promise<Signer> {
  const { publicKey, privateKey } = await generateKeyPair(ALGORITHM);
  const jwk = { ...(await exportJWK(publicKey)), alg: ALGORITHM, use: "sig" };
  return {
    certs: JSON.stringify({ keys: [jwk] }),
    sign: () =>
      new SignJWT({ common_name: CLIENT_ID })
        .setProtectedHeader({ alg: ALGORITHM })
        .setIssuer(TEAM_URL)
        .setAudience(AUDIENCE)
        .setSubject("")
        .setIssuedAt()
        .setExpirationTime("1h")
        .sign(privateKey),
  };
}

/** Runs the Worker and returns its own address, which answers 401 to anything the proxy did not sign. */
async function startWorker(certs: string, testClock: boolean): Promise<URL> {
  // biome-ignore lint/style/noProcessEnv: the only switches Wrangler has for its telemetry and for the sample request data it downloads.
  Object.assign(process.env, {
    WRANGLER_SEND_METRICS: "false",
    CLOUDFLARE_CF_FETCH_ENABLED: "false",
    // Production's settings, whatever environment the shell selects.
    CLOUDFLARE_ENV: "",
  });
  // The harness sends every fetch the Worker makes through this process's global fetch. The Worker
  // makes one, for the team's keys. Anything else is refused, so the Worker never reaches the network.
  globalThis.fetch = (input) => {
    if (String(input) === `${TEAM_URL}/cdn-cgi/access/certs`) {
      return Promise.resolve(new Response(certs));
    }
    return Promise.reject(new Error("The local service has no network."));
  };
  const vars = {
    ACCESS_TEAM_DOMAIN: TEAM_DOMAIN,
    ACCESS_AUD: AUDIENCE,
    // Always given, so a .dev.vars or .env file cannot turn it on. Only "on" does (src/http.ts).
    SWIMCOACH_TEST_CLOCK: testClock ? "on" : "off",
  };
  const harness = createTestHarness({
    root: REPO,
    workers: [{ configPath: "wrangler.jsonc", vars }],
  });
  return (await harness.listen()).url;
}

/** Refuses what Access refuses, the way contract/api.md section 2 describes. */
function admit(secret: string, from: IncomingMessage, to: ServerResponse): boolean {
  const id = from.headers["cf-access-client-id"];
  const given = from.headers["cf-access-client-secret"];
  if (id === CLIENT_ID && given === secret) {
    return true;
  }
  if (id === undefined && given === undefined) {
    to.writeHead(302, { location: `${TEAM_URL}/cdn-cgi/access/login` }).end();
  } else {
    to.writeHead(403, { "content-type": "text/plain" }).end("Forbidden\n");
  }
  return false;
}

/** Sends an admitted request on to the Worker. The assertion replaces any the client sent. */
function forward(worker: URL, assertion: string, from: IncomingMessage, to: ServerResponse): void {
  const headers = { ...from.headers, "cf-access-jwt-assertion": assertion };
  const { hostname, port } = worker;
  const sent = request(
    { hostname, port, path: from.url, method: from.method, headers },
    (answer) => {
      to.writeHead(answer.statusCode ?? 502, answer.headers);
      answer.pipe(to);
    },
  );
  sent.on("error", () => {
    if (!to.headersSent) {
      to.writeHead(502, { "content-type": "text/plain" });
    }
    to.end("The Worker did not answer.\n");
  });
  from.pipe(sent);
}

/**
 * Starts the service and returns the path of its config file, in the CLI's shape (contract/cli.md
 * section 5). The service runs until this process exits, which removes the file's folder; Miniflare's
 * own exit and signal handlers stop workerd.
 */
async function startLocalService(testClock: boolean): Promise<string> {
  const { sign, certs } = await createSigner();
  const worker = await startWorker(certs, testClock);
  const secret = randomBytes(32).toString("hex");
  const proxy = createServer(async (from, to) => {
    if (admit(secret, from, to)) {
      forward(worker, await sign(), from, to);
    }
  });
  await once(proxy.listen(0, LOOPBACK), "listening");
  const { port } = proxy.address() as AddressInfo;

  const folder = mkdtempSync(join(tmpdir(), "swimcoach-local-service-"));
  process.on("exit", () => rmSync(folder, { recursive: true, force: true }));
  const configPath = join(folder, "cli.json");
  const config = {
    url: `http://${LOOPBACK}:${port}`,
    access_client_id: CLIENT_ID,
    access_client_secret: secret,
  };
  writeFileSync(configPath, `${JSON.stringify(config, null, 2)}\n`);
  return configPath;
}

export { startLocalService };
