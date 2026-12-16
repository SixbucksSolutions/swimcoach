// The command local-service.test.ts runs against the service: prints what it saw, then exits 7.

import { readFileSync } from "node:fs";
import process from "node:process";

const configPath = process.argv.at(-1) ?? "";
const config = JSON.parse(readFileSync(configPath, "utf8")) as Record<
  "url" | "access_client_id" | "access_client_secret",
  string
>;
const token = {
  "CF-Access-Client-Id": config.access_client_id,
  "CF-Access-Client-Secret": config.access_client_secret,
};
const forged = { "Cf-Access-Jwt-Assertion": "a.b.c" };

async function status(headers: Record<string, string>): Promise<number> {
  return (await fetch(`${config.url}/healthz`, { headers, redirect: "manual" })).status;
}

const seen = {
  configPath,
  noToken: await status({}),
  wrongSecret: await status({ ...token, "CF-Access-Client-Secret": "wrong" }),
  rightToken: await status(token),
  forgedWithoutToken: await status(forged),
  forgedWithToken: await status({ ...token, ...forged }),
};
process.stdout.write(JSON.stringify(seen));
process.exit(7);
