// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from "vitest";

// Alerts on by default (public/js/alerts.js; localswim #0075; UX-222 to UX-224), against a stand-in
// audio system: whether a real iPad plays the chime after a tap is a manual check on the iPad.

import {
  BELL_WAIT_MS,
  FakeAudio,
  grant,
  interrupt,
  resetStage,
  stage,
} from "./alerts-stand-ins.ts";

type Alerts = typeof import("../../public/js/alerts.js");

function view(asks: string[], level = "red"): Parameters<Alerts["alertOnNewAsk"]>[0] {
  const cards = asks.map((needsMe, i) => ({ key: `k${i}`, level, needsMe }));
  return { cards } as unknown as Parameters<Alerts["alertOnNewAsk"]>[0];
}

function bell(): HTMLElement {
  const snd = document.querySelector<HTMLElement>("#snd");
  if (snd === null) {
    throw new Error("No bell.");
  }
  return snd;
}

async function load(): Promise<Alerts> {
  vi.resetModules();
  return await import("../../public/js/alerts.js");
}

/** Turns alerts off as Terry would: one tap to bring sound to life, then the bell's tap. */
function turnOff(alerts: Alerts): void {
  alerts.unlockSound();
  alerts.onBell();
}

/** A real tap on the target, as the page's listener sees it: a trusted event. */
function tapOn(target: Element, alerts: Alerts, isTrusted = true): void {
  alerts.onGesture({ isTrusted, target } as unknown as Event);
}

beforeEach(() => {
  resetStage();
  vi.spyOn(performance, "now").mockImplementation(() => stage.clock);
  vi.stubGlobal("AudioContext", FakeAudio);
  vi.stubGlobal("reportError", vi.fn());
  document.body.innerHTML = '<button id="snd" type="button" aria-label="Alerts off"></button>';
});

describe("alerts start on (UX-222)", () => {
  it("draws the on bell at start-up, with no tap", async () => {
    const alerts = await load();
    alerts.paintBell();
    expect(bell().classList.contains("on")).toBe(true);
    expect(bell().innerHTML).not.toContain("M3 3l18 18");
    expect(stage.made.length).toBe(0);
  });

  it("a new ask alerts before any tap, so the caller jumps to the overview", async () => {
    const alerts = await load();
    expect(alerts.alertOnNewAsk(view([]))).toBe(false);
    expect(alerts.alertOnNewAsk(view(["Choose a database"]))).toBe(true);
    expect(stage.made.length).toBe(0);
  });

  it("a finished milestone's ask never alerts, and is a new one once it is taken up again (UX-280)", async () => {
    const alerts = await load();
    const ask = ["Choose a database"];
    expect(alerts.alertOnNewAsk(view([]))).toBe(false);
    expect(alerts.alertOnNewAsk(view(ask, "done"))).toBe(false);
    expect(alerts.alertOnNewAsk(view(ask))).toBe(true);
    expect(alerts.alertOnNewAsk(view(ask, "done"))).toBe(false);
    expect(alerts.alertOnNewAsk(view(ask))).toBe(true);
  });

  it("the live bell's tap turns alerts off, and then a new ask does not alert", async () => {
    const alerts = await load();
    alerts.paintBell();
    turnOff(alerts);
    expect(bell().classList.contains("on")).toBe(false);
    expect(bell().getAttribute("aria-label")).toBe("Alerts off");
    alerts.alertOnNewAsk(view([]));
    expect(alerts.alertOnNewAsk(view(["Choose a database"]))).toBe(false);
  });
});

describe("the first tap anywhere unlocks sound (UX-223)", () => {
  it("makes one audio system and a later ask plays two tones", async () => {
    const alerts = await load();
    alerts.paintBell();
    alerts.unlockSound();
    alerts.unlockSound();
    expect(stage.made.length).toBe(1);
    alerts.alertOnNewAsk(view([]));
    expect(alerts.alertOnNewAsk(view(["Choose a database"]))).toBe(true);
    expect(stage.tones).toBe(2);
  });

  it("asks for nothing while alerts are off", async () => {
    const alerts = await load();
    alerts.paintBell();
    turnOff(alerts);
    const before = stage.made.length;
    alerts.unlockSound();
    expect(stage.made.length).toBe(before);
  });

  it("a real tap anywhere but the bell asks for sound; a scripted one does not, and the bell's tap is left to the bell", async () => {
    const alerts = await load();
    alerts.paintBell();
    tapOn(bell(), alerts);
    expect(stage.made.length).toBe(0);
    tapOn(document.body, alerts, false);
    expect(stage.made.length).toBe(0);
    tapOn(document.body, alerts);
    expect(stage.made.length).toBe(1);
  });

  it("does nothing, and raises nothing, in a browser with no audio system", async () => {
    vi.stubGlobal("AudioContext", undefined);
    const alerts = await load();
    alerts.paintBell();
    expect(() => alerts.unlockSound()).not.toThrow();
    expect(bell().classList.contains("wait")).toBe(true);
  });
});

