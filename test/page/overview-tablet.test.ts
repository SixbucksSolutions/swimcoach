import { afterEach, describe, expect, it, vi } from "vitest";
import { renderOverview } from "../../public/js/overview.js";
import type { CardView } from "../../public/js/view.js";
import { fakeCards, fakePage, installDom, run } from "./fit-stand-ins.ts";
import { card, keyOf, view } from "./overview-stand-ins.ts";

// The tablet's 4/9 slot grid (public/js/overview.js and device.js; localswim #0069, #0073; UX-219) against
// the phone's 3/6 (UX-141). The tablet mark on <html> is a stand-in here; device.test.ts proves the
// page sets it.

const GRID = /<div class="(?<cls>cards[a-z ]*)"/u;

/** n ordinary green cards. */
function plain(n: number): CardView[] {
  return Array.from({ length: n }, (_unused, i) => card({ key: keyOf(`p${i}`), title: `p${i}` }));
}

/** A red card that needs Terry. */
function red(name: string): CardView {
  return card({
    key: keyOf(name),
    title: name,
    level: "red",
    reason: "needs_terry",
    why: "Fix it",
    needsMe: "Fix it",
  });
}

/** The class on the grid element for these cards. */
function gridClass(cards: CardView[]): string {
  return GRID.exec(renderOverview(view(cards)))?.groups?.cls ?? "";
}

describe("renderOverview on a tablet: the half class follows the 4/9 grid (UX-219)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("has no half class up to four slots, and half from five", () => {
    installDom(true);
    expect(gridClass(plain(1))).toBe("cards");
    expect(gridClass(plain(4))).toBe("cards");
    expect(gridClass(plain(5))).toBe("cards half");
    expect(gridClass(plain(10))).toBe("cards half");
  });

  it("counts GO TO KEYBOARD as one slot toward the five-slot threshold", () => {
    installDom(true);
    expect(gridClass([red("r"), ...plain(3)])).toBe("cards");
    expect(gridClass([red("r"), ...plain(4)])).toBe("cards half");
  });

  it("keeps the phone's 3/6 grid on the phone", () => {
    installDom(false);
    expect(gridClass(plain(3))).toBe("cards");
    expect(gridClass(plain(4))).toBe("cards half");
  });
});

describe("fitCards on a tablet: the 4/9 slot grid (UX-219)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("uses four full slots up to four cards: a quarter of the screen each", () => {
    installDom(true);
    const cards = fakeCards(4);
    run(fakePage(800, cards));
    expect(cards.props["--slot"]).toBe("192.50px");
    expect(cards.classes.has("half")).toBe(false);
  });

  it("uses nine half slots from five cards: a ninth of the screen each", () => {
    installDom(true);
    const cards = fakeCards(5);
    run(fakePage(890, cards));
    expect(cards.props["--slot"]).toBe("90.00px");
    expect(cards.classes.has("half")).toBe(true);
  });

  it("fits nine half slots in 831.5 px, and never goes below the content minimums", () => {
    // 9 x 83.5 + 8 x 10 = 831.5 px: nine half slots fit at exactly their minimum.
    installDom(true);
    const nine = fakeCards(9);
    run(fakePage(831.5, nine));
    expect(nine.props["--slot"]).toBe("83.50px");
    const ten = fakeCards(10);
    run(fakePage(100, ten));
    expect(ten.props["--slot"]).toBe("83.50px");
    const one = fakeCards(1);
    run(fakePage(100, one));
    expect(one.props["--slot"]).toBe("101.70px");
  });

  it("keeps the phone's 3/6 grid on the phone: four cards are half slots, a sixth each", () => {
    installDom(false);
    const cards = fakeCards(4);
    run(fakePage(800, cards));
    expect(cards.props["--slot"]).toBe("125.00px");
    expect(cards.classes.has("half")).toBe(true);
  });
});
