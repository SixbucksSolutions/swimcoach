import { afterEach, describe, expect, it, vi } from "vitest";
import { IDLE_MS } from "../../public/js/wakelock.js";
import { stage } from "./wakelock-stand-ins.ts";

// No 30-minute cap on the tablet (public/js/wakelock.js; localswim #0069; UX-217): the iPad Air's LCD
// cannot burn in, so the page keeps the screen on for as long as it is in view. The phone keeps
// UX-213's cap; wakelock-idle.test.ts proves it, and the last case here proves it again beside the
// tablet's.

const HOUR = 60 * 60 * 1000;

describe("on a tablet the page keeps the screen on with no 30-minute cap (UX-217)", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("holds the lock for hours untouched and never asks again", async () => {
    vi.useFakeTimers();
    const s = stage();
    s.start({ tablet: true });
    await vi.advanceTimersByTimeAsync(12 * HOUR);
    expect(s.locks[0]?.released).toBe(false);
    expect(s.request).toHaveBeenCalledTimes(1);
  });

  it("still lets go while hidden and takes the lock again on its return to view", async () => {
    vi.useFakeTimers();
    const s = stage();
    s.start({ tablet: true });
    await vi.advanceTimersByTimeAsync(0);
    s.show("hidden");
    s.dropLocks();
    await vi.advanceTimersByTimeAsync(2 * HOUR);
    s.show("visible");
    await vi.advanceTimersByTimeAsync(2 * HOUR);
    expect(s.request).toHaveBeenCalledTimes(2);
    expect(s.locks[1]?.released).toBe(false);
  });

  it("keeps the 30-minute cap on the phone", async () => {
    vi.useFakeTimers();
    const s = stage();
    s.start({ tablet: false });
    await vi.advanceTimersByTimeAsync(IDLE_MS);
    expect(s.locks[0]?.released).toBe(true);
  });
});
