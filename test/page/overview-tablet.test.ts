import { afterEach, describe, expect, it, vi } from "vitest";
import { renderOverview } from "../../public/js/overview.js";
import type { CardView } from "../../public/js/view.js";
import { fakeCards, fakePage, installDom, run } from "./fit-stand-ins.ts";
import { card, keyOf, view } from "./overview-stand-ins.ts";

// The tablet's 4/8 slot grid (public/js/overview.js and device.js; localswim #0069; UX-214) against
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

describe("renderOverview on a tablet: the half class follows the 4/8 grid (UX-214)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("has no half class up to four slots, and half from five", () => {
    installDom(true);
    expect(gridClass(plain(1))).toBe("cards");
    expect(gridClass(plain(4))).toBe("cards");
    expect(gridClass(plain(5))).toBe("cards half");
    expect(gridClass(plain(9))).toBe("cards half");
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

describe("fitCards on a tablet: the 4/8 slot grid (UX-214)", () => {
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

  it("uses eight half slots from five cards: an eighth of the screen each", () => {
    installDom(true);
    const cards = fakeCards(5);
    run(fakePage(800, cards));
    expect(cards.props["--slot"]).toBe("91.25px");
    expect(cards.classes.has("half")).toBe(true);
  });

  it("fits eight half slots in 738 px, and never goes below the content minimums", () => {
    // 8 x 83.5 + 7 x 10 = 738 px: eight half slots fit at exactly their minimum.
    installDom(true);
    const eight = fakeCards(8);
    run(fakePage(738, eight));
    expect(eight.props["--slot"]).toBe("83.50px");
    const nine = fakeCards(9);
    run(fakePage(100, nine));
    expect(nine.props["--slot"]).toBe("83.50px");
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
