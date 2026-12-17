// Overview motion the other motion files do not reach (localswim #0095): a card that leaves the grid
// because it went done or red (UX-178), and a page that changes while it is out of view (UX-275, UX-235).
// The recorder is overview-motion.ts's, so a case reads what the page asked the browser to move.
import assert from "node:assert/strict";
import type { UiCase, UiContext } from "../types.ts";
import { board, fillers, openWith, pick, settle, titleOf } from "./overview-kit.ts";
import { changeTo, type Move, movesOf, RECORDER } from "./overview-motion.ts";
import { areaOf, healthOf } from "./overview-probe.ts";
import { setInView } from "./overview-stand-ins.ts";

const PHASE_MS = 300;
const PAST_LIVE_MS = 80_000;

/** The moves of one green project's card. */
function movesOfCard(ctx: UiContext, moves: readonly Move[], name: string): Move[] {
  const title = titleOf(ctx, pick("green", name));
  return moves.filter((m) => m.who === title);
}

/**
 * Bravo leaves the grid for `to`. Which cards then glide follows from where they sit: a done card's gap
 * closes from below, and a red one's is taken by GO TO KEYBOARD pushing the cards above it down.
 */
function leaves(to: "done" | "red", words: string, glides: readonly string[]): UiCase {
  return {
    ids: ["UX-178"],
    title: `A project card that ${words} accelerates off the right edge, and only then do the others glide`,
    async run(ctx) {
      const all = ["alpha", "bravo", "charlie", "delta"];
      const stay = all.filter((name) => name !== "bravo").map((name) => pick("green", name));
      const moves = await changeTo(
        ctx,
        board(
          ctx,
          all.map((name) => pick("green", name)),
        ),
        board(ctx, [...stay, pick(to, "bravo")]),
      );
      const [exit, ...more] = movesOfCard(ctx, moves, "bravo");
      assert.ok(exit && more.length === 0, "Bravo's card moves once.");
      assert.match(exit.to, /^translateX\(\d/u, "Off the right edge.");
      assert.deepEqual([exit.easing, exit.duration, exit.delay], ["ease-in", PHASE_MS, 0]);
      for (const name of glides) {
        const [glide] = movesOfCard(ctx, moves, name);
        assert.ok(glide, `${name} moves.`);
        assert.match(glide.from, /^translateY/u, `${name} glides up or down.`);
        assert.deepEqual([glide.easing, glide.delay], ["ease-in-out", PHASE_MS], "After the exit.");
      }
    },
  };
}

/** The Health box, the warning line and the card area's top edge, read in the task they change in. */
async function statusNow(ctx: UiContext): Promise<{ label: string; opacity: number; top: number }> {
  const { label, pagesOpacity } = await healthOf(ctx.page);
  return { label, opacity: pagesOpacity, top: (await areaOf(ctx.page)).top };
}

const motionMoreCases: UiCase[] = [
  leaves("done", "goes done", ["charlie", "delta"]),
  leaves("red", "goes red", ["alpha"]),
  {
    ids: ["UX-275", "UX-235"],
    title:
      "While the page is out of view a change of state and its warning line land at once: no fade, and no card glides",
    async run(ctx) {
      await ctx.page.addInitScript(RECORDER);
      await openWith(ctx, board(ctx, fillers(6)));
      await movesOf(ctx);
      const live = await statusNow(ctx);
      await setInView(ctx, false);
      ctx.answer({ fail: "abort" });
      await ctx.advance(PAST_LIVE_MS);
      await settle(ctx);
      const off = await statusNow(ctx);
      assert.equal(off.label, "OFFLINE");
      assert.equal(off.opacity, 0.4);
      assert.ok(off.top > live.top, "The warning line took its room.");
      assert.deepEqual(await movesOf(ctx), [], "Nothing was asked to move.");
    },
  },
];

export { motionMoreCases };
