// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import afternoon from "../../contract/schemas/examples/state.afternoon.json" with { type: "json" };
import keyboard from "../../contract/schemas/examples/state.keyboard.json" with { type: "json" };
import { POLL_MS } from "../../public/js/format.js";
import { toView } from "../../public/js/state.js";
import {
  $,
  fireLoadingDone,
  fresh,
  health,
  installFonts,
  loadPage,
  OVERVIEW,
  revealed,
  SEC,
  sections,
  setUp,
  stubs,
  T0,
  tearDown,
  watchDocument,
} from "./controller-stand-ins.ts";

/** LIVE holds 75 s after the last good poll, and not a millisecond longer (UX-234, UX-205). */
const LIVE_UNTIL_MS = 75 * SEC;

// The controller (public/js/main.js and the modules it wires), loaded into the page shell with fetch
// and the font set stubbed: drawing, UX-110 on the whole document, late fonts, failed polls and
// sign-in failures. Cards arriving and the empty board are in arrive.test.ts.

describe("the controller draws the board", () => {
  beforeEach(setUp);
  afterEach(tearDown);

  it("polls the dated state path with no-store, a manual redirect and a timeout", async () => {
    await loadPage(fresh(afternoon));
    const options = { cache: "no-store", redirect: "manual", signal: expect.any(AbortSignal) };
    expect(fetch).toHaveBeenCalledWith("/api/2026-12-15/state", expect.objectContaining(options));
  });

  it("draws one section per card in the server's order, the dots, the title and LIVE", async () => {
    await loadPage(fresh(afternoon));
    expect(sections()).toEqual(["*all*", ...toView(afternoon).cards.map((c) => c.key)]);
    const dots = [...$("#dots").children].map((b) => b.className);
    expect(dots).toEqual(["on", "", "", "", "", "", ""]);
    expect(document.title).toBe("(1) swimcoach");
    expect(health()).toEqual(["live", "LIVE", "live"]);
  });

  it("reveals the page once, after the first poll", async () => {
    await loadPage(fresh(afternoon));
    await vi.advanceTimersByTimeAsync(50);
    expect(document.documentElement.classList.contains("loading")).toBe(false);
  });

  it("adds and removes sections as milestones come and go", async () => {
    await loadPage(fresh(afternoon), fresh(keyboard));
    await vi.advanceTimersByTimeAsync(POLL_MS);
    expect(sections()).toEqual(["*all*", ...toView(keyboard).cards.map((c) => c.key)]);
    expect(document.title).toBe("(2) swimcoach");
  });
});

describe("the controller on a steady board (UX-110)", () => {
  beforeEach(setUp);
  afterEach(tearDown);

  it("changes nothing anywhere in the document on a poll that brings the same board", async () => {
    await loadPage(fresh(afternoon));
    await revealed();
    const changes = watchDocument();
    await vi.advanceTimersByTimeAsync(POLL_MS);
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(changes()).toEqual([]);
  });

  it("restarts the LIVE dot's breath in phase through Web Animations, writing nothing", async () => {
    await loadPage(fresh(afternoon));
    const effect = { getComputedTiming: () => ({ duration: 2 * SEC }) };
    const breath = { currentTime: 14_700, playState: "running", play: vi.fn(), effect };
    Object.assign($("#health i"), { getAnimations: () => [breath] });
    await revealed();
    const changes = watchDocument();
    await vi.advanceTimersByTimeAsync(POLL_MS);
    expect([breath.currentTime, breath.play.mock.calls.length]).toEqual([700, 1]);
    expect(changes()).toEqual([]);
  });
});

describe("the controller when the font lands late (concept.md 3.4)", () => {
  beforeEach(setUp);
  afterEach(tearDown);

  it("fits the overview once more after the font, then a steady poll writes nothing", async () => {
    const fits = vi.fn();
    const bumps = vi.fn();
    vi.doMock(OVERVIEW, async (importOriginal) => {
      const real = await importOriginal<typeof import("../../public/js/overview.js")>();
      return {
        ...real,
        fitCards: (page: HTMLElement): void => {
          fits();
          real.fitCards(page);
        },
        fontsLoaded: (): void => {
          bumps();
          real.fontsLoaded();
        },
      };
    });
    installFonts("loading");
    await loadPage(fresh(afternoon));
    await revealed();
    expect([fits.mock.calls.length, bumps.mock.calls.length]).toEqual([1, 1]);
    fireLoadingDone();
    // Still loading: nothing new to fit for.
    expect([fits.mock.calls.length, bumps.mock.calls.length]).toEqual([1, 1]);
    stubs.fontFace.status = "loaded";
    fireLoadingDone();
    fireLoadingDone(); // a second event for the same load fits nothing more
    expect([fits.mock.calls.length, bumps.mock.calls.length]).toEqual([2, 2]);
    const changes = watchDocument();
    await vi.advanceTimersByTimeAsync(POLL_MS);
    // The steady poll fits again, from the cache: no new font state, no change.
    expect([fits.mock.calls.length, bumps.mock.calls.length]).toEqual([3, 2]);
    expect(changes()).toEqual([]);
  });
});

