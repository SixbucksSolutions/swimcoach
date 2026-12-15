// Rebuilds each milestone's life from the versions of scripts/milestones.json. Pure; milestones.ts
// does the reading.

import type { Life, NamedMilestone, Version } from "./model.ts";

/** One commit that touched scripts/milestones.json, and the file's text in it. */
interface Commit {
  readonly at: number;
  readonly text: string;
}

interface Entry {
  readonly name: string;
  readonly start: string;
  readonly cap_hours: number;
  readonly tickets: readonly number[];
  readonly seed_active_hours?: number;
}

/** A name's lives while they are being built: the open one, if any, is last and has no end. */
interface Building {
  versions: Version[];
  end: number | null;
}

/**
 * The milestones of one project, from its commits oldest first. A name in a commit is listed from
 * that commit's time until the first later commit without it.
 */
function livesOf(project: string, commits: readonly Commit[]): NamedMilestone[] {
  const names = new Map<string, Building[]>();
  for (const { at, text } of commits) {
    const { milestones } = JSON.parse(text) as { readonly milestones: readonly Entry[] };
    const listed = new Set(milestones.map((m) => m.name));
    for (const [name, lives] of names) {
      const open = lives.at(-1);
      if (open !== undefined && open.end === null && !listed.has(name)) {
        open.end = at;
      }
    }
    for (const m of milestones) {
      const lives = names.get(m.name) ?? [];
      names.set(m.name, lives);
      let open = lives.at(-1);
      if (open === undefined || open.end !== null) {
        open = { versions: [], end: null };
        lives.push(open);
      }
      open.versions.push({
        at,
        start: m.start,
        cap: m.cap_hours,
        tickets: m.tickets,
        seed: m.seed_active_hours ?? null,
      });
    }
  }
  return [...names].map(([name, lives]) => ({ project, name, lives }));
}

/** The first measurement's reading of a name that came back: one life, its gap filled in. */
function joined(lives: readonly Life[]): Life[] {
  return [{ versions: lives.flatMap((l) => l.versions), end: lives.at(-1)?.end ?? null }];
}

export { type Commit, joined, livesOf };
