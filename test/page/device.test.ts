import { afterEach, describe, expect, it, vi } from "vitest";
import {
  isTablet,
  markTablet,
  onTablet,
  slotGrid,
  TABLET_CLASS,
  tabletViewport,
} from "../../public/js/device.js";

// Which device the page is on (public/js/device.js; localswim #0069, #0073; UX-220, UX-216), against a
// stand-in window and document. Whether a real iPad honors the viewport is the browser suite's and
// Terry's check.

const PHONE_META = "width=device-width, initial-scale=1, viewport-fit=cover";
// biome-ignore lint/security/noSecrets: a CSS selector, not a secret.
const VIEWPORT_META = 'meta[name="viewport"]';

/** A window with a coarse or fine pointer and a screen of the given size. */
function fakeWindow(coarse: boolean, width: number, height: number) {
  return {
    matchMedia: (query: string) => ({ matches: query === "(pointer: coarse)" && coarse }),
    screen: { width, height },
  };
}

/** A document with a viewport meta and a class list on <html>. */
function fakeDocument() {
  const classes = new Set<string>();
  const meta = { content: PHONE_META };
  const doc = {
    documentElement: {
      classList: {
        add: (c: string): void => {
          classes.add(c);
        },
        contains: (c: string): boolean => classes.has(c),
      },
    },
    querySelector: (selector: string) => {
      if (selector !== VIEWPORT_META) {
        return null;
      }
      return {
        setAttribute: (_name: string, value: string): void => {
          meta.content = value;
        },
      };
    },
  };
  return { doc, classes, meta };
}

describe("the page tells a tablet from a phone and a laptop (UX-216)", () => {
  it("calls the iPad Air a tablet, in portrait and in landscape", () => {
    expect(isTablet(fakeWindow(true, 820, 1180))).toBe(true);
    expect(isTablet(fakeWindow(true, 1180, 820))).toBe(true);
  });

  it("does not call the phone a tablet: its screen is narrower than 760", () => {
    expect(isTablet(fakeWindow(true, 402, 874))).toBe(false);
    expect(isTablet(fakeWindow(true, 759, 1180))).toBe(false);
    expect(isTablet(fakeWindow(true, 760, 1180))).toBe(true);
  });

  it("does not call a laptop a tablet: its pointer is fine", () => {
    expect(isTablet(fakeWindow(false, 1280, 800))).toBe(false);
    expect(isTablet(fakeWindow(false, 820, 1180))).toBe(false);
  });
});

describe("on a tablet the page lays itself out at the screen's shorter side over 1.09 (UX-220)", () => {
  it("lays the iPad Air out at 752 CSS px at about 1.09, keeping viewport-fit=cover", () => {
    expect(tabletViewport({ width: 820, height: 1180 })).toBe(
      "width=752, initial-scale=1.090426, viewport-fit=cover",
    );
  });

  it("keeps the same width turned sideways", () => {
    expect(tabletViewport({ width: 1180, height: 820 })).toBe(
      "width=752, initial-scale=1.090426, viewport-fit=cover",
    );
  });

  it("fills the width exactly whatever the side", () => {
    // 1032 / 1.09 = 946.8, which rounds to 947, shown at 1032 / 947; 834 / 1.09 = 765.1, so 765.
    expect(tabletViewport({ width: 1032, height: 1376 })).toBe(
      "width=947, initial-scale=1.089757, viewport-fit=cover",
    );
    expect(tabletViewport({ width: 834, height: 1210 })).toBe(
      "width=765, initial-scale=1.090196, viewport-fit=cover",
    );
  });
});

describe("the page marks a tablet once, at start-up (UX-220, UX-216)", () => {
  it("marks the iPad and rewrites its viewport meta", () => {
    const { doc, classes, meta } = fakeDocument();
    expect(markTablet(fakeWindow(true, 820, 1180), doc as unknown as Document)).toBe(true);
    expect([...classes]).toEqual([TABLET_CLASS]);
    expect(meta.content).toBe("width=752, initial-scale=1.090426, viewport-fit=cover");
  });

  it("leaves the phone and the laptop unmarked, with the phone's viewport", () => {
    for (const win of [fakeWindow(true, 402, 874), fakeWindow(false, 1280, 800)]) {
      const { doc, classes, meta } = fakeDocument();
      expect(markTablet(win, doc as unknown as Document)).toBe(false);
      expect(classes.size).toBe(0);
      expect(meta.content).toBe(PHONE_META);
    }
  });
});

describe("the overview's grid follows the mark: 4/9 on a tablet, 3/6 on the phone (UX-219)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("is 3/6 with no document, as in plain Node", () => {
    expect(onTablet()).toBe(false);
    expect(slotGrid()).toEqual({ full: 3, half: 6 });
  });

  it("is 3/6 on an unmarked page and 4/9 on a marked one", () => {
    const { doc } = fakeDocument();
    vi.stubGlobal("document", doc);
    expect(slotGrid()).toEqual({ full: 3, half: 6 });
    markTablet(fakeWindow(true, 820, 1180), doc as unknown as Document);
    expect(onTablet()).toBe(true);
    expect(slotGrid()).toEqual({ full: 4, half: 9 });
  });
});
