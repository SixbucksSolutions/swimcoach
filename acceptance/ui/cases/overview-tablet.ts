// The iPad and the laptop (localswim #0069): the page on Terry's iPad Air 11 inch in portrait, turned
// sideways, and in a laptop's browser. Each case names its device (types.ts, Device). Measured
// figures carry about 1 px of room.
import assert from "node:assert/strict";
import type { UiCase, UiContext } from "../types.ts";
import { at, board, near, openWith, type Pick, pick } from "./overview-kit.ts";
import { type Area, areaOf, boxOf, type CardInfo, cardsOf, probe } from "./overview-probe.ts";

const GAP = 10;
const FULL_SLOTS = 4;
const HALF_SLOTS = 8;
const HALF_SLOT_FLOOR = 83.5;
/** The iPad Air's portrait width, 820 CSS px, divided by 4/3. */
const TABLET_WIDTH = 615;
const TABLET_SCALE = 4 / 3;

/** What the page's viewport and device mark read. */
interface Viewport {
  readonly width: number;
  readonly height: number;
  readonly clientWidth: number;
  readonly scale: number;
  readonly tablet: boolean;
  readonly meta: string;
  readonly half: boolean;
  /** env(safe-area-inset-bottom) in CSS px: the home bar's clearance. */
  readonly inset: number;
  readonly pageOverflowsX: boolean;
}

const VIEWPORT_PROBE = `(() => {
  const gauge = document.createElement('div');
  gauge.style.cssText = 'position:fixed;bottom:0;height:0;padding-bottom:env(safe-area-inset-bottom)';
  document.body.append(gauge);
  const inset = gauge.getBoundingClientRect().height;
  gauge.remove();
  const cards = q('#pages .cards');
  return {
    width: innerWidth, height: innerHeight, clientWidth: document.documentElement.clientWidth,
    scale: visualViewport.scale, tablet: document.documentElement.classList.contains('tablet'),
    meta: q('meta[name="viewport"]').getAttribute('content'),
    half: cards ? cards.classList.contains('half') : false, inset,
    pageOverflowsX: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
  };
})()`;

function viewportOf(ctx: UiContext): Promise<Viewport> {
  return probe<Viewport>(ctx.page, VIEWPORT_PROBE);
}

/** `n` quiet green Cards in server order. */
function quiet(n: number): Pick[] {
  return Array.from({ length: n }, (_, i) =>
    pick("green", `slot-${String(i + 1).padStart(2, "0")}`),
  );
}

async function show(ctx: UiContext, picks: readonly Pick[]): Promise<CardInfo[]> {
  await openWith(ctx, board(ctx, picks));
  return await cardsOf(ctx.page);
}

/** A full slot is a quarter of the area less its gaps; a half slot an eighth. */
function slotOf(a: Area, rows: number): number {
  return (a.bottom - a.top - (rows - 1) * GAP) / rows;
}

/** One to four slots on the iPad: full, each a quarter of the area. */
async function expectFull(ctx: UiContext, n: number): Promise<void> {
  const cards = await show(ctx, quiet(n));
  const area = await areaOf(ctx.page);
  assert.equal((await viewportOf(ctx)).half, false, `${n} slots are full height.`);
  for (const c of cards) {
    near(c.box.h, slotOf(area, FULL_SLOTS), 0.6, `${n} slots: a full slot is a quarter`);
  }
  near(at(cards, 0).box.y, area.top, 0.5, "slots start at the top of the area");
  if (n < FULL_SLOTS) {
    assert.ok(at(cards, n - 1).box.b < area.bottom - 50, `${n} slots leave empty space below.`);
  }
}

/** Five to eight slots on the iPad: half, each an eighth of the area, and all on one screen. */
async function expectHalf(ctx: UiContext, n: number): Promise<void> {
  const cards = await show(ctx, quiet(n));
  const area = await areaOf(ctx.page);
  assert.equal((await viewportOf(ctx)).half, true, `${n} slots are half height.`);
  assert.equal(new Set(cards.map((c) => c.box.h.toFixed(1))).size, 1, "Every slot is as tall.");
  near(at(cards, 0).box.h, slotOf(area, HALF_SLOTS), 0.6, `${n} slots: a half slot is an eighth`);
  assert.ok(area.scrollHeight <= area.clientHeight + 1, `${n} half slots fit without scrolling.`);
}

