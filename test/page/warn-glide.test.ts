// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import afternoon from "../../contract/schemas/examples/state.afternoon.json" with { type: "json" };
import stale from "../../contract/schemas/examples/state.stale.json" with { type: "json" };
import {
  $,
  fresh,
  health,
  loadPage,
  OVERVIEW,
  revealed,
  SEC,
  setUp,
  stubs,
  tearDown,
} from "./controller-stand-ins.ts";

// The cards make room for the warning line (localswim swimcoach #0088; UX-235): which changes of the
// line glide and which land at once, and a fit that lands while a glide runs. happy-dom lays nothing
// out, so the card area's top edge is a stand-in that follows the line; what a glide looks like in a
// real browser is acceptance/ui/cases/overview-warn-glide.ts's job.

const FADE_MS = 300;
const OFFLINE_AT_MS = 76 * SEC; // the first tick past 75 s without a good poll (UX-205)
const MINUTES_LATER_MS = 120 * SEC;
const AREA_TOP_PX = 52;
const AREA_PX = 700;
const LINE_PX = 78;
const realRect = Object.getOwnPropertyDescriptor(Element.prototype, "getBoundingClientRect");

/** How tall the stand-in area is, less the warning line; a test sets it to turn the iPad. */
let areaPx = AREA_PX;

/** Every element's box is the card area's: its top edge is LINE_PX lower while there is a line. */
function areaRect(): DOMRect {
  let line = 0;
  if ($("#warn").textContent !== "") {
    line = LINE_PX;
  }
  return new DOMRect(0, AREA_TOP_PX + line, 374, areaPx - line);
}

/** The element and the first keyframe of every call that moves something: fades left out. */
function glides(): [string, Keyframe | undefined][] {
  const out: [string, Keyframe | undefined][] = [];
  for (const [i, [frames]] of (stubs.animate.mock.calls as [Keyframe[]][]).entries()) {
    const el = stubs.animate.mock.contexts[i] as HTMLElement;
    if (frames[0]?.opacity === undefined) {
      out.push([el.id || el.className, frames[0]]);
    }
  }
  return out;
}

function setUpArea(): void {
  setUp();
  // Only whether it can register a property is asked; happy-dom's own CSS cannot say.
  vi.stubGlobal("CSS", {});
  areaPx = AREA_PX;
  Object.defineProperty(Element.prototype, "getBoundingClientRect", {
    value: areaRect,
    configurable: true,
  });
}

function tearDownArea(): void {
  Object.defineProperty(Element.prototype, "getBoundingClientRect", realRect ?? {});
  tearDown();
}

/** Loads a LIVE board whose polls then fail, up to the tick that turns the box OFFLINE. */
async function untilOffline(): Promise<void> {
  await loadPage(fresh(afternoon), new TypeError("Failed to fetch"));
  await revealed();
  await vi.advanceTimersByTimeAsync(OFFLINE_AT_MS - 50);
}

describe("the cards glide around the warning line (UX-235)", () => {
  beforeEach(setUpArea);
  afterEach(tearDownArea);

  it("eases the area down from its old top edge when the line comes, and uncovers the line", async () => {
    await untilOffline();
    expect(glides()).toEqual([]);
    await vi.advanceTimersByTimeAsync(FADE_MS);
    expect(health()).toEqual(["off", "OFFLINE", "off"]);
    expect(glides()).toEqual([
      ["pages", { marginTop: `${-LINE_PX}px` }],
      ["warn", { clipPath: `inset(0 0 ${LINE_PX}px 0)` }],
    ]);
  });

  it("eases the area up from its old top edge when the line goes", async () => {
    await loadPage(fresh(stale), fresh(stale));
    await revealed();
    const { showHealth } = await import("../../public/js/health.js");
    showHealth({ st: "live", label: "LIVE", age: 1, msg: "" });
    await vi.advanceTimersByTimeAsync(FADE_MS);
    expect(glides()).toEqual([["pages", { marginTop: `${LINE_PX}px` }]]);
  });

  it("glides nothing for a new duration in the line", async () => {
    await untilOffline();
    await vi.advanceTimersByTimeAsync(FADE_MS);
    const before = $("#warn").textContent;
    const count = glides().length;
    await vi.advanceTimersByTimeAsync(MINUTES_LATER_MS);
    expect($("#warn").textContent).not.toBe(before);
    expect(glides()).toHaveLength(count);
  });
});