describe("the controller on failed polls", () => {
  beforeEach(setUp);
  afterEach(tearDown);

  it("turns OFFLINE 75 s after the last good poll, however many polls fail, never SIGN IN", async () => {
    await loadPage(fresh(afternoon), new TypeError("Failed to fetch"));
    await vi.advanceTimersByTimeAsync(LIVE_UNTIL_MS);
    expect(fetch).toHaveBeenCalledTimes(1 + LIVE_UNTIL_MS / POLL_MS);
    expect(health()).toEqual(["live", "LIVE", "live"]);
    await vi.advanceTimersByTimeAsync(5 * SEC);
    expect(health()).toEqual(["off", "OFFLINE", "off"]);
    expect($("#warn").textContent).toBe("Can't reach the board for 1m. Everything below is old.");
    expect([stubs.reload, stubs.reported].map((f) => f.mock.calls.length)).toEqual([0, 0]);
  });

  it("counts a body it cannot read as a failed poll, and says why in the console", async () => {
    await loadPage(fresh(afternoon), { now: "soon" });
    await vi.advanceTimersByTimeAsync(LIVE_UNTIL_MS + 5 * SEC);
    expect(health()).toEqual(["off", "OFFLINE", "off"]);
    expect(stubs.reported).toHaveBeenCalledWith(expect.any(TypeError));
  });
});

describe("the controller on a sign-in failure", () => {
  beforeEach(setUp);
  afterEach(tearDown);

  it.each(["redirect", 401, 403])("reloads once on %s", async (answer) => {
    await loadPage(answer);
    expect(stubs.reload).toHaveBeenCalledTimes(1);
    expect(Number(sessionStorage.getItem("swimcoach.authReloadAt"))).toBe(T0);
  });

  it("shows SIGN IN, not OFFLINE, when the reload is spent, and a tap reloads", async () => {
    sessionStorage.setItem("swimcoach.authReloadAt", String(T0 - 60 * SEC));
    await loadPage(fresh(afternoon), 401);
    await vi.advanceTimersByTimeAsync(LIVE_UNTIL_MS + 5 * SEC); // past OFFLINE's 75 s, still SIGN IN
    expect(stubs.reload).not.toHaveBeenCalled();
    expect(health()).toEqual(["off", "SIGN IN", "off"]);
    expect($("#warn").textContent).toBe("Signed out of the board. Tap here to sign in again.");
    $("#warn").click();
    expect(stubs.reload).toHaveBeenCalledTimes(1);
  });

  it("clears SIGN IN on the next good poll", async () => {
    sessionStorage.setItem("swimcoach.authReloadAt", String(T0));
    await loadPage(401, fresh(afternoon));
    expect($("#health b").textContent).toBe("SIGN IN");
    // The next poll lands; SIGN IN fades out for 0.3 s before LIVE is written (UX-183).
    await vi.advanceTimersByTimeAsync(POLL_MS + 300);
    expect([$("#health b").textContent, $("#warn").textContent]).toEqual(["LIVE", ""]);
  });
});

const AUTH_KEY = "swimcoach.authReloadAt";
const RETIRED_KEY = "swimcoach.retiredReloadAt";

/** Runs page time on to `ms` a second at a time, and returns every word the box showed. */
async function wordsUntil(ms: number): Promise<Set<string | null>> {
  const words = new Set<string | null>();
  while (Date.now() < T0 + ms) {
    // biome-ignore lint/performance/noAwaitInLoops: each second follows the one before it
    await vi.advanceTimersByTimeAsync(SEC);
    words.add($("#health b").textContent);
  }
  return words;
}

/** A storage call that fails, as a full or blocked storage does. */
function full(): never {
  throw new DOMException("No storage.", "QuotaExceededError");
}