const scaleCases: UiCase[] = [
  {
    ids: ["UX-215", "UX-216"],
    title: "On the iPad the page lays out at 615 CSS px and shows at 4/3 scale",
    device: "ipad",
    async run(ctx) {
      await openWith(ctx, ctx.example("afternoon"));
      const v = await viewportOf(ctx);
      assert.equal(v.tablet, true, "The page marks the iPad as a tablet.");
      assert.equal(v.meta, "width=615, initial-scale=1.333333, viewport-fit=cover");
      near(v.width, TABLET_WIDTH, 0.5, "layout width");
      near(v.clientWidth, TABLET_WIDTH, 0.5, "the root's width");
      near(v.scale, TABLET_SCALE, 0.001, "the browser's scale");
      near(v.height, 1180 / TABLET_SCALE, 1, "layout height");
      const phone = await boxOf(ctx.page, "#phone");
      near(phone.w, TABLET_WIDTH, 0.5, "the page fills the width: no desktop column");
      near(phone.x, 0, 0.5, "the page starts at the left edge");
      assert.equal(v.pageOverflowsX, false, "Nothing scrolls sideways.");
    },
  },
  {
    ids: ["UX-216"],
    title: "On the phone the page carries no tablet mark and keeps its viewport",
    async run(ctx) {
      await openWith(ctx, ctx.example("afternoon"));
      const v = await viewportOf(ctx);
      assert.equal(v.tablet, false);
      assert.equal(v.meta, "width=device-width, initial-scale=1, viewport-fit=cover");
      near(v.width, 402, 0.5, "layout width");
      assert.equal((await cardsOf(ctx.page)).length, 5);
      assert.equal(
        v.half,
        true,
        "GO TO KEYBOARD and four Cards are half slots on the phone (3/6).",
      );
    },
  },
  {
    ids: ["UX-153", "UX-216"],
    title:
      "A laptop's browser (fine pointer, wide screen) keeps the centered 402 x 874 column and no tablet mark",
    device: "laptop",
    async run(ctx) {
      await openWith(ctx, ctx.example("afternoon"));
      const v = await viewportOf(ctx);
      assert.equal(v.tablet, false, "A fine pointer is not a tablet.");
      near(v.width, 1280, 0.5, "layout width");
      const phone = await boxOf(ctx.page, "#phone");
      near(phone.w, 402, 0.5, "column width");
      near(phone.h, 874, 0.5, "column height");
      near(phone.cx, 640, 14, "the column is centered");
    },
  },
];

const gridCases: UiCase[] = [
  {
    ids: ["UX-214"],
    title:
      "The iPad's 4/8 grid: one to four slots are full, each a quarter of the area; five to eight are half and fit",
    device: "ipad",
    async run(ctx) {
      for (const n of [1, 2, 3, 4]) {
        // biome-ignore lint/performance/noAwaitInLoops: each count opens its own board in turn
        await expectFull(ctx, n);
      }
      for (const n of [5, 6, 7, 8]) {
        // biome-ignore lint/performance/noAwaitInLoops: each count opens its own board in turn
        await expectHalf(ctx, n);
      }
    },
  },
  {
    ids: ["UX-214"],
    title: "On the iPad more than eight slots scroll; a slot never shrinks below its content",
    device: "ipad",
    async run(ctx) {
      const nine = await show(ctx, quiet(9));
      const area = await areaOf(ctx.page);
      assert.equal(area.overflowY, "auto");
      assert.ok(area.scrollHeight > area.clientHeight, "Nine slots scroll.");
      assert.ok(at(nine, 0).box.h >= HALF_SLOT_FLOOR - 0.1, "A slot never shrinks below 83.5.");
    },
  },
  {
    ids: ["UX-123", "UX-214"],
    title:
      "On the iPad with eight half slots the dots sit fully inside the screen, above the home-bar inset",
    device: "ipad",
    async run(ctx) {
      const cards = await show(ctx, quiet(8));
      assert.equal(cards.length, 8);
      const v = await viewportOf(ctx);
      assert.equal(v.half, true);
      const dots = await boxOf(ctx.page, "#dots");
      const dot = await boxOf(ctx.page, "#dots button i");
      assert.ok(dots.y >= at(cards, 7).box.b, "The dots sit below the eighth slot.");
      assert.ok(
        dots.b <= v.height + 0.5,
        `The dots' row ends on screen: ${dots.b} of ${v.height}.`,
      );
      assert.ok(dot.b <= v.height - v.inset, "The dots clear the home bar.");
      assert.ok(dots.y >= v.height - 60, "The dots are at the bottom.");
    },
  },
  {
    ids: ["UX-218"],
    title: "Turned sideways, the iPad keeps the full-screen page and eight half slots scroll",
    device: "ipad-landscape",
    async run(ctx) {
      const cards = await show(ctx, quiet(8));
      const v = await viewportOf(ctx);
      assert.equal(v.tablet, true);
      const phone = await boxOf(ctx.page, "#phone");
      near(phone.w, v.width, 0.5, "the page fills the width: no desktop column");
      near(phone.h, v.height, 0.5, "the page fills the height");
      assert.equal(v.pageOverflowsX, false, "Nothing scrolls sideways.");
      assert.equal(cards.length, 8);
      const area = await areaOf(ctx.page);
      assert.ok(at(cards, 0).box.h >= HALF_SLOT_FLOOR - 0.1, "A slot never shrinks below 83.5.");
      assert.ok(area.scrollHeight > area.clientHeight, "The slots scroll rather than squeeze.");
      const dots = await boxOf(ctx.page, "#dots");
      assert.ok(dots.b <= v.height + 0.5, "The dots stay on screen.");
    },
  },
];

const tabletCases: UiCase[] = [...scaleCases, ...gridCases];

export { tabletCases };