describe("the cards landing at once around the warning line (UX-235, UX-190)", () => {
  beforeEach(setUpArea);
  afterEach(tearDownArea);

  it("glides nothing on a first render that is already STALE", async () => {
    await loadPage(fresh(stale));
    await revealed();
    expect($("#warn").textContent).not.toBe("");
    expect(glides()).toEqual([]);
  });

  it("glides nothing for a state that changes before the page is revealed", async () => {
    await loadPage(fresh(afternoon));
    document.documentElement.className = "loading";
    const { showHealth } = await import("../../public/js/health.js");
    showHealth({ st: "off", label: "OFFLINE", age: 100, msg: "Old." });
    expect($("#warn").textContent).toBe("Old.");
    expect(glides()).toEqual([]);
  });

  it("glides nothing under reduced motion, and fits the cards in the same step", async () => {
    stubs.reduceMotion = true;
    const seen = vi.fn();
    await loadWatched(() => seen($("#warn").textContent), []);
    const { showHealth } = await import("../../public/js/health.js");
    const { fitOverview } = await import("../../public/js/nav.js");
    $("#pages").style.marginTop = "0px"; // happy-dom reports no margin at all unless it is set
    fitOverview();
    seen.mockClear();
    showHealth({ st: "off", label: "OFFLINE", age: 100, msg: "Old." });
    expect(seen.mock.calls).toEqual([["Old."]]);
    // A new duration alone is only written.
    showHealth({ st: "off", label: "OFFLINE", age: 160, msg: "Older." });
    expect(seen).toHaveBeenCalledTimes(1);
    expect(glides()).toEqual([]);
  });

  it("glides nothing while the page is hidden", async () => {
    Object.defineProperty(document, "hidden", { value: true, configurable: true });
    try {
      await untilOffline();
      expect(health()).toEqual(["off", "OFFLINE", "off"]);
      expect(glides()).toEqual([]);
    } finally {
      Reflect.deleteProperty(document, "hidden");
    }
  });

  it("glides nothing while a project display is on screen, though the box still fades", async () => {
    await untilOffline();
    $("#pages").scrollLeft = 1; // happy-dom's displays are 0 px wide, so this is the second one
    await vi.advanceTimersByTimeAsync(FADE_MS);
    expect(health()).toEqual(["off", "OFFLINE", "off"]);
    expect(glides()).toEqual([]);
  });
});

/** Loads the page with fitCards watched: `seen` is handed the running glide's time at each fit. */
async function loadWatched(seen: (at: unknown) => void, running: { currentTime: number }[]) {
  vi.doMock(OVERVIEW, async (importOriginal) => ({
    ...(await importOriginal<typeof import("../../public/js/overview.js")>()),
    fitCards: (): void => seen(running[0]?.currentTime),
  }));
  await loadPage(fresh(afternoon));
  await revealed();
}

describe("a fit while the cards glide (UX-235)", () => {
  beforeEach(setUpArea);
  afterEach(tearDownArea);

  it("measures the page as it lands, then puts the glide and the scroll back where they were", async () => {
    const seen = vi.fn((_at: unknown) => {
      $("#pages .page").scrollTop = 0; // as a browser does when the list at rest is shorter
    });
    const running: { currentTime: number }[] = [];
    await loadWatched(seen, running);
    const effect = { getComputedTiming: () => ({ endTime: FADE_MS }) };
    stubs.animate.mockImplementation(() => {
      const motion = Object.assign(new EventTarget(), { currentTime: 100, effect });
      running.push(motion);
      return motion;
    });
    $("#pages").getAnimations = () => running as unknown as Animation[];
    const { refitAround, fitOverview } = await import("../../public/js/nav.js");
    refitAround(() => {
      $("#warn").textContent = "Old.";
    });
    expect(running[0]?.currentTime).toBe(100);
    seen.mockClear();
    $("#pages .page").scrollTop = 40;
    fitOverview();
    expect(seen.mock.calls).toEqual([[FADE_MS]]);
    expect(running[0]?.currentTime).toBe(100);
    expect($("#pages .page").scrollTop).toBe(40);
  });

  it("is skipped for a glide's own frames, and made for any other change of height", async () => {
    const seen = vi.fn();
    await loadWatched(seen, []);
    const { fitOverview, onAreaResized } = await import("../../public/js/nav.js");
    // At rest the margin is 0; happy-dom reports none at all unless it is set.
    $("#pages").style.marginTop = "0px";
    fitOverview();
    seen.mockClear();
    // A frame of a glide: the margin holds the area 20 px over its height at rest.
    $("#pages").style.marginTop = "-20px";
    areaPx = AREA_PX + 20;
    onAreaResized();
    expect(seen).not.toHaveBeenCalled();
    // The iPad turns in the same moment.
    areaPx = AREA_PX - 300;
    onAreaResized();
    expect(seen).toHaveBeenCalledTimes(1);
  });
});