describe("the bell is dimmed until sound is live (UX-224)", () => {
  it("is on and waiting before the tap, and on at full strength after it", async () => {
    const alerts = await load();
    alerts.paintBell();
    expect(bell().classList.contains("wait")).toBe(true);
    expect(bell().getAttribute("aria-label")).toBe("Alerts on, tap anywhere for sound");
    alerts.unlockSound();
    await Promise.resolve();
    expect(bell().classList.contains("wait")).toBe(false);
    expect(bell().classList.contains("on")).toBe(true);
    expect(bell().getAttribute("aria-label")).toBe("Alerts on");
  });

  it("dims again when the audio system stops, and the next tap brings it back", async () => {
    const alerts = await load();
    alerts.paintBell();
    alerts.unlockSound();
    await Promise.resolve();
    interrupt(stage.made[0]);
    expect(bell().classList.contains("wait")).toBe(true);
    alerts.unlockSound();
    await Promise.resolve();
    expect(bell().classList.contains("wait")).toBe(false);
  });

  it("an unchanged bell is not redrawn", async () => {
    const alerts = await load();
    alerts.paintBell();
    const drawn = bell().firstChild;
    alerts.paintBell();
    expect(bell().firstChild).toBe(drawn);
  });
});

describe("the bell's own tap (UX-224)", () => {
  it("a first tap on the dimmed bell takes it to on, not off, and chimes", async () => {
    const alerts = await load();
    alerts.paintBell();
    alerts.onBell();
    await Promise.resolve();
    expect(bell().classList.contains("on")).toBe(true);
    expect(bell().classList.contains("wait")).toBe(false);
    expect(bell().getAttribute("aria-label")).toBe("Alerts on");
    expect(stage.tones).toBe(2);
    alerts.onBell();
    expect(bell().getAttribute("aria-label")).toBe("Alerts off");
  });

  it("the dimmed bell comes to full only when the browser grants sound, as on a real iPad", async () => {
    stage.resumes = "later";
    const alerts = await load();
    alerts.paintBell();
    alerts.onBell();
    expect(bell().classList.contains("wait")).toBe(true);
    expect(bell().getAttribute("aria-label")).toBe("Alerts on, tap anywhere for sound");
    grant(stage.made[0]);
    expect(bell().classList.contains("wait")).toBe(false);
    expect(bell().getAttribute("aria-label")).toBe("Alerts on");
    alerts.onBell();
    expect(bell().getAttribute("aria-label")).toBe("Alerts off");
  });

  it("a bell that dims again after going live gets a fresh first tap: on, not off", async () => {
    stage.resumes = "later";
    const alerts = await load();
    alerts.paintBell();
    alerts.onBell();
    grant(stage.made[0]);
    expect(bell().getAttribute("aria-label")).toBe("Alerts on");
    stage.clock += BELL_WAIT_MS;
    interrupt(stage.made[0]);
    expect(bell().classList.contains("wait")).toBe(true);
    alerts.onBell();
    expect(bell().getAttribute("aria-label")).toBe("Alerts on, tap anywhere for sound");
    grant(stage.made[0]);
    expect(bell().getAttribute("aria-label")).toBe("Alerts on");
  });
});

describe("off is always within reach (UX-224)", () => {
  it("a bell still dimmed 1.5 s after its tap turns off on the next tap", async () => {
    stage.resumes = "never";
    const alerts = await load();
    alerts.paintBell();
    alerts.onBell();
    expect(bell().getAttribute("aria-label")).toBe("Alerts on, tap anywhere for sound");
    stage.clock += BELL_WAIT_MS;
    alerts.onBell();
    expect(bell().getAttribute("aria-label")).toBe("Alerts off");
  });

  it("a second tap sooner than that only asks again: alerts stay on, and the grant lands on", async () => {
    stage.resumes = "later";
    const alerts = await load();
    alerts.paintBell();
    alerts.onBell();
    stage.clock += BELL_WAIT_MS - 1;
    alerts.onBell();
    expect(bell().getAttribute("aria-label")).toBe("Alerts on, tap anywhere for sound");
    expect(stage.tones).toBe(2);
    grant(stage.made[0]);
    expect(bell().getAttribute("aria-label")).toBe("Alerts on");
  });

  it("with no audio system at all, the bell still turns off, and back on, and off again", async () => {
    vi.stubGlobal("AudioContext", undefined);
    const alerts = await load();
    alerts.paintBell();
    alerts.onBell();
    expect(bell().classList.contains("on")).toBe(true);
    stage.clock += BELL_WAIT_MS;
    alerts.onBell();
    expect(bell().getAttribute("aria-label")).toBe("Alerts off");
    alerts.onBell();
    expect(bell().classList.contains("on")).toBe(true);
    stage.clock += BELL_WAIT_MS;
    alerts.onBell();
    expect(bell().getAttribute("aria-label")).toBe("Alerts off");
  });

  it("off is never dimmed", async () => {
    const alerts = await load();
    alerts.paintBell();
    turnOff(alerts);
    expect(bell().classList.contains("wait")).toBe(false);
  });
});
