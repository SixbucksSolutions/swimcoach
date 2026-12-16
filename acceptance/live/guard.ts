// Keeps the live suite off a real board. It turns a card red, and on Terry's board that sounds his
// iPad, so a service that is not on this machine is refused unless the caller says otherwise.

/** The loopback hosts, as `URL.hostname` writes them. */
const LOOPBACK: ReadonlySet<string> = new Set(["127.0.0.1", "[::1]", "localhost"]);

/** Why the suite will not use this service, or undefined when it may. */
function refusalOf(url: string, allowRemote: boolean): string | undefined {
  const { hostname } = new URL(url);
  if (allowRemote || LOOPBACK.has(hostname)) {
    return undefined;
  }
  return `The service at ${hostname} is not on this machine, and this suite turns a card red on its board. Give --allow-remote to run it there.`;
}

export { refusalOf };
