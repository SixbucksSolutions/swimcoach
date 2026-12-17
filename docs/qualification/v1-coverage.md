# V1 coverage audit: what V2's builders could not learn

RFC 2119 keywords; the capitals are load-bearing. Audit of 2026-12-16 at commit `566aefb`, for story
E0.10-T01-S02 (localswim #0091).

V2 is a cleanroom rebuild of V1 (`docs/concept.md` section 14). Its builders get the contract, the
schemas and fixtures, the UX ledger, the acceptance suites, `docs/concept.md`, `docs/brand.md` and the
running V1. They do not get `src/`, `public/`, `cli/` or `test/`. This audit lists what V1 does that
those documents do not say, do not check, or say wrongly. Turn T03 is planned from it.

- **Section 1** ranks everything that needs action. Read this one if you read only one.
- **Sections 2 to 4** give the detail: written nowhere (A), written but not checked (B), written wrong (C).
- **Section 5** lists defects in V1 (D). **Section 6** lists what needs nothing.
- **Section 7** maps each behavior to its check. **Section 8** says how the audit was done and what it
  did not cover.

In this document "the spec" means `docs/concept.md`, `docs/brand.md`, `contract/README.md`,
`contract/api.md`, `contract/cli.md`, `contract/ux-ledger.md`, `contract/fixtures/README.md` and the two
schemas. `acceptance/` is searched separately, because a builder can read it too. Something only a case
asserts is known to V2, but no document states it as a requirement.

## 1. What T03 should take, in rank order

"Who" is who would notice V2 getting it wrong.

| Rank | Finding | Who | V2 needs |
| --- | --- | --- | --- |
| 1 | [A1](#a1) The UI suite finds everything by V1's own ids, class names, tag names and animation calls, and no document lists them. A correct V2 fails the suite | Everyone | MUST be written down, or the suite changed |
| 2 | [B1](#b1) The CLI has no black-box check at all: every CLI row of coverage.md rests on V1's own tests or on nothing | Reporting agents | MUST be checked |
| 3 | [B7](#b7) Nothing proves that a real report reaches the real page | Everyone | MUST be checked |
| 4 | [C1](#c1) `docs/concept.md` sections 3 to 8 and 10 still state superseded rules, and parts of the prototype, as current: the card-state table, the 10-second poll, slot and type sizes, storage, hosting, sign-in | Terry, builders | MUST be corrected before a builder reads it |
| 5 | [A2](#a2) What counts as a new ask, and that asks already open when the page loads are silent | Terry | MUST be written and checked |
| 6 | [A3](#a3) Chance on time never reads below 1% or above 99% | Terry | MUST be written and checked |
| 7 | [A4](#a4) The RTR chart's scale, its cap at 3 and its end label | Terry | MUST be written and checked |
| 8 | [A5](#a5) One swipe moves one display however hard, and taps scroll smoothly | Terry | MUST be written; checked on the device |
| 9 | [A17](#a17) A slow or failed first poll still shows the page, within 3 s, with the waiting box and no cards | Terry | MUST be written and checked |
| 10 | [A6](#a6) The page's words that no document states: both warning lines, the tile words, both flags | Terry | MUST be written; mostly checked already |
| 11 | [A7](#a7) The project display's sizes, spacing and weights | Terry | MUST be written; a render comparison is the cheap check |
| 12 | [A8](#a8) Colors of the warning line and the two flags, which brand.md leaves "beside their rules" in code | Terry | MUST be written and checked |
| 13 | [A9](#a9) The chime's pitches and timing | Terry | MUST be written; pitches checked |
| 14 | [B2](#b2) `over_budget`, `stalled` and the `up` bin are never produced through the server, and the call cutoffs are only loosely held | Terry, agents | MUST be checked |
| 15 | [B3](#b3) The wake lock: on, 30 minutes on the phone, no limit on the iPad | Terry | MUST be checked |
| 16 | [A10](#a10) How far the LIVE dot and GO TO KEYBOARD breathe | Terry | MUST be written; SHOULD be checked |
| 17 | [A11](#a11) One malformed milestone fails the whole poll, so the board goes OFFLINE | Terry | MUST be written and checked |
| 18 | [B4](#b4) Page timing: the 8 s time-out, no overlapping polls, the poll on return to view | Terry | MUST be checked |
| 19 | [C2](#c2) The contract disagrees with itself on red, on `sample: none` and on stored events | Agents | MUST be corrected |
| 20 | [B5](#b5) Ledger rows only partly proved: the bell's way out, a redirect at sign-in, a card that leaves by going done or red, and others | Terry | SHOULD be checked |
| 21 | [A12](#a12) The CLI's output words, and what it accepts as a `url` | Agents | SHOULD be written |
| 22 | [A13](#a13) The rest of the overview's look: radii, padding, weights, dots, empty state | Terry | SHOULD be written |
| 23 | [A14](#a14) The Worker's checks on the Access token beyond signature, `aud` and `exp` | Security | MUST be written; checked by V2's own tests |
| 24 | [A15](#a15) The tab title's "(N)" and the arrow keys | Terry, on the laptop | SHOULD be written and checked |
| 25 | [A16](#a16) The page's other files, the manifest, and their caching | Terry, rarely | SHOULD be written |
| 26 | [C3](#c3) Smaller contradictions in brand.md, the ledger and the fixtures README | Builders | SHOULD be corrected |
| 27 | [B6](#b6) Small server gaps: `GET /`, the message's capital, thinning of a long milestone | Rarely anyone | MAY be checked |

**Turn T02 already takes three of these** (`docs/handoff-architect.md`): #0092 is B1, #0093 is B7, and #0094 is B2 except its
15% gate and its cutoffs.
B1, B2 and B7 are also the gaps of 2026-11-14 that section 4 of [`README.md`](README.md) says V2 MUST close and that are still
open; its gap V, six half slots under the warning line, is closed (overview-warn.ts).

Section 5 needs decisions too: a V2 built "as V1 does" would copy defects [D1](#d1) to [D5](#d5) unless the spec says
otherwise.

## 2. Written nowhere (A)

Every search was case-insensitive over the spec and, separately, over `acceptance/` without
`node_modules`. Two controls proved the search works: `overscroll|scroll-snap` finds concept.md line 868,
and `2 s ease-in-out` finds UX-071 and UX-211.

### A1
**The names the UI suite uses to find things.** `acceptance/README.md` says V2 runs the suite unchanged. It can
only pass if V2 uses V1's element ids, class names, structure and animation method:

- **Ids:** `#phone`, `#brand`, `#health` (holding `i`, `b`, `span`), `#snd` (holding an SVG whose `path` count is 2
  when on and 3 when off), `#warn`, `#pages`, `#dots`.
- **Overview:** `header h1 .word span`; `#pages > section.page`, the first being the overview; `.cards`, with
  `.half` in half slots; `.pc` with `.kbd`, `.green`, `.yellow`, `.gray`; in a card `.nm b` (title), `.nm span`
  (blurb), `.rt`, `.pivot`, `svg.hand` with `aria-label` "Sharp up", "Up", "Flat", "Down" or "Sharp down";
  `.donebar`, `.doneline`, `.empty`; the custom property `--slot`.
- **Dots and a departed display:** `#dots button i`, `#dots button.gone`, `.page.departed`, `.gone-note button`.
- **Project display:** `h2`, `h4`, `.back`, `.hero .big`, `.hero .lab b`, `.flag.me`, `.flag.st`,
  `.chart polyline`, `.chart line`, `.chart span.one`, `.xax span`, `.tiles .tile` with `small`, `b`, `span`,
  `.meter label`, `.meter .bar`, `.bar.t`, `.meter .cap`, `.lanes li .lt` with `i`, `b`, `span`, `.lbar i`,
  `.stack i`, `.foot`.
- **Document:** `html.loading` until the reveal, `html.tablet` on the iPad, the viewport meta, and the
  palette's custom-property names, because `token()` reads `var(--ok)` and the others from the page.
- **Platform:** moves go through `Element.prototype.animate`, which the cases record; breaths are CSS
  animations of 2000 ms by 40; polls are read with `Response.prototype.json`.

V1: `public/index.html`, `public/js/overview.js`, `nav.js`, `project.js`, `motion.js`. Searched
`selector|class name|DOM`, `#phone|#pages|section\.page|\.pc\b`: four passing mentions in the ledger, no rule.
`acceptance/README.md` has no line matching `select|#health|class|DOM`. If V2 misses it, every UI case fails on a
page Terry would accept. T03 has two ways out: a "page hooks" section in the contract, or a
suite that looks things up through one adapter file that V2 supplies.

**Closed on 2026-12-17** by localswim #0097: [`contract/page-hooks.md`](../../contract/page-hooks.md) lists the
names and mechanisms today's cases need, and the selftest in `acceptance/ui/selftest/` fails on a name that is not there.

### A2
**What a new ask is** (`public/js/alerts.js:169-187`).

- An ask is the pair of card and ask words. The page alerts when a poll holds a pair the previous poll did
  not. So changed words on the same card alert again, and so does "1 ticket in Needs Terry" becoming "2 tickets
  in Needs Terry". An ask that goes and comes back alerts again.
- The first poll after a load never alerts. Asks already open then are silent, also after the page reloads
  itself (UX-154, UX-236).
- The set is kept up to date while alerts are off, so turning them on does not alert for old asks.
- However many asks are new in one poll, there is one chime and one jump.

Searched `new needs-you|needs-you item`, `card key|same ask|changed ask`, `alerts? again|chimes? again`,
`already (open|there|waiting)`, `first (render|poll)`: the spec says only "a new needs-you item". Every alert case
goes from no ask to one ask, so none would notice. If V2 keys on the card alone, Terry misses a second
ask on a card that is already red; if it alerts on load, it chimes every time he opens the page.

**Closed on 2026-12-17** by localswim #0095: UX-237 to UX-239, each with a case in `overview-asks.ts`. The rows speak of a
milestone that asks for Terry now, so they hold with D1's fix.

### A3
**Chance on time is shown between 1% and 99%** (`public/js/project.js:150`): the percent is rounded, then held to
1 to 99. Measured: a chance of 1 shows "99%", and 0.0004 shows "1%". Searched `99%|1%`, `clamp`,
`certain|never 100`: only values in the fixture table. "A projection tile gives the chance on time, with how
many landed lately and how many are to go" (project-sections.ts) asserts 88% and 38%, so V2 could show 100% and
pass. The API does return 1 and 0 (API-107, API-110).

**Closed on 2026-12-17** by localswim #0095: UX-240, with a case in `project-chart.ts`.

### A4
**The RTR chart** (`public/js/project.js:69-102`, `public/css/project.css:74-107`).

- The horizontal axis is wall-clock time from the first sample to the last, so a pause shows as a long flat
  or sloped stretch.
- RTR values over 3 are drawn at 3, and the end label then reads "3.00".
- The vertical scale runs from the smaller of 0.5 and the lowest value to the larger of 1.5 and the highest
  value, plus 6% of that range at each end.
- Right of the plot, "1.00" sits at the dashed line, and the last value sits at the line's end in the state
  color, bold. The last value is left out when it would be within 9% of the plot's height of "1.00".
- The line is 3 px with round joins and ends, in the state color. The 1.00 line is dashed 4 on, 4 off, in
  `--dim`. The plot has a 1 px `--line` border at the left and the bottom, is 150 px high and leaves 38 px at the right for the labels, which are 11 px.
- With fewer than two samples the chart is replaced by "The RTR timeline appears after the second report."

Searched `clamp`, `timeline appears`, `chart.*(scale|axis|range)`, `end label`: nothing. UX-084's case checks the height, one
point per sample, that the line is dashed, "1.00", the two times and the line's color. It would pass with any
scale. If V2 fits the scale to the data, a steady project looks as alarming as a failing one.

**Closed on 2026-12-17** by localswim #0095: UX-241 to UX-243, with cases in `project-chart.ts`.

### A5
**How moving between displays feels** (`public/css/base.css:280-304`, `public/js/nav.js:187-195`).

- A finger drags the row of displays natively. It always comes to rest on one display, and one swipe moves at most
  one display, however fast (`scroll-snap-stop: always`). There is no distance or speed threshold in V1's
  code; the browser decides.
- The row does not chain into the browser's back gesture (`overscroll-behavior-x: contain`).
- The active dot changes when the next display is more than half in view.
- A tap on a card, a dot, the back link or the mark scrolls smoothly to the display. When a poll has to keep the
  viewer in place, the move is instant.
- A draw waits while a finger is on the displays, and tries again every 300 ms (`public/js/main.js:36`).

Searched `swipe`, `snap`, `smooth`, `halfway`, `overscroll`: concept.md line 868 says swipe and scroll-snap are "Not
verified", and the ledger gives only the outcome (UX-117 to UX-121). The swipe cases move the page with a
scripted scroll, because WebKit cannot inject a touch drag, so no browser case can prove the one-display rule. It needs
a device step.

**Closed on 2026-12-17** by localswim #0096: UX-255 and UX-256 in the ledger. Their device check is written there as steps and **has not been done yet**.

### A6
**Words no document states.** The cases named here already assert the first eight groups, so for those V2 only
needs them listed in the ledger.

- Warning line, OFFLINE: "Can't reach the board for 1h 05m. Everything below is old." Before any good poll the
  second sentence is left out (overview-retired.ts, "404s that go on after the reload: OFFLINE after 75 s, never
  SIGN IN, and no second reload inside 5 minutes"). STALE: "No agent has reported for 32m. Everything
  below is old." (`public/js/health.js`; overview-health.ts).
- Flags: "Go to keyboard: <the ask>" and "No report for 30m. The monitoring agent may have stopped." (project-hero.ts; see
  [D5](#d5)).
- Tiles: "Lands", "projected landing"; "RTR at end of block", "if the recent pace holds"; "The call", "Every ticket in
  this block is finished." (project-sections.ts, project-hero.ts).
- Bars: "4 of 7 tickets · 57%", "1.83 of 4.0 hrs · 46%". Used hours have up to two decimals with trailing
  zeros dropped; the cap has exactly one. The percent may pass 100 ("130%") while the bar stops at full (project-small.ts).
- Hero label: "RTR · sharp up", the trend in lower case, over the call; "RTR" alone when no hand is drawn, as over "Agent silent for 35m"
  (project-hero.ts, project-small.ts).
- Trend tile: the sign is always shown, and a fall uses the minus sign U+2212, not a hyphen (project-sections.ts).
- Footer: "Last ticket move 3:07pm · reported 3:10pm by claude" (project-sections.ts).
- Bell labels for a screen reader: "Alerts off", "Alerts on", "Alerts on, tap anywhere for sound"
  (overview-alerts.ts).
- **Asserted nowhere:** "at the recent pace" under "No progress"; an en dash for a missing chance or RTR at end of
  block; dot labels "All projects", the card's title, and "Off the board".
- Durations: to the nearest minute, "7m" or "1h 05m", never below "1m" (`public/js/format.js`). The cases compute this
  with a copy of the rule.

Searched each phrase. `Can.t reach the board`, `projected landing|if the recent pace`, `Every ticket in this block`,
`at the recent pace`, `nearest minute`, `reported [0-9<]`, `RTR · `, `U\+2212|minus sign`: 0 in the spec.

**Closed on 2026-12-17** by localswim #0096: UX-257 to UX-261, with browser cases in `look.ts` for the words no case asserted. One of them cannot occur: the state schema allows a missing
chance only when there is no trend, and then there are no tiles, so only the missing RTR at end of block has its en dash checked.
The silent flag's words quoted above, "The monitoring agent may have stopped.", are no longer V1's: UX-283 (localswim #0099) replaced them
with "No report for 30m. Its agent may have stopped."

### A7
**The project display's measurements** (`public/css/project.css`). The spec gives the order of the parts and the
hero's rules (UX-077 to UX-102), but almost no sizes. CSS px on the phone; the iPad shows the same at 1.09.

| Part | Values |
| --- | --- |
| Display | Padding 13 top, 14 sides, 14 bottom; text 16 px with line height 1.35 |
| Back link | "‹ All projects", 15 px, `--dim`, padding 4 top, 8 bottom |
| Name | 26 px, bold, line height 1.15; wraps rather than shrinks |
| Hero | RTR 64 px, weight 900, letter spacing -0.01em, line height 1; 14 px to the label. Label 13 px `--dim`, the call under it 20 px bold in the state color |
| Flags | 15 px, padding 9 and 12, radius 10, 1 px border, 10 px above |
| Section headings | 12 px, weight 600, capitals, letter spacing 0.08em, `--dim`, 20 above and 8 below |
| Tiles | Two columns, 8 px apart, radius 12, padding 10 and 12, `--panel` with a `--line` border; heading 11 px capitals 0.06em, value 22 px bold, caption 12 px `--dim` |
| Work against time | Label column 44 px, 12 px text; bars 12 px high, radius 6, on `--panel2`; captions 13 px |
| Swimlanes | Rows 15 px, padding 9 and 10, a `--line` rule under each; swatch 12 px, radius 3; bar 8 px high, radius 4, indented 22 px |
| 100% bar | 18 px high, radius 6, 2 px between segments, 12 px above |
| Footer | 12 px, `--faint`, 16 px above |

Lane colors: Ready For Work `--stack-2`, In progress `--dim`; done lanes as UX-099 to UX-101. Searched `64 px`, `26 px`
(only the old mark), `radius|corner`, `letter-spacing|uppercase`, `padding`, `44 px`: nothing for these parts. No case checks
them; 150 px of chart is the only size asserted. If V2 misses it, the page is correct and looks like a different product. One
approved set of V1 renders, compared by eye, covers this more cheaply than 40 assertions.

**Closed on 2026-12-17** by localswim #0096: UX-262, `docs/brand.md` section 8, and the reference renders in `design/v1-reference/`.

### A8
**Colors that live only in the code.** brand.md section 5 says the tinted flags "stay as literal values beside their
rules", which a V2 builder cannot open.

| Part | Ground | Border | Text | V1 |
| --- | --- | --- | --- | --- |
| Warning line | `#3b1408` | `#fb923c` | `#fed7aa` | `base.css:264` |
| Needs-you flag | `#2a1215` | `#f87171` (`--bad`) | `#fecaca` | `project.css:56` |
| Silent flag | `#231c10` | `#7c5e10` | `#fde68a` | `project.css:61` |
| Gray card | `--stack-1` | None | `#e2e8f0` | `overview.css:73` |

`--bad` is `#f87171`, and brand.md gives a hex only for `--bad-fill`. It colors the red display's RTR, chart, bar and lane.
Searched all eight hex values: 0 in the spec; only the gray card's text is in `acceptance/` (UX-041's case). The cases read
`--bad` from the page itself, so any red would pass.

**Closed on 2026-12-17** by localswim #0096: UX-264 and UX-265, `docs/brand.md` section 5, and cases in `look.ts` that hold the values themselves.

### A9
**The chime** (`public/js/alerts.js:35-64`): two sine tones, 740 Hz at once and 990 Hz 0.22 s later. Each rises from near silence
to a gain of 0.25 in 20 ms, then fades exponentially to near silence by 0.2 s, and stops at 0.22 s. The whole chime is
0.44 s. Where the browser can vibrate, the pattern is 200 ms on, 100 off, 200 on. Searched `740|990|Hz`,
`sine|oscillat|pitch|volume|gain`, `0\.22|20 ms`: 0 in the spec, which says "two-tone". "Alerts on: a new needs-you
item asks for two tones, with no script error" passes on any two pitches.

**Closed on 2026-12-17** by localswim #0096: UX-266, `docs/brand.md` section 9, and a case in `chime.ts` for the pitches, the timing, the loudness and the vibration.

### A10
**How deep the breaths are.** The LIVE dot goes between opacity 0.3 at scale 0.8 and opacity 1 at scale 1.2
(`base.css:250`). GO TO KEYBOARD brightens by 18% at mid-cycle, text included (`brightness(1.18)`, `base.css:403`). Under
reduced motion the dot is solid. Searched `brightness`, `scale\(`, `opacity 0\.3`: 0 in the spec. The cases check the cycle, the count and the phase,
not the depth. A deeper breath on a full-width red card would be a flashing light at the edge of Terry's sight.

**Closed on 2026-12-17** by localswim #0096: UX-267, `docs/brand.md` section 6, and a case in `look.ts`.

### A11
**A body the page cannot read is a failed poll** (`public/js/state.js`, `toView`). A missing field, a wrong type, or an unknown
`color`, `mode`, `call`, `trend_bin`, `agent` or `reason` in any one milestone refuses the whole body. The last good board stays, and
after 75 s the box reads OFFLINE. Searched `wrong type|malformed|unreadable|cannot read`, `whole poll|missing field`: nothing about
the page. No case sends a 200 with a bad body. If V2 skips the bad card instead, a project vanishes while the box says
LIVE, which is the failure the Health box exists to prevent.

**Closed on 2026-12-17** by localswim #0095: UX-244, with a case in `overview-polls.ts`.

### A12
**What the CLI prints** (`cli/response.ts`, `cli/config.ts`, `cli/build.ts`, `cli/http.ts`). `contract/cli.md` section 4 fixes the rules and
two example lines. Not written:

- A first report adds " New on the board." to the success line.
- Errors have a first line by kind, for example "The server refused the request (404 not_tracked).", "Authentication
  failed: the server answered 403.", "The request timed out after 15 seconds.", each followed by its
  details. Exit 7 ends with "The next push will replace this one." only when nothing was received.
- Problems are named by flag when the report came from flags ("Problem with --cap-hours: ...") and by JSON Pointer
  when it came from `--file`.
- The secret is replaced by `[redacted]` if a server echoes it.
- `url` may be `http:` or `https:`, and trailing slashes are dropped. With `http:` the token secret travels in clear text.

Searched `New on the board`, `redact`, `trailing slash`, `http:`: 0 that apply. Exit codes are the interface; the words matter to
an agent only where it reads what to fix.

**Closed on 2026-12-17** by localswim #0098: `contract/cli.md` sections 1, 2, 4 and 5 now say all of it, and what a repeated
switch, a 4xx that is not the contract's error, `.5`, `5.` and `1e1` do. Cases CLI-014, CLI-029, CLI-050 and CLI-067.

### A13
**The rest of the overview's look** (`overview.css`, `base.css`).

- **Cards:** radius 18, padding 12 and 18, 12 px between name and RTR. Title weight 800, line height 1.12; GO TO
  KEYBOARD weight 900 with 0.04em spacing. Blurb line height 1.3 at opacity 0.85, full opacity on green.
- **Health box:** radius 7, padding 0 and 9, 13 px, weight 800, 0.07em; an 8 px white dot 6 px before the word, at 0.3 opacity
  whenever the box is not LIVE (`base.css:208-214`). Before the first good poll it shows U+2026 on `--panel2`.
- **Warning line:** 17 px, weight 600, radius 12, padding 11 and 14, margins 2, 14 and 8.
- **GO CODE REVIEW line:** 14 px, weight 900, 0.04em, radius 10. It stays at the bottom while a long list scrolls.
- **Empty state:** 15 px `--dim` on `--panel`, 1 px dashed `--line` border, radius 14, padding 18.
- **Dots:** 8 px, 20 px from center to center; `--line`, the active one `--text`; the square one has radius 2.
- **Off-the-board notice:** 15 px, weight 600, on `--board`, radius 12, and it stays at the top while the display scrolls.
- **Wordmark:** weight 700, spacing 0.02em, 8 px from the mark.
- **Desktop column:** used from 760 px of width, with 28 px above and at least 24 px at the sides (see [D3](#d3)).

Searched `radius|corner`, `letter-spacing`, `line height`, `dashed`, `sticky`: nothing that applies.

**Closed on 2026-12-17** by localswim #0096: UX-263, `docs/brand.md` section 8, and the reference renders.

### A14
**The Worker's own Access check** (`src/access.ts:139-176`). `contract/api.md` section 2 asks for signature, `aud` and `exp`. V1 also
allows only RS256, requires the issuer to be the team's own address, honors `nbf`, and refuses a token that names no email, service-token name or
subject. A missing or malformed setting refuses every request. Searched `nbf|RS256|issuer`: 0. No black-box case can reach it, because Access answers
first; V2 needs tests of its own.

**Closed on 2026-12-17** by localswim #0098: `contract/api.md` section 2 lists every check, and says V2 MUST have tests
of its own for them.

### A15
**Two things for a keyboard and a tab** (`public/js/nav.js:264-271`, `:304-320`). The Left and Right arrow keys move one display. The tab's title is
"swimcoach", or "(2) swimcoach" while two cards have an ask. Searched `ArrowLeft|arrow key`, `tab title|document title|page title`: nothing. Not checked.

**Closed on 2026-12-17** by localswim #0095: UX-245 and UX-246, with cases in `overview-tab.ts`.

### A16
**The page's files** (`src/index.ts:34-56`, `public/manifest.webmanifest`). V1 also serves `/manifest.webmanifest`, `/css/*.css`, `/js/*.js` and
`/icons/*.png`, all behind Access; `contract/api.md` section 3 says any other path is 404. The manifest asks for portrait and standalone, with
`#0b0f14` as theme and background, and declares no maskable icon, because the mark reaches past a maskable icon's safe circle. The page's
files carry `Cache-Control: public, max-age=0, must-revalidate` and an `ETag`, the platform's defaults, which no document states
(`test/page-files.test.ts` holds them). Searched
`manifest`, `orientation`, `theme.color`, `max-age|etag`, `maskable`: only the manifest's `short_name`. V2 may name its files as it
likes; what matters is that an open page never mixes files of two releases.

**Closed on 2026-12-17** by localswim #0096: UX-268, which also says how a V2 builder can check it. No browser case: the suite's local file server sends no
caching headers.

### A17
**A slow or failed first poll does not leave a blank page** (`public/js/main.js:35`, `:152-172`). The page is revealed when the first poll has settled, good or
bad, and the font is ready, or 3 s after the script starts, whichever comes first. Until a good poll it shows the Status line with the waiting box
([A13](#a13)), no warning line and no cards; after 75 s with none, the box reads OFFLINE. The independent review of this audit measured 3.1 s with the state request hanging, and
0.1 s with a 500. `docs/concept.md` lines 450 to 453, UX-103 and UX-107 give the 3 s to the font alone and keep the page hidden until "the first render is
done". Searched `first poll`, `blank page`, `waiting box`, `before (any|the first)`: the waiting box is only named, in UX-183. No case delays the first poll:
overview-load.ts holds back only the font. A failed one is only brushed past: the SIGN IN cases (overview-health.ts) need a reveal within 6 s after a 401 or 403, and
overview-retired.ts reads the waiting box after a 404. A V2 that waits for its first render shows Terry a blank page for as long as the server hangs, and the suite passes.

**Closed on 2026-12-17** by localswim #0095: UX-247, which supersedes UX-103, with cases in `overview-polls.ts`
that hold the first poll open and that fail it.

## 3. Written but not checked (B)

### B1
**The whole command line.** `contract/cli.md` is a full contract, and nothing under `acceptance/` runs a `swimcoach` command. Searched
`acceptance/` for `cli.md`, `swimcoach report`, `spawn|execFile`. V1's proof is `test/cli/`, which V2 does not inherit. The same gap was in
the audit of 2026-11-14 and is still open. What a black-box CLI suite MUST cover, worst consequence first:

1. Exit codes 0 and 2 to 7, each from a stub server or a bad command. Exit 3 for an untracked `stop` matters most: it stops a typo passing for success.
2. The secret never appears in any output, also when the server echoes it and with `--dry-run` and `--json`.
3. A redirect is not followed and exits 5; `--url` is refused.
4. A missing lane or other required flag is refused and named, never sent as zero.
5. One attempt, a 15-second time-out, no retry.
6. The exact request: method, dated path, headers, body, and no `Swimcoach-Test-Now`.
7. `--file` and standard input, the byte order mark, and the refusal to mix `--file` with field flags.
8. The config file: default path per platform, `--config`, unknown keys ignored, missing keys named.

**Closed on 2026-12-16** by localswim #0092: the command suite in `acceptance/cli/`. What it leaves out is in
[`README.md`](README.md) section 4, "Closed since".

### B2
**Verdicts the server never has to produce.** The page's cases feed it ready-made bodies, so these can be wrong on the server with both suites green.

- **`over_budget`** (api.md 6.6 row 5): no API case sends a small block past its cap. `helpers.ts` knows the rule, but nothing reaches it.
- **`stalled` as a reason** (row 6): API-125 proves the flag, its 45-minute edge, and that a small block ignores it. Its larger
  milestone has a 13% chance, so `running_late` wins and the reason is never `stalled`. A case needs a card that lands 46 to 60 active minutes before the
  newest report, with most of the cap left: 6 cards and a cap of 8 h, three of them landing between reports at 1.0 and 1.1 h, then a report every 0.2 h to 1.9 h with
  no move, gives `stalled` (tried on the local service).
- **`up`**: no fixture has that trend bin. `sharp_up`, `flat`, `down`, `sharp_down` and `null` each have one.
- **The 15% gate**: never tested alone. The 45-minute gate is met at exactly 45 (API-129).
- **The cutoffs**: no fixture's chance falls between 0.060 and 0.381 or between 0.511 and 0.704, and no trend between 0 and +0.222 or between -0.090 and 0.
  Over the whole API suite the gaps are 0.164 to 0.330 and 0.571 to 0.704. So a V2 that calls at 0.20 or 0.60, or bins at 0.08, passes. Nothing asserts the
  4-sample rule: the one milestone it alone holds back (API-065, three reports) is checked only for its spark.

One run of the whole API suite on the local service, with every state reply recorded, confirms these: the reasons `over_budget` and `stalled` and the bin `up` never appear.

**Closed on 2026-12-16** by localswim #0094, which was widened to take the cutoffs and the too-early gates too: API-160 to
API-178 (golden fixtures) and API-180 to API-185 (the order of the causes). API-179 (2026-12-17, localswim #0098) adds which
sample the trend compares with.

### B3
**The wake lock** (UX-213, UX-217). No UI case cites either row; the proof is `test/page/wakelock*.test.ts`. A case can stub
`navigator.wakeLock` and assert: taken on load while in view, released after 30 minutes without a touch on the phone, never released for idleness on the
iPad, taken again on a touch and on return to view, and silent when refused. If V2 misses it, the iPad beside Terry goes dark.

**Closed on 2026-12-17** by localswim #0095: cases for UX-213 and UX-217 in `overview-awake.ts`.

### B4
**When the page polls** (concept.md 3.1, UX-232). Only the 5 s interval is asserted.

- A poll gives up after 8 s, and no second poll starts while one is open (`public/js/poll.js:30`, `:125-128`). No case delays a reply.
- The page polls at once when it comes back into view (`poll.js:167`). **This one is also written nowhere**: `visibilitychange`,
  `polls? at once|immediately|right away`: 0 in the spec. Two cases use it as a tool (project-departed.ts, "A project that comes back during the countdown makes its
  display live again", and overview-motion-edges.ts, "A poll that lands while a card is leaving leaves no ghost and keeps the GO CODE REVIEW line"), so a V2
  without it would fail both. Without it Terry looks at an old board for up to 5 s after every unlock.

**Closed on 2026-12-17** by localswim #0095: UX-248 for the poll on return to view, and cases for it and for
UX-232's 8 s in `overview-polls.ts`.

### B5
**Rows only partly proved.** The mapping in section 7 marks each. Those worth a case:

- UX-224: the way out when the bell stays dimmed for 1.5 s after a tap. Without it Terry cannot turn alerts off on a browser that gives no sound.
- UX-223: sound coming back on the next tap after iOS stops it.
- UX-154: a redirect. The cases answer 401 and 403, but what Access sends a signed-out page is a redirect.
- UX-236: a tab without session storage, which MUST NOT reload in a loop.
- UX-188: the jump under reduced motion. UX-186 and UX-235: no motion while the page is hidden.
- UX-178: a card that leaves the grid because it went done or red. Both cases stop the milestone.
- UX-222: alerts come back on at the next load after being turned off.
- The call on a red display. `contract/api.md` 6.6 says its hero shows the first rule that matches after the ask. Two cases assert it: "Running late"
  (project-hero.ts, "A red project's display shows the Go to keyboard flag with the ask, under the hero") and, for a small block, "Under budget"
  (project-small.ts, "A small block is red only for an ask, and gray when its agent is silent even over budget"). A V2 that forgot silent or stalled there would pass.

**Closed on 2026-12-17** by localswim #0095: every point has a case. They are in `overview-sound.ts` (UX-222 to
UX-224), `overview-reloads.ts` (UX-154 with a true redirect, UX-236), `overview-motion-more.ts` (UX-235, UX-250,
which replaced UX-178, UX-251 for the overview's cards while the page is hidden, and UX-275, which replaced UX-186)
and `project-edges.ts` (UX-188, and UX-249 for the call on a red display).

### B6
**Smaller server gaps.** `GET /` is never asserted for status or type, nor 405 on it. `500 internal` and 14-day retention cannot be provoked from
outside. `errorResponse.message` starting with a capital is stated in the schema's words and checked by nothing. Thinning is proved just past
80 samples (API-141), not for a long milestone.

### B7
**A real report on the real page.** The API suite proves the server's state, and the UI suite proves the page against bodies it answers itself
(`acceptance/ui/harness.ts`). Nothing sends a report, loads the page from the same deployment and reads the card. A V2 whose page asked for the wrong path, or read a field its server
names otherwise, could pass both suites. This is gap 5 of the record of 2026-11-14, still open. The local service of #0090 makes the check possible. It MUST
cover a report that adds a card, one that turns it red, and a stop that takes it off the board.

**Closed on 2026-12-16** by localswim #0093: the live suite in `acceptance/live/`.

## 4. Written wrong, or documents that disagree (C)

### C1
**`docs/concept.md`, read by every V2 builder.** None of these lines says it is superseded or belongs to the prototype. One "Prototype only" line over each of 6.2 and 6.4 to 6.6,
like the one 6.3 has, would settle most of the second half.

| Line | Says | V1 does |
| --- | --- | --- |
| 394 | A done card when "Report says `status: done`", showing its name | There is no `status` field (api.md 4.1), and a done milestone has no card; it counts on the GO CODE REVIEW line (UX-173, UX-175) |
| 395 | The red card shows name, ask, RTR and arrow | Red projects have no card. One GO TO KEYBOARD slot lists their names; the ask is only on the project display (UX-047, UX-051) |
| 396 | Yellow: running late, stalled, toss-up | Also over budget (UX-149, UX-151) |
| 398 | Green shows nothing but name, RTR and arrow | A small block shows "0 of 1 done · 0.75 of 2.0 hrs" and no RTR (UX-131) |
| 336, 369 | RTR 21.4 px in a half slot; slots of 183.3 and 86.6 px | About 33.4 px on the 3/6 grid (UX-145); a third or a sixth of the area (UX-141) |
| 347 | The name's capitals start 18.0 px below the card's edge | About 19 px (UX-170) |
| 421 | The chart runs "across the day" | From the first sample to the last, over midnight too (api.md 6.9). UX-084 repeats the phrase, and the section heading on the page still reads "RTR today" |
| 455 | "The 10-second polls" | Every 5 s (UX-232). UX-109, a live row, says 10 as well |
| 197 | "The done cards say the rest" | There are none |
| 731 | Cutoffs are "hard-coded in `index.html`; the rest are environment variables" | All are constants of the server and reach the page in `thresholds` (api.md 6.8) |
| 747 | Screen staying awake: "Not handled" | Handled (UX-213, UX-217) |
| 838 | "The page shows today only" | Everything still tracked |
| 481 | A report may give `block.start` and `block.end` for the clock | Only `active_hours` and `cap_hours` (api.md 4.1) |
| 491, 550-562 | `SWIMCOACH_` environment variables set the timers | Constants of the server (api.md 6.8) |
| 584-585 | Lanes matched by name, with overrides in the report | Five fixed keys, and any other is refused (api.md 4.1) |
| 599, 783 | The page reads `GET /api/state` | The dated path (api.md 3) |
| 622-630 | An array of reports, `?since=`, `DELETE /api/projects/<name>` | One report a request, query strings ignored, `POST .../stop` (api.md 1, 4, 5) |
| 668-677 | An SQLite file with an events table | One Durable Object, no events. V2 chooses its own storage |
| 679-686 | Hosting on the LAN or the QNAP | Cloudflare; the host is V2's choice (api.md 1) |
| 688-694 | Reads open on the LAN, a bearer token on writes | Every request passes Access (api.md 2) |
| 743 | "The API accepts `cards`" | It refuses the field (api.md 4.1) |

**Closed on 2026-12-17** by localswim #0098: every line of the table, with a "Prototype only" line over 6.2 and 6.4 to 6.6. UX-084 and
UX-109 are superseded by UX-271 and UX-272. The page's heading still reads "RTR today", as V1 shows it.

### C2
**The contract.**

- `contract/api.md` line 319 says any ask "makes the card red". Section 6.6 puts done first, and API-150 proves that done wins.
- `contract/schemas/report.schema.json` line 106 gives two reasons for `sample: "none"`: total 0 and active hours 0. There is a third, every card waiting
  on Terry (api.md 4.4 step 5, API-127).
- `contract/schemas/state.schema.json` line 185 allows 160 points in `spark`; api.md 6.9 says it never exceeds 159, which is what V1 does.
- `contract/api.md` lines 211 and 513 speak of stored events, while line 422 says events are gone. V1 stores none (`src/board/store.ts:5`), and nothing in the API shows any.

**Closed on 2026-12-17** by localswim #0098: all four.

### C3
**Smaller ones.**

- brand.md section 5: no hex for `--bad` ([A8](#a8)); `--panel2` for the "Health box when idle", a retired state; `--line` for "parked lanes", which are not shown;
  `--board` for "the done card", which is gone; and tokens defined by `mocks/index.html`, while the page's own are in `public/css/base.css`.
- brand.md section 5, line 117, lists "silent agent" under `--risk`, the yellow. A silent agent is gray (api.md 6.6, and line 107 of brand.md itself).
- brand.md section 7 allows capitals for LIVE, GO TO KEYBOARD and the health states, and omits GO CODE REVIEW.
- UX-183 uses "LIVE 7m" to "LIVE 8m" as its example, though LIVE has no age (UX-203). UX-186 points to UX-157 and UX-160, both superseded.
- UX-041 and UX-063 say a too-early card shows its RTR. A milestone with 0 active hours has none (api.md 6.3), and V1 shows the words alone (`overview.js:75-77`).
- UX-139 calls "Over budget" and "Under budget" Detail blurb words. They show only in the hero; the blurb stays "1 of 2 done · 2.6 of 2.0 hrs" (UX-131).
- `contract/fixtures/README.md`, "Open for Terry" item 1, still asks about the day boundary that api.md 6.9 settles, and line 6 names "the MVP's metrics module".

**Closed on 2026-12-17** by localswim #0098: all but the hex for `--bad`, which is [A8](#a8)'s (localswim #0096). UX-041, UX-063, UX-139,
UX-183 and UX-186 are superseded by UX-270 and UX-273 to UX-275. UX-152 had UX-041's fault, and is superseded by UX-276. UX-050 left
out gray Cards in row one, and is superseded by UX-277.

## 5. Defects in V1 (D)

None is fixed here. D1 to D4 were confirmed by one load of V1's page in WebKit at 402 by 874, with an edited example body.

### D1
**A finished milestone that still carries an ask raises the alarm with nothing to show for it.** When such an ask arrives, the page jumps to the overview, and the tab's title becomes
"(1) swimcoach", but there is no GO TO KEYBOARD slot. Its own display shows "Go to keyboard: ...". The chime follows the same test in the code, but was not heard
in this run. The spec ranks done above red (UX-174, api.md 6.6). It can happen: API-150 stores a done milestone with an ask. Code:
`public/js/alerts.js:186`, `public/js/project.js:252`, `public/js/nav.js:304`.

**Closed on 2026-12-17** by localswim #0099: fixed, UX-280.

### D2
**Tapping scrolls smoothly under reduced motion.** `public/js/nav.js:195` asks for a smooth scroll whatever the setting; only the return from a departed display
checks it. brand.md section 6 says motion SHOULD be skipped. Confirmed as the call the page makes; whether iOS itself then skips the
glide was not tested.

**Closed on 2026-12-17** by localswim #0099: fixed for every tap, the arrow keys and a new ask's jump, UX-281.

### D3
**A phone turned sideways gets the desktop column.** At 874 by 402 the page is wider than 760 px and not a tablet, so it draws a 402 by 874 column, 236 px in from the left,
that has to be scrolled. The manifest asks for portrait, which may hide this in the home-screen app; not tested on a device. The spec covers a sideways iPad only (UX-221).

**Not fixed** (localswim #0099, 2026-12-17): Terry's phone page is portrait, and V2 is not held to this. `docs/concept.md` section 3.2 says so.

### D4
**A cap is rounded to one decimal.** 2.25 hours reads "1.83 of 2.3 hrs", and 0.04 reads "of 0.0". The contract allows any cap over 0 (`public/js/format.js`, `hoursOfCap`).
Terry's caps are whole or half hours, so he is unlikely to see it.

**Closed on 2026-12-17** by localswim #0099: fixed, UX-282. A cap that would round to 0.00 reads "0.01".

### D5
**"The monitoring agent may have stopped."** concept.md section 6.1 says there is no monitoring agent; the project's own agent reports. The words are asserted by project-hero.ts, so a V2 that fixes them fails
the suite.

**Closed on 2026-12-17** by localswim #0099: the words are now "Its agent may have stopped.", UX-283, and project-hero.ts asserts them.

## 6. What needs nothing

These are V1's own business. V2 MAY do otherwise, and T03 SHOULD NOT spend a row on them.

- Cards leave to 24 px past the edge, and a departed display is removed 700 ms after its glide starts.
- The order of `problems`. Codes and paths are the interface, and the cases compare them without order.
- `trend.minutes` rounds half to even; the stored columns, indexes and the migration of samples from before API 2026-12-15 (V2 starts with none, api.md section 10).
- The names of the two session-storage records; how long the Access signing keys are cached; log text.
- The CLI's version, the number it prints, and Commander's own wording.
- HEAD and OPTIONS get 405, which api.md section 3 already implies.

## 7. The full mapping

"Yes" means the case was opened and its assertion would fail if the behavior were wrong. "Partly" names what would slip through. Titles are exact, and
files are under `acceptance/ui/cases/`.

### 7.1 The page: every live ledger row

| Row | Behavior | Proved? | Case |
| --- | --- | --- | --- |
| UX-002 | Status line on a project display looks and sits the same as on the overview | Yes | overview-status.ts "The Status line on a project display looks and sits as on the overview" |
| UX-004 | Wordmark: "swim" in lane blue `#85B8FF`, "coach" in lane amber `#E2A100` | Yes | overview-status.ts "Wordmark: "swim" in lane blue, "coach" in lane amber" |
| UX-012 | Health box STALE: dark orange box, warning text, every display grayed to 40% | Yes | overview-health.ts "STALE: dark orange box, word only, grayed displays, and the exact duration in the warning line" |
| UX-013 | Warning line under the Status line gives the exact STALE duration | Yes | overview-health.ts "STALE: dark orange box, word only, grayed displays, and the exact duration in the warning line" |
| UX-019 | Recovery: the first good poll after OFFLINE returns the box to the state the data calls ... | Yes | overview-health.ts "Recovery: the first good poll after OFFLINE returns the box to what the data calls for" |
| UX-027 | Every slot on a screen is the same height | Yes | overview-slots.ts "The 3/6 grid: one to three slots are full, each a third of the area; four or more are half" |
| UX-030 | Detail blurb: two lines in a full slot, one line ending in the U+2026 ellipsis glyph | Yes | overview-keyboard.ts "Many red projects: one blurb of names, two lines in a full slot, one in a half slot, clipped never dotted" |
| UX-031 | Cards sit in fixed order: ordered by project, then milestone | Yes | overview-cards.ts "Cards keep the server's order, and the Title line is project, a space, milestone" |
| UX-032 | A Card never changes position when its color changes | Yes | overview-cards.ts "A Card never changes position when its color changes" |
| UX-035 | Red project: needs-you item (a ticket in Needs Terry, or `needs_me` text) | Yes | overview-keyboard.ts "A red project becomes one breathing red GO TO KEYBOARD slot, first, and leaves the list" |
| UX-038 | Yellow: the call is "Running late" | Yes | overview-cards.ts "Yellow Cards: Running late, Toss-up and No ticket moved each name their reason on yellow" |
| UX-040 | Yellow: the call is "Toss-up" | Yes | overview-cards.ts "Yellow Cards: Running late, Toss-up and No ticket moved each name their reason on yellow" |
| UX-041 | Gray: too early to call; Detail blurb "Too early to call", RTR shown, no arrow | Yes | overview-cards.ts "Gray (too early): Too early to call, the RTR, and no arrow" |
| UX-042 | Green: the call is "On time"; shows Name, RTR, arrow, no Detail blurb | Yes | overview-cards.ts "Green: the name, the RTR and the arrow, and no blurb" |
| UX-043 | Green fill is `--ok-fill` `#1B6445` with pure white text at full opacity | Yes | overview-cards.ts "Green fill is --ok-fill with pure white text, contrast 7:1 or better, and no second green" |
| UX-044 | Backlog and Blocked never appear on any Card or display; no "1 blocked" note | Yes | overview-cards.ts "Backlog and Blocked never appear on a Card or a display" |
| UX-046 | Cards that mix all five looks side by side read at a glance | Yes | overview-cards.ts "A board that mixes all five looks reads at a glance: five distinct fills" |
| UX-047 | One red project: first slot is a red | Yes | overview-keyboard.ts "A red project becomes one breathing red GO TO KEYBOARD slot, first, and leaves the list" |
| UX-048 | Two or more red projects: Detail blurb lists their names joined by a middle dot | Yes | overview-keyboard.ts "Two red projects: the blurb lists their names joined by a middle dot" |
| UX-049 | Names that do not all fit end in the U+2026 ellipsis glyph | Yes | overview-keyboard.ts "Many red projects: one blurb of names, two lines in a full slot, one in a half slot, clipped never dotted" |
| UX-050 | No red project: no slot is reserved; row one is the first green or yellow Card | Yes | overview-keyboard.ts "With nothing red no slot is reserved: row one is the first green or yellow Card" |
| UX-051 | Red projects leave the ordinary list; they do not also appear as their own Cards | Yes | overview-keyboard.ts "A red project becomes one breathing red GO TO KEYBOARD slot, first, and leaves the list" |
| UX-052 | Remaining Cards keep alphabetical order below it | Yes | overview-keyboard.ts "The remaining Cards keep alphabetical order below GO TO KEYBOARD, even when a project between them went red" |
| UX-054 | Tapping GO TO KEYBOARD opens the first red project's display | Yes | overview-keyboard.ts "Tapping GO TO KEYBOARD opens the first red project's display, which shows its full ask" |
| UX-055 | A red project's own display shows its full ask | Yes | overview-keyboard.ts "Tapping GO TO KEYBOARD opens the first red project's display, which shows its full ask" |
| UX-056 | GO TO KEYBOARD never grows with the number of asks (one Detail blurb line of names) | Yes | overview-keyboard.ts "Many red projects: one blurb of names, two lines in a full slot, one in a half slot, clipped never dotted" |
| UX-057 | Trend arrow is a clock hand around the RTR's final digit: strong up at 12 | Yes | overview-layout.ts "Trend Sharp up: the clock hand points at -90 degrees from the final digit" |
| UX-058 | Up trend at 1:30 | Partly. The page only; no fixture gives the server's `up` ([B2](#b2)) | overview-layout.ts "Trend Up: the clock hand points at -45 degrees from the final digit" |
| UX-059 | Flat trend at 3 | Yes | overview-layout.ts "Trend Flat: the clock hand points at 0 degrees from the final digit" |
| UX-060 | Down trend at 4:30 | Yes | overview-layout.ts "Trend Down: the clock hand points at 45 degrees from the final digit" |
| UX-061 | Hard-down trend at 6 | Yes | overview-layout.ts "Trend Sharp down: the clock hand points at 90 degrees from the final digit" |
| UX-062 | Up arrows sit above the number and down arrows below it | Yes | overview-layout.ts "Up arrows sit above the number, down arrows below it, and never beside a vertical hand" |
| UX-063 | Gray (too early) Card shows the RTR and no arrow | Yes | overview-cards.ts "Gray (too early): Too early to call, the RTR, and no arrow" |
| UX-064 | RTR block takes the same place and reserved room on every Card, so numbers line up | Yes | overview-layout.ts "The RTR block takes the same place on every Card, so the numbers line up" |
| UX-067 | Side margins match: 18 px before the name | Yes | overview-layout.ts "Side margins match: 18 px before the name, 18 px from a 3 o'clock hand's inked tip" |
| UX-068 | Title line on one line at 24 px (full) or 20 px (half); a long name shrinks to 14 px | Yes | overview-layout.ts "The Title line stays on one line: 24 px full, 20 px half, a long name shrinks to 14 px then ends clipped" |
| UX-069 | Detail blurb is 14 px, weight 500, indented 12 px under the Title line | Yes | overview-layout.ts "Detail blurb: 14 px, weight 500, indented 12 px under the Title line, with no separator" |
| UX-072 | Each successful poll restarts both animations together | Yes | overview-breath.ts "Each good poll restarts both breaths together, and they stay in phase between polls" |
| UX-074 | GO TO KEYBOARD breathes only while the Health box says LIVE | Yes | overview-breath.ts "GO TO KEYBOARD breathes only while the box says LIVE: not in STALE, not in OFFLINE" |
| UX-075 | Under `prefers-reduced-motion: reduce`, no breathing and no fade (SHOULD, b6 / c3.4) | Yes | overview-breath.ts "Under reduced motion nothing breathes and the page does not fade in, even while LIVE" |
| UX-076 | Between polls the two animations stay in phase after load | Yes | overview-breath.ts "Each good poll restarts both breaths together, and they stay in phase between polls" |
| UX-077 | Top of a project display: "All projects" back link, then the project name | Yes | project-hero.ts "A project display starts with the All projects back link, then the project name" |
| UX-078 | Large RTR in the state color with a clock-hand arrow, weight 900 | Yes | project-hero.ts "The large RTR is weight 900, in the display's state color, with a clock-hand arrow" |
| UX-079 | Trend bin in words and the call in words beside the large RTR | Yes | project-hero.ts "The trend bin and the call are in words beside the large RTR" |
| UX-080 | Large RTR padding reserves the hand's reach | Yes | project-hero.ts "The large RTR reserves the hand's reach, and its label is centered on the number" |
| UX-081 | Needs-you text shows when the project is red | Yes | project-hero.ts "A red project's display shows the Go to keyboard flag with the ask, under the hero", "A red project whose agent is also silent shows both flags, the ask first" |
| UX-082 | Stale-agent warning shows when the agent is silent | Yes | project-hero.ts "A silent agent's display shows the stale-agent warning with how long it has been quiet", "A red project whose agent is also silent shows both flags, the ask first" |
| UX-084 | RTR today: line chart across the day, dashed line at 1.00, start and end times | Partly. Not the scale, the cap at 3 or the end label ([A4](#a4)) | project-sections.ts "RTR today is a line chart across the day with a dashed line at 1.00 and its start and end times" |
| UX-086 | Projection tile: lands, "1h 10m early" or late | Partly. Early and late; not "No progress" ([A6](#a6)) | project-sections.ts "A projection tile says where the block lands: how early or how late" |
| UX-091 | Footer: last ticket move, last report time, reporting agent | Yes | project-sections.ts "The footer gives the last ticket move, the last report time and the reporting agent" |
| UX-092 | A done project's display shows done styling (lightest neutral, no state color) | Yes | project-hero.ts "A done project's display shows done styling: no state color, a done call, the lightest lanes" |
| UX-095 | The 100% bar sits below the rows and is split into those lanes | Yes | project-lanes.ts "The 100% bar sits below the lane rows and is split into those lanes" |
| UX-096 | Backlog and Blocked lanes are not shown | Yes | project-lanes.ts "Swimlanes: Ready For Work, In progress and Ready for review, each with count, share and its own bar" |
| UX-097 | An empty Needs Terry lane is not shown | Yes | project-lanes.ts "An empty Needs Terry lane is not shown" |
| UX-098 | Needs Terry is red only when it holds a ticket | Yes | project-lanes.ts "Needs Terry is red only when it holds a ticket" |
| UX-099 | Done lanes (Ready for review, and Completed per api.md 6.10) take the display's color ... | Yes | project-lanes.ts "On a green display the done lane takes the display's color" |
| UX-100 | Done lanes take the display's color on yellow displays | Yes | project-lanes.ts "On a yellow display the done lane is yellow, so a yellow display never shows green" |
| UX-101 | Done lanes use the lightest neutral on red, gray and done displays; never red | Yes | project-lanes.ts "On a red, gray and done display the done lane is the lightest neutral, never red" |
| UX-102 | Tile captions never strand a single word on a line (`text-wrap:pretty`) | Partly. Only for the captions of one example board | project-sections.ts "A tile caption never strands a single word on its last line" |
| UX-103 | The page stays hidden until the DOM is built | Yes | overview-load.ts "The page stays hidden until the cards are drawn and the font is ready, fades in once, and then never shifts" |
| UX-104 | Inter uses `font-display:block`; no frame draws text in a fallback font | Yes | overview-load.ts "The page stays hidden until the cards are drawn and the font is ready, fades in once, and then never shifts" |
| UX-105 | The page fades in as a whole, 0.2 s `ease-in`, once per page load | Yes | overview-load.ts "The page stays hidden until the cards are drawn and the font is ready, fades in once, and then never shifts" |
| UX-106 | No layout jump as content fills in | Yes | overview-load.ts "The page stays hidden until the cards are drawn and the font is ready, fades in once, and then never shifts" |
| UX-107 | If the font is not ready within 3 s, the page reveals anyway in the fallback font | Yes | overview-load.ts "If the font is not ready within 3 s, the page reveals anyway" |
| UX-108 | Under `prefers-reduced-motion: reduce` the fade is skipped (SHOULD, b6 / c3.4) | Yes | overview-load.ts "Under reduced motion the fade is skipped" |
| UX-109 | The 10-second poll never fades, blanks or flashes the page | Yes | overview-load.ts "Steady polls never fade, blank or flash the page and change nothing" |
| UX-110 | A poll changes only the values that changed (the real page | Yes | overview-load.ts "Steady polls never fade, blank or flash the page and change nothing"; overview-warn-still.ts "After a glide no style is left behind, and a steady poll changes nothing" |
| UX-113 | Overview is the first display; its dot is square | Yes | project-nav.ts "The overview is the first display, and its dot is square" |
| UX-114 | One further dot per tracked milestone; the active dot is highlighted | Yes | project-nav.ts "One further dot per project, and the active dot is the one highlighted" |
| UX-115 | Tapping a Card opens that project's display | Yes | project-nav.ts "Tapping a card on the overview opens that project's display" |
| UX-116 | Tapping "All projects" returns to the overview | Yes | project-nav.ts "Tapping All projects returns to the overview, from any display" |
| UX-117 | Swipe left moves to the next display | Partly. A scripted scroll, not a finger ([A5](#a5)) | project-nav.ts "A swipe left moves to the next display" |
| UX-118 | Swipe right moves to the previous display | Partly. As UX-117 | project-nav.ts "A swipe right moves to the previous display" |
| UX-119 | Tapping a dot jumps to that display | Yes | project-nav.ts "Tapping a dot jumps to that display" |
| UX-120 | Swiping right on the overview does nothing (no wrap) | Partly. As UX-117 | project-nav.ts "A swipe right on the overview does nothing: the board does not wrap" |
| UX-121 | Swiping left on the last display does nothing (no wrap) | Partly. As UX-117 | project-nav.ts "A swipe left on the last display does nothing: the board does not wrap" |
| UX-122 | A project display scrolls vertically, top to bottom; Status line stays pinned | Yes | project-nav.ts "A project display scrolls from top to bottom while the status line stays pinned" |
| UX-123 | The dots stay visible at the bottom on every display | Yes | overview-tablet-fit.ts "In the iPad's home-screen app, STALE with the GO CODE REVIEW line and nine half slots fits with no scrolling"; overview-tablet.ts "On the iPad with nine half slots the dots sit fully inside the screen, above the home-bar inset"; project-nav.ts "The dots stay visible at the bottom on every display" |
| UX-124 | When a project disappears or appears between polls | Yes | project-nav.ts "A project that appears or disappears between polls does not move the viewer off their display" |
| UX-126 | Alerts on: a new needs-you item plays a two-tone chime | Partly. Any two pitches pass ([A9](#a9)); what is new is untested ([A2](#a2)) | overview-alerts.ts "Alerts on: a new needs-you item asks for two tones, with no script error" |
| UX-127 | Alerts on: the page jumps to the overview when the new needs-you item arrives | Yes | overview-alerts.ts "Alerts on: the page jumps to the overview when the new needs-you item arrives" |
| UX-128 | On the viewer (WebKit, no vibration API) | Yes | overview-alerts.ts "Alerts on: a new needs-you item asks for two tones, with no script error" |
| UX-130 | Alerts off: no chime, no jump | Yes | overview-alerts.ts "Alerts off: a new needs-you item plays no chime and does not move the viewer" |
| UX-131 | A milestone with `total < 3` (`mode` is `count_and_time`) | Yes | overview-small.ts "A count_and_time Card shows N of M done and the hours of its cap, with no RTR and no clock hand" |
| UX-138 | STALE does not fire when every project is done (LIVE, not STALE) | Yes | overview-health.ts "STALE does not fire when every project is done: an old newest report still reads LIVE" |
| UX-139 | Detail blurb words for `over_budget` and `under_budget` | Yes | project-small.ts "A small block says Under budget or Over budget in its hero" |
| UX-140 | The project display in `count_and_time` mode drops the hero RTR | Yes | project-small.ts "A small block's display drops the RTR, the chart and the tiles, keeping work, lanes and footer" |
| UX-141 | The 3/6 slot grid. One to three slots: three-slot mode, full-height slots | Yes | overview-slots.ts "The 3/6 grid: one to three slots are full, each a third of the area; four or more are half" |
| UX-142 | More than six slots scroll; slots never shrink below the content minimum (101.7 px ... | Yes | overview-slots.ts "More than six slots scroll; slot height follows the measured area, so six half slots fit a 625 px area"; overview-warn.ts "STALE: the warning line takes its room and six half slots still fit above the dots", "LIVE to OFFLINE with no new view, then back to LIVE: the slots refit each time the warning line changes" |
| UX-143 | GO TO KEYBOARD takes one of the 3 or 6 slots and counts toward the four-slot threshold | Yes | overview-slots.ts "GO TO KEYBOARD takes one slot and counts toward the four-slot threshold" |
| UX-144 | Slot height comes from the measured Card display area on the phone | Yes | overview-slots.ts "More than six slots scroll; slot height follows the measured area, so six half slots fit a 625 px area"; overview-warn.ts "STALE: the warning line takes its room and six half slots still fit above the dots", "LIVE to OFFLINE with no new view, then back to LIVE: the slots refit each time the warning line changes" |
| UX-145 | RTR weight 900; size scales with Card height, between 18 and 52 px | Yes | overview-slots.ts "RTR weight 900, 52 px in a full slot and about 33.4 px in a half slot" |
| UX-146 | The hand stays at least 16 px from the Card edge | Yes | overview-slots.ts "The clock hand stays at least 16 px from the Card edge: about 56 px full, 16 px half" |
| UX-147 | The slot mode is chosen in the same step that draws the Cards, before first paint | Yes | overview-load.ts "The page stays hidden until the cards are drawn and the font is ready, fades in once, and then never shifts" |
| UX-148 | Silent agent alone (one project over 25 min silent | Yes | overview-cards.ts "A silent agent alone keeps the box LIVE and makes its Card gray with Agent silent for, the RTR, and no arrow" |
| UX-149 | Precedence: the first matching rule wins: done, red, silent (gray) | Partly. Over budget is not in this case; UX-151's cases cover it (the page only) | overview-cards.ts "Precedence: the Card paints what the first matching rule says, whatever the other fields hold" |
| UX-151 | In `count_and_time` mode the Card is green while `active_hours` is within `cap_hours` ... | Partly. The page only; no API case gives `over_budget` as the reason ([B2](#b2)) | project-small.ts "A small block is green under budget and yellow over budget", "A small block is red only for an ask, and gray when its agent is silent even over budget", "A finished small block is done, ranking above over budget" |
| UX-152 | Gray: agent silent over 25 min. The Detail blurb names the reason ("Agent silent for ... | Yes | overview-cards.ts "A silent agent alone keeps the box LIVE and makes its Card gray with Agent silent for, the RTR, and no arrow"; project-small.ts "A silent agent's display keeps the RTR, draws no clock hand, and says how long it has been silent" |
| UX-153 | On a desktop browser the page is a centered 402 x 874 phone-width column with no bezel | Yes | overview-slots.ts "On a desktop browser the page is a centered 402 x 874 column with no bezel and no side panel"; overview-tablet.ts "A laptop's browser (fine pointer, wide screen) keeps the centered 402 x 874 column and no tablet mark" |
| UX-154 | SIGN IN: when Access refuses a poll (a redirect, 401 or 403) | Partly. 401 and 403; not a redirect | overview-health.ts "SIGN IN: Access answers 401; one reload, then the red box, grayed displays, a tap to reload", "SIGN IN: Access answers 403; one reload, then the red box, grayed displays, a tap to reload" |
| UX-155 | A project display's hero with no big RTR (small-block mode) gets 10 px of extra space ... | Yes | project-small.ts "A hero with no big RTR sits 10 px lower below the title than one with an RTR" |
| UX-167 | The Work bar takes the display's state color on every level (green, yellow, red, gray | Yes | project-sections.ts "The Work bar takes the display's color on every level; the Time bar stays neutral" |
| UX-168 | Green or yellow display: three Swimlanes rows, Ready For Work | Yes | project-lanes.ts "Swimlanes: Ready For Work, In progress and Ready for review, each with count, share and its own bar" |
| UX-169 | Each Swimlanes row shows its name, count and share, with its own bar under the row | Yes | project-lanes.ts "Swimlanes: Ready For Work, In progress and Ready for review, each with count, share and its own bar" |
| UX-170 | Inside a Card at the content minimum (101.7 px) | Yes | overview-slots.ts "Inside a Card at the content minimum: 18 px below the last blurb line, and 15.4 px above the Title line's box" |
| UX-163 | Added to the iPhone home screen | Device only: Terry's iPhone, 2026-11-14, by hand | - |
| UX-164 | Launched from the home-screen icon, the page opens full-screen (standalone) | Device only: Terry's iPhone, 2026-11-14, by hand | - |
| UX-166 | The home-screen icon is the swimcoach mark on the dark ground ... | Device only: Terry's iPhone, 2026-11-14, by hand | - |
| UX-171 | Opened from the home-screen icon, the page shows the board without a sign-in page | Device only: Terry's iPhone, 2026-11-14, by hand | - |
| UX-172 | In the home-screen app the page fills the whole screen | Device only: Terry's iPhone, 2026-11-14, by hand | - |
| UX-173 | A done milestone (`total > 0` and `finished == total` | Yes | overview-done.ts "A done milestone takes no slot and counts on the GO CODE REVIEW line, even with a stale ask" |
| UX-174 | Done still ranks above red: a done milestone with a stale `needs_me` joins the GO CODE ... | Yes | overview-done.ts "A done milestone takes no slot and counts on the GO CODE REVIEW line, even with a stale ask" |
| UX-175 | The GO CODE REVIEW line: when N >= 1 milestones are done | Yes | overview-done.ts "The GO CODE REVIEW line is slate, reads GO CODE REVIEW and the count, sits above the dots, and opens the first done display", "No GO CODE REVIEW line while nothing is done" |
| UX-176 | Every tracked milestone done: the card area reads "Nothing running." above the GO CODE ... | Yes | overview-done.ts "Every milestone done: Nothing running. above the GO CODE REVIEW line" |
| UX-177 | A project card that joins the overview grid after the first render slides in from off ... | Yes | overview-motion.ts "A project card that joins the grid slides in from off the left edge, after the cards below glide down" |
| UX-178 | A project card that leaves the overview grid (stopped, done | Partly. Only a stop; not a card that goes done or red ([B5](#b5)) | overview-motion-edges.ts "A poll that lands while a card is leaving leaves no ghost and keeps the GO CODE REVIEW line"; overview-motion.ts "A project card that leaves the grid accelerates off the right edge, then the cards below glide up" |
| UX-179 | GO TO KEYBOARD, swimcoach's own entry, moves vertically | Yes | overview-motion.ts "GO TO KEYBOARD drops in from above the card area and retracts up out of it" |
| UX-180 | The GO CODE REVIEW line, swimcoach's own, moves vertically | Yes | overview-motion.ts "The GO CODE REVIEW line rises from under the dots and sinks back under them" |
| UX-181 | One poll's motion plays in up to three phases of 0.3 s | Yes | overview-motion.ts "Exits, then one glide that resizes cards across the 3/6 boundary, then arrivals, 0.3 s each" |
| UX-183 | A change of Health box state after the first render (between LIVE, STALE, OFFLINE | Partly. LIVE, STALE, OFFLINE; not SIGN IN, the waiting box, or a change in mid-fade | status-motion.ts "LIVE to STALE: LIVE fades out over 0.3 s ease-in, then STALE fades in over 0.3 s ease-out as the displays ease into their gray", "LIVE to OFFLINE: the box and its warning line fade in together, and a new duration alone moves nothing" |
| UX-185 | The displays' gray under STALE, OFFLINE and SIGN IN eases in and out instead of ... | Yes | status-motion.ts "LIVE to STALE: LIVE fades out over 0.3 s ease-in, then STALE fades in over 0.3 s ease-out as the displays ease into their gray", "STALE to LIVE: the warning line fades out with STALE, the displays ease out of their gray, and both breaths run in step" |
| UX-186 | Nothing in the Status line moves on the first render (the page's 0.2 s fade-in covers ... | Partly. Not while the page is hidden | status-motion.ts "Nothing in the Status line moves on the first render, on a steady poll, or under reduced motion" |
| UX-187 | A project display whose project leaves the board while it is on screen (its agent sent ... | Partly. The end state, not the 0.3 s ease | project-departed.ts "A project display that leaves the board while on screen stays, dims and counts down, with its dot dimmed" |
| UX-188 | When the countdown ends, a viewer still on the departed display glides back to the ... | Partly. Not the jump under reduced motion | project-departed.ts "After 5 s the viewer is back on the overview by itself, and the departed display goes", "A viewer who moves to another display during the countdown stays there when it ends", "A tap on the notice goes back to the overview at once" |
| UX-189 | A project that comes back during the countdown makes its display live again | Yes | project-departed.ts "A project that comes back during the countdown makes its display live again" |
| UX-190 | Nothing on the overview moves (UX-177 to UX-181) on the first render (the page's ... | Yes | overview-motion-edges.ts "Nothing on the overview moves when the project display on screen goes away"; overview-motion.ts "Nothing on the overview moves under reduced motion, on a project display, or on a steady poll"; overview-warn-still.ts "Under reduced motion the cards land at once as the warning line comes and goes", "With a project display on screen no card glides for the warning line, and the overview fits on return" |
| UX-191 | Bell is a slashed icon when Alerts are off, plain when on; no text | Yes | overview-alerts.ts "The bell is a slashed gray icon on a dark disc while Alerts are off, and a bold dark bell on a light disc when on, with no text"; overview-health.ts "A long outage (1h 05m) shows the word OFFLINE alone and the Status line keeps one row" |
| UX-192 | Status line on the overview: mark and wordmark alone on the left | Yes | overview-status.ts "Status line: mark and wordmark alone on the left; Health box and bell 8 px apart on the right" |
| UX-194 | Every time on the page (chart ends | Yes | overview-status.ts "A footer's time reads H:mm with lowercase am/pm and no space, 12-hour", "Midnight and noon read 12:00am and 12:00pm, never 0:00", "Chart ends and the footer use one H:mm am/pm format" |
| UX-195 | OFFLINE with a long outage ("1h 05m") still fits | Yes | overview-health.ts "A long outage (1h 05m) shows the word OFFLINE alone and the Status line keeps one row" |
| UX-200 | Tapping the mark or the wordmark returns to the overview from any project display | Yes | project-home.ts "Tapping the mark or the wordmark returns to the overview, and does nothing on it" |
| UX-201 | The mark and wordmark, the Health box and the bell are each 34 px tall and share one ... | Yes | overview-status.ts "The mark and wordmark, the Health box and the bell are each 34 px tall, centered on one line" |
| UX-202 | Card display area starts 20.8 px below the Health box | Yes | overview-slots.ts "The Health box sits 10 px below the top and the Card display area starts 20.8 px below it" |
| UX-203 | Health box LIVE: bold white "LIVE" on `--ok-fill` `#1B6445`, breathing dot | Yes | overview-status.ts "An empty board reads LIVE with no age, a breathing dot, over the empty-state line", "An all-done board 12h 05m on reads LIVE alone, at least 35 px from the wordmark", "Health box LIVE: bold white LIVE on --ok-fill, breathing dot, and never an age" |
| UX-205 | Health box OFFLINE once 75 s pass without a poll getting a 200: dark red box | Partly. Between 70 and 80 s, not 75 exactly | overview-health.ts "LIVE holds for 75 s after the last good poll, however many polls fail; then OFFLINE, grayed, word only" |
| UX-206 | Health box LIVE, with the breathing dot and no age | Yes | overview-health.ts "When every milestone is done and polls work, the Health box is LIVE with a breathing dot" |
| UX-207 | Health box LIVE, with the breathing dot and no age | Yes | overview-status.ts "An empty board reads LIVE with no age, a breathing dot, over the empty-state line" |
| UX-208 | The Status line shows no clock: the phone's own status bar already shows the time | Yes | overview-status.ts "The Status line shows no clock; the phone's own status bar shows the time" |
| UX-209 | Mark beside the wordmark at 34 px, the bell's height, and the wordmark at 22 px | Yes | overview-status.ts "The mark is 34 px and the wordmark 22 px, and the Status line stays 52 px tall", "An all-done board 12h 05m on reads LIVE alone, at least 35 px from the wordmark" |
| UX-211 | The LIVE dot and GO TO KEYBOARD breathe in step: same 2 s `ease-in-out` cycle | Yes | overview-breath.ts "The LIVE dot and GO TO KEYBOARD breathe in step: same 2 s ease-in-out cycle, 40 cycles, same clock" |
| UX-213 | While the page is in view and has been touched in the last 30 minutes | No ([B3](#b3)) | - |
| UX-216 | The page tells a tablet from a phone and a laptop by a coarse pointer (pointer | Yes | overview-tablet.ts "On the iPad the page lays out at 752 x 1082 CSS px and shows at about 1.09", "On the phone the page carries no tablet mark and keeps its viewport", "A laptop's browser (fine pointer, wide screen) keeps the centered 402 x 874 column and no tablet mark" |
| UX-217 | On the tablet the page holds the screen wake lock for as long as it is in view | No ([B3](#b3)) | - |
| UX-219 | On the tablet (UX-216) the overview's slot grid is 4/9. One to four slots | Yes | overview-tablet-fit.ts "In the iPad's home-screen app, STALE with the GO CODE REVIEW line and nine half slots fits with no scrolling", "On the iPad's full screen, STALE with the GO CODE REVIEW line and nine half slots fits with no scrolling"; overview-tablet.ts "The iPad's 4/9 grid: one to four slots are full, each a quarter of the area; five to nine are half and fit", "On the iPad more than nine slots scroll; a slot never shrinks below its content", "On the iPad with nine half slots the dots sit fully inside the screen, above the home-bar inset" |
| UX-220 | On the tablet the page is the phone's approved design scaled up in proportion by 1.09 | Yes | overview-tablet-fit.ts "In the iPad's home-screen app, STALE with the GO CODE REVIEW line and nine half slots fits with no scrolling", "On the iPad's full screen, STALE with the GO CODE REVIEW line and nine half slots fits with no scrolling", "Turning the iPad to landscape and back keeps its scale and never shows the desktop column"; overview-tablet.ts "On the iPad the page lays out at 752 x 1082 CSS px and shows at about 1.09" |
| UX-221 | Landscape is not designed, and turned sideways the tablet MUST still work | Yes | overview-tablet-fit.ts "Turned sideways, the iPad keeps the full-screen page at its scale and the slots scroll", "Turning the iPad to landscape and back keeps its scale and never shows the desktop column"; overview-warn-still.ts "Turning the iPad while the cards glide refits them at once to where they then rest" |
| UX-222 | Alerts are on when the page opens, every time, with no tap | Partly. On at load; not that the choice is never stored | overview-alerts.ts "Alerts are on when the page opens, with no tap: the bell is the on bell" |
| UX-223 | Sound needs one tap first (browser rule | Partly. Not the return after iOS stops the audio system | overview-alerts.ts "Nothing plays before the first tap; the first tap anywhere unlocks sound, and the next new needs-you item chimes", "Before the first tap, a new needs-you item still jumps the page to the overview", "A key press unlocks sound as a tap does" |
| UX-224 | While Alerts are on and sound is not live (before UX-223's first tap | Partly. Not the 1.5 s way out, nor a bell that dims again | overview-alerts.ts "The on bell is at half strength until sound is live, then full; a first tap on the dimmed bell brings it to full on with a chime, never off", "A first tap anywhere else also brings the dimmed bell to full strength" |
| UX-225 | Yellow: no ticket moved in 45 min of work | Partly. The page only; no API case gives `stalled` as the reason ([B2](#b2)) | overview-cards.ts "Yellow Cards: Running late, Toss-up and No ticket moved each name their reason on yellow"; overview-stall.ts "The stall words fit on one line in a half slot on the phone", "The stall words fit on one line in a half slot on the ipad", "The stall words stand still between reports: page time and later polls never tick them" |
| UX-226 | Projection tiles: chance on time, with "3 landed in last 60m of work, 3 to go" | Partly. 88% and 38%; not the 1% and 99% limits ([A3](#a3)) | project-sections.ts "A projection tile gives the chance on time, with how many landed lately and how many are to go" |
| UX-227 | Projection tiles: RTR at end of block | Partly. Not the en dash for a missing value | project-sections.ts "Projection tiles give the RTR at the end of the block and the RTR trend as a signed change" |
| UX-228 | Too early to call: one tile says so and states the gates | Yes | project-sections.ts "Too early to call: one tile says so and states the gates" |
| UX-229 | Work against time: two bars, tickets done of total and hours used of allocated | Yes | project-sections.ts "Work against time has two bars: tickets done of total, and hours used of allocated", "While a ticket waits on Terry the Work bar counts it and RTR does not, and no words explain it" |
| UX-231 | RTR and everything worked out from it leave out the tickets waiting on Terry | Yes | project-sections.ts "While a ticket waits on Terry the Work bar counts it and RTR does not, and no words explain it", "With every ticket waiting on Terry the display shows no RTR and the Work bar stays" |
| UX-232 | Polling runs every 5 s against `GET /api/2026-12-15/state` | Partly. The 5 s interval; not the 8 s wait for a slow poll ([B4](#b4)). API-011 covers the retired dates | overview-health.ts "The page polls every 5 seconds, not sooner" |
| UX-233 | The LIVE dot breathes whenever the box says LIVE, and a good poll never makes it jump | Yes | overview-breath.ts "A good poll that lands mid-breath never makes the LIVE dot or GO TO KEYBOARD jump: both keep their place in the cycle", "A good poll while a finger holds the paint back makes neither breath jump, and GO TO KEYBOARD stays on the dot's clock", "The dot breathes through the LIVE window, a frozen page stops breathing by itself within 80 s of the last good poll, and the next good poll starts both breaths again" |
| UX-234 | LIVE requires both: a poll got a 200 within the last 75 s | Partly. 75 s between 70 and 80; 25 min between 24 and 26 | overview-health.ts "LIVE needs a newest report under 25 minutes old: 24 minutes is LIVE, 26 is STALE", "LIVE holds for 75 s after the last good poll, however many polls fail; then OFFLINE, grayed, word only" |
| UX-235 | The warning line fades with the Health box | Partly. Not while the page is hidden | overview-warn-glide.ts "On the phone, 6 half slots glide as the warning line comes and as it goes, whole in every frame", "On the ipad, 9 half slots glide as the warning line comes and as it goes, whole in every frame", "On the ipad-app, 9 half slots glide as the warning line comes and as it goes, whole in every frame", "The warning line going and coming while a changed board is on its exits snaps nothing", "The warning line going and coming while a changed board is on its glide snaps nothing", "The warning line going and coming while a changed board is on its arrivals snaps nothing"; overview-warn-scroll.ts "On the phone, 9 slots scrolled to the end do not jump as the warning line comes and as it goes", "On the phone, 9 slots scrolled halfway do not jump as the warning line comes and as it goes", "On the ipad, 12 slots scrolled to the end do not jump as the warning line comes and as it goes", "On the ipad, 12 slots scrolled halfway do not jump as the warning line comes and as it goes"; overview-warn-still.ts "No card glides for a first render in STALE, a new duration, or a new state whose line is as tall", "Under reduced motion the cards land at once as the warning line comes and goes", "With a project display on screen no card glides for the warning line, and the overview fits on return", "After a glide no style is left behind, and a steady poll changes nothing", "Turning the iPad while the cards glide refits them at once to where they then rest"; status-motion.ts "STALE to LIVE: the warning line fades out with STALE, the displays ease out of their gray, and both breaths run in step", "LIVE to OFFLINE: the box and its warning line fade in together, and a new duration alone moves nothing" |
| UX-236 | A retired API date: when a poll gets a 404, the page reloads once | Partly. Not that the record is apart from the sign-in reload, nor a tab with no session storage | overview-retired.ts "A 404 reloads the page once, and it comes back LIVE when the board answers", "404s that go on after the reload: OFFLINE after 75 s, never SIGN IN, and no second reload inside 5 minutes" |

### 7.2 The HTTP API

The contract's sections against `acceptance/api/cases/`. Every case listed was read in this audit. coverage.md splits the same ground into 103 statements; its dated paths and its rows on
`stalled`, trend and RTR predate API 2026-12-15 and SHOULD NOT be cited.

| `contract/api.md` | Cases | Not proved |
| --- | --- | --- |
| 1 Conventions | API-006, 012, 013, 015, 016, 021, 023 | Nothing |
| 2 Authentication | API-001 to 005 | The Worker's own check ([A14](#a14)): Access answers first |
| 3 Routes and versioning | API-006, 010, 011, 014 | `GET /` itself ([B6](#b6)) |
| 4.1 Report fields and names | API-024 to 028, 040 to 049, 151 | Nothing |
| 4.2 Check order | API-005, 020, 021, 022, 080, 120 | Nothing |
| 4.3 Identity | API-047, 048 | Nothing |
| 4.4 Storing a report | API-060 to 063, 122, 123, 127, 128, 129 | That a report is applied as one step |
| 5 Stop | API-029, 030, 064, 065 | Nothing |
| 6.1, 6.2 State fields | API-060, 063, 100 to 119, 124, 125, 130 | Nothing |
| 6.3 Metrics | API-100 to 119, 126 to 129 | The `up` bin, the 15% gate alone, the 4-sample rule, and where the call and trend cutoffs lie ([B2](#b2)) |
| 6.4 Ask | API-150, 151 | Nothing |
| 6.5, 6.6 Mode and verdict | API-100 to 119, 124, 125, 127, 150 | `over_budget`, and `stalled` as a reason ([B2](#b2)) |
| 6.7, 6.8 Feed and thresholds | API-124, 130, 131, 132 | Nothing |
| 6.9 Spark and order | API-066, 111, 112, 129, 140, 141 | Thinning of a long milestone |
| 8 Errors | API-010 to 014, 020 to 030, 080, 120, 121 | `internal`, the Worker's `unauthenticated`, and the message's capital |
| 9 Time | API-080, 120, 121, 122 | That only one exact setting turns the test clock on |
| 10 Retention | None | 14 days, and that nothing is removed on its own |

### 7.3 The command line

Every section of `contract/cli.md` (1 to 8): no black-box check. See [B1](#b1) and [A12](#a12).

### 7.4 Rules only `docs/concept.md` or `docs/brand.md` states

| Rule | Where | Check |
| --- | --- | --- |
| A poll times out after 8 s and polls never overlap | concept.md 3.1 | None ([B4](#b4)) |
| Figures are set in `tabular-nums` so they do not jitter | brand.md 4 | None |
| Orange and red boxes are `#9a3412` and `#991b1b` | brand.md 5 | overview-health.ts, the STALE, SIGN IN and 75 s cases |
| No card glides while the page is hidden | concept.md 3.1 | None ([B5](#b5)) |
| An open page reloads once on a 404 | concept.md 3.1 | overview-retired.ts, both cases |

## 8. How this was done, and what it did not cover

- **Commit:** `566aefb`. The whole of `src/` (except the generated types), `public/`, `cli/`, the spec and every case file was read, then each behavior was looked for in the spec by
  concept and by number, in several wordings. coverage.md was used as a list of questions, not as evidence.
- **Counts, made by a script from the ledger, from the case files it imports, and from this document:**

  | Count | Number |
  | --- | --- |
  | Findings written nowhere (A) | 17 |
  | Findings written but not checked (B) | 7 |
  | Groups of wrong or conflicting text (C) | 3 |
  | Defects (D) | 5 |
  | Ledger rows, all and live | 236 and 160 |
  | Live rows proved by a case | 125 |
  | Live rows partly proved | 28 |
  | Live rows proved only by hand on a device | 5 |
  | Live rows with no black-box proof | 2 |
  | UI cases, by title | 177 |
  | API cases, all and needing the test clock | 79 and 38 |

- **Measured:** one load of V1's page, for A3 and D1 to D4. The API suite was run on the
  local service of #0090 with its state replies recorded, for B2. Everything else comes from reading. The browser suite was not run.
- **`test/` was read for its assertions**, in every test file, with the set-up lines, helpers and stand-ins filtered out or skimmed. It added the caching headers and the
  missing maskable icon ([A16](#a16)) and the red display's call ([B5](#b5)), and contradicted nothing here.
- **The two schemas** were read in full. That `src/ingest/validate.ts` agrees with them on every input rests on V1's own test against Python's
  jsonschema, not on this audit.
- **Not read in full:** the API suite's selftest, and `docs/qualification/webkit-host-failures.md`, which is about test timing.
- **Not looked at:** the pixels of the running V1 on Terry's devices, the live deployment's response headers, and Windows shells.