describe("the controller on a retired API date (UX-236)", () => {
  beforeEach(setUp);
  afterEach(tearDown);

  it("reloads once on a 404, and records it apart from the sign-in reload", async () => {
    sessionStorage.setItem(AUTH_KEY, String(T0 - 60 * SEC)); // the sign-in reload is spent
    await loadPage(fresh(afternoon), 404);
    expect(stubs.reload).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(POLL_MS);
    expect(stubs.reload).toHaveBeenCalledTimes(1);
    const records = [RETIRED_KEY, AUTH_KEY].map((key) => Number(sessionStorage.getItem(key)));
    expect(records).toEqual([T0 + POLL_MS, T0 - 60 * SEC]);
  });

  it("reloads from SIGN IN too: a 404 means Access let the poll through", async () => {
    sessionStorage.setItem(AUTH_KEY, String(T0));
    await loadPage(401, 404);
    expect($("#health b").textContent).toBe("SIGN IN");
    await vi.advanceTimersByTimeAsync(POLL_MS);
    expect(stubs.reload).toHaveBeenCalledTimes(1);
  });

  it("leaves the sign-in failure its own reload", async () => {
    sessionStorage.setItem(RETIRED_KEY, String(T0 - 60 * SEC));
    await loadPage(401);
    expect(stubs.reload).toHaveBeenCalledTimes(1);
    expect(Number(sessionStorage.getItem(AUTH_KEY))).toBe(T0);
  });

  // The stand-in reload leaves the document running, as a real one does until the page unloads.
  it("does not reload again on a poll that lands before the page unloads", async () => {
    await loadPage(fresh(afternoon), 404);
    await vi.advanceTimersByTimeAsync(POLL_MS);
    document.dispatchEvent(new Event("visibilitychange"));
    await vi.advanceTimersByTimeAsync(POLL_MS);
    expect(vi.mocked(fetch).mock.calls.length).toBeGreaterThanOrEqual(4);
    expect(stubs.reload).toHaveBeenCalledTimes(1);
    expect(health()).toEqual(["live", "LIVE", "live"]);
  });
});

describe("the controller when a 404 cannot reload the page (UX-236)", () => {
  beforeEach(setUp);
  afterEach(tearDown);

  it("turns OFFLINE after 75 s of 404s once the reload is spent, never SIGN IN", async () => {
    sessionStorage.setItem(RETIRED_KEY, String(T0));
    await loadPage(fresh(afternoon), 404);
    expect(await wordsUntil(LIVE_UNTIL_MS)).toEqual(new Set(["LIVE"]));
    expect(await wordsUntil(5 * 60 * SEC - SEC)).toEqual(new Set(["LIVE", "OFFLINE"]));
    expect(health()).toEqual(["off", "OFFLINE", "off"]);
    expect(stubs.reload).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(SEC + POLL_MS); // five minutes on, one more
    expect(stubs.reload).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["cannot be read", { getItem: full, setItem: vi.fn() }],
    ["cannot be written", { getItem: (): null => null, setItem: full }],
  ])(
    "never reloads on a 404 when session storage %s: it is a failed poll",
    async (_label, storage) => {
      vi.stubGlobal("sessionStorage", storage);
      await loadPage(fresh(afternoon), 404);
      expect(await wordsUntil(LIVE_UNTIL_MS)).toEqual(new Set(["LIVE"]));
      await vi.advanceTimersByTimeAsync(5 * SEC);
      expect(health()).toEqual(["off", "OFFLINE", "off"]);
      expect([stubs.reload, stubs.reported].map((f) => f.mock.calls.length)).toEqual([0, 0]);
    },
  );

  it("reloads once, not in a loop, after the clock moved back past the record", async () => {
    sessionStorage.setItem(RETIRED_KEY, String(T0 + 60 * 60 * SEC));
    await loadPage(404);
    expect(stubs.reload).toHaveBeenCalledTimes(1);
    expect(Number(sessionStorage.getItem(RETIRED_KEY))).toBe(T0);
    await vi.advanceTimersByTimeAsync(4 * POLL_MS);
    expect(stubs.reload).toHaveBeenCalledTimes(1);
  });

  it("leaves a showing SIGN IN as it is once the reload is spent", async () => {
    sessionStorage.setItem(AUTH_KEY, String(T0));
    sessionStorage.setItem(RETIRED_KEY, String(T0));
    await loadPage(401, 404);
    await vi.advanceTimersByTimeAsync(4 * POLL_MS);
    expect(health()).toEqual(["off", "SIGN IN", "off"]);
    expect(stubs.reload).not.toHaveBeenCalled();
  });

  it.each([400, 405, 410, 500, 502, 503])("does not reload on %i", async (status) => {
    await loadPage(fresh(afternoon), status);
    await vi.advanceTimersByTimeAsync(2 * POLL_MS);
    expect(stubs.reload).not.toHaveBeenCalled();
    expect(sessionStorage.getItem(RETIRED_KEY)).toBeNull();
  });
});
