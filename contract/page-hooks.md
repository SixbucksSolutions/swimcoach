# Page hooks

The names and mechanisms by which the browser suite (`acceptance/ui/`) and the live suite (`acceptance/live/`)
find things on the page, change them and watch them move. RFC 2119 keywords; the capitals are load-bearing.

- **V2's page MUST provide every hook on this page.** With them and the rest of this contract, the suites
  run on V2 unchanged. The names are V1's, and nothing else about them is a requirement of Terry's.
- **Everything else about the markup is V2's own**: every other class, id, tag and attribute, what is wrapped
  in what, the style sheets, and whether anything is drawn by script or by the server. Where a tag, a parent or
  an order is needed, the table says so; where it says nothing, V2 chooses.
- **This page names things; it does not say how they look or behave.** That is `ux-ledger.md`.
- A case MUST NOT use a hook that is not here. `npm run check` checks the names, and a reviewer MUST check the
  rest ([How the list is held](#how-the-list-is-held)).

## Reading the tables

- One hook to a row. `.nm > b` is a `b` that is a **child** of `.nm`; `.page .hero` is a `.hero` **anywhere
  inside** `.page`.
- `x > *` means that the children of `x` are exactly the ones its row names.
- `[name]` is an attribute; the row says what it holds. A hook the row calls a state is there only while the
  state holds.
- Screen parts have the names of `docs/concept.md` section 2. "The overview" is the all-projects display.

## The document

| Hook | Marks | The suite needs |
| --- | --- | --- |
| `html.loading` | State: the page is not revealed yet | There in the HTML as served, gone at the reveal, and never back. On the phone `html` then has no class at all |
| `html.tablet` | State: the page is laid out for the iPad | There on the iPad, not on a phone or a laptop |
| `meta[name=viewport][content]` | The viewport | On the phone exactly `width=device-width, initial-scale=1, viewport-fit=cover`; on the iPad the value UX-220 gives, with `viewport-fit=cover` |
| `body` | The page | Its opacity: the fade at the reveal is a CSS transition on this element |
| `body > *` | What is on the page | One visible child, `#phone` |
| `body > script` | Scripts | MAY be there; not counted as something on the page |
| `body > style` | Styles | MAY be there; not counted either |
| `#phone` | The column that holds the whole page | 402 × 874 CSS px, centered, on a laptop; the whole screen on a phone or an iPad |

## The Status line

| Hook | Marks | The suite needs |
| --- | --- | --- |
| `header` | The Status line | One on the page, outside the displays |
| `header > *` | What it holds | Three children: the mark and wordmark together, the health box, the bell |
| `header h1` | The mark and wordmark | The text `swimcoach` |
| `#brand` | The mark | A box of its own, which takes a tap |
| `h1 .word` | The wordmark | Its color is that of "swim"; takes a tap |
| `.word span` | "coach" in the wordmark | Its color |
| `#health` | The health box | Its box and colors. Its fades run on this element |
| `#health i` | The dot | Its breath and its opacity are on this element |
| `#health b` | The state's word | Its text is the word alone |
| `#health span` | The data's age, which no state shows now | There, and empty |
| `#snd[aria-label]` | The bell, a button | `Alerts on`, `Alerts off`, or `Alerts on, tap anywhere for sound` while sound waits for a tap. Its opacity is the bell's strength |
| `#snd svg` | The bell's drawing | Its `stroke-width`. Script adds it: the suite takes its first appearance as the moment the page's script started |
| `#snd svg path` | The strokes of the drawing | Two when alerts are on, three when they are off |
| `#warn` | The warning line | There in every state, with no text when there is no warning. While it glides, what shows of it is cut by `clip-path: inset()` on this element |
| `#warn[style]` | What a glide leaves behind | No `style` attribute once the glide has ended |

## The displays

| Hook | Marks | The suite needs |
| --- | --- | --- |
| `#pages` | The strip of displays | It scrolls sideways: display number n is at `scrollLeft` n times its width. The grayed look of STALE and OFFLINE (`opacity`, `filter`) is on this element. Touches are sent to it |
| `#pages[style]` | What a glide leaves behind | No `style` attribute once the glide has ended |
| `#pages > section.page` | One display | A `section`, and the only children of `#pages`. The first is the overview; then one for each milestone, in the server's order. Each scrolls down by itself |
| `section.page[style]` | What a glide leaves behind | No `style` attribute once the glide has ended |
| `.page > h2` | The project's name | Exactly the milestone's title, once on its display. The overview has no `h2` |
| `section.page.departed` | State: its milestone left the board while it was on screen | The dimming is on its children, `h2` among them, not on the display |
| `.page .gone-note` | The notice on a departed display | Its text is the whole notice. Its `class` is `gone-note` and nothing more |
| `.gone-note button` | The notice as a way back | Takes a tap |
| `#dots` | The row of dots | Outside `#pages` |
| `#dots button` | One dot | One for each display, in the same order; takes a tap and a click |
| `#dots button i` | The dot as painted | The lit one's `background-color` is `--text`; its `border-radius` is its shape |
| `#dots button.gone` | State: the dot of a departed display | The dimming is on its `i` |

## The overview

| Hook | Marks | The suite needs |
| --- | --- | --- |
| `.page .cards` | The slot grid | One, while there is a Card. Its top is the Card display area's top |
| `.cards.half` | State: half slots | |
| `--slot` | The height of one slot | Set on the `style` of `.cards`, in px |
| `.cards > .pc` | A Card, GO TO KEYBOARD included | Nothing else has this class. Its color, its breath and its glide are on this element. It takes a tap |
| `.pc .nm` | The Title line and the Detail blurb together | |
| `.nm > *` | What that holds | A `b`, and a `span` when there is a blurb |
| `.nm > b` | The Title line | Its text is the title alone, or `GO TO KEYBOARD`. It is the only `b` on the Card. Its font size glides on this element |
| `.nm > span` | The Detail blurb | Not there when there are no words. Its lines are cut with `-webkit-line-clamp` |
| `.pc .rt` | The RTR with its clock hand | Its text is the number alone. Not there when the Card shows no RTR |
| `.pc .pivot` | The point the clock hand turns on | |
| `.pc svg` | Any drawing on a Card | The clock hand and nothing else |
| `.pc svg.hand[aria-label]` | The clock hand | `Sharp up`, `Up`, `Flat`, `Down` or `Sharp down`. Not there when no hand is drawn |
| `.page .donebar` | The GO CODE REVIEW line's bar | Its move is on this element. Not there when nothing is finished |
| `.donebar .doneline` | The GO CODE REVIEW line | Its text is the whole line; takes a tap |
| `.ghost` | State: a copy of something that is leaving | On a leaving Card's copy, or on what holds it. Gone when the move ends |
| `.donebar.ghost` | State: the line's copy as it leaves | The same |
| `.page .empty` | The words where there is nothing to show | On the overview with no Card, and on a project display with no timeline yet |

## A project display

| Hook | Marks | The suite needs |
| --- | --- | --- |
| `.page .back` | The way back, `‹ All projects` | The first thing on the display; takes a tap |
| `.page h4` | A section's heading | `RTR today`, `Projection`, `Work against time`, `Swimlanes`, for each section there is |
| `.page .hero` | The hero: the large RTR and its words | One on each project display |
| `.hero .big` | The large RTR | Its text is the number alone. Not there when there is no RTR |
| `.big svg.hand[aria-label]` | Its clock hand | As on a Card |
| `.hero .lab` | The words beside the RTR | The trend, then the call |
| `.lab b` | The call | Its text is the call alone, in the display's color |
| `.page .flag` | A flag under the hero | None when there is nothing to say |
| `.flag.me` | The flag that carries the ask | |
| `.flag.st` | The flag that says the agent is silent | |
| `.page .chart` | The RTR today chart | Its box |
| `.chart polyline[points]` | The line of the day | One `x,y` pair for each sample, with white space between them. Its `stroke` is the display's color |
| `.chart line[stroke-dasharray]` | The line at 1.00 | Dashed |
| `.chart span.one` | The label of that line | The text `1.00` |
| `.page .xax` | The ends of the time axis | |
| `.xax span` | One end | Two, the start and then the end |
| `.page .tiles` | The Projection tiles | |
| `.tiles .tile` | One tile | In the order of `docs/concept.md` section 3.3 |
| `.tile small` | Its label | |
| `.tile b` | Its value | |
| `.tile span` | Its caption | |
| `.tile span > ::text` | The caption's words | One text node, so the suite can measure its last line |
| `.page .meter` | Work against time | |
| `.meter label` | A bar's name | `Work` when the milestone has tickets to count, then `Time` |
| `.meter .bar` | A bar | In the same order. Its width is the whole |
| `.meter .bar.t` | The hours bar | |
| `.bar i` | The filled part | Its width over the bar's is the share |
| `.meter .cap` | A bar's caption | In the same order |
| `.page .lanes` | Swimlanes | |
| `.lanes li` | One lane | In board order |
| `.lanes li .lt` | A lane's words | The name, the count and the share, and nothing after them |
| `.lt i` | Its swatch | Its `background-color` |
| `.lt b` | Its count | |
| `.lt span` | Its share | |
| `.lanes li .lbar` | Its own bar | Its width is the whole |
| `.lbar i` | The filled part | Its width over the bar's is the share; its `background-color` |
| `.page .stack` | The 100% bar below the lanes | |
| `.stack i` | One lane's part of it | In board order; its `background-color` |
| `.page .foot` | The footer | One on each project display |

## The palette

The suite paints a `color` with `var(...)` to learn what each of these is on the page. The values are in
`docs/brand.md` section 5. Each MUST be set where `body` can read it.

| Hook | Marks |
| --- | --- |
| `--ok` | Good news, as text |
| `--risk` | Needs attention |
| `--bad` | Terry must act, as text |
| `--dim` | Quiet text; an agent that is silent |
| `--done` | A finished milestone |
| `--text` | Text |

## Events the suite sends

It also taps, clicks, presses keys, scrolls and turns the iPad as a person would, which needs no hook.

| Event | Where | What the page MUST do |
| --- | --- | --- |
| `touchstart` | `#pages` | Take it as a finger going down on the displays. It is a plain `Event` with no `touches`, because WebKit cannot make a `Touch` |
| `touchend` | `#pages` | Take it as the finger lifting, with no `changedTouches` |
| `visibilitychange` | `document` | Poll at once when the page is visible, whatever the timer says |

A swipe is `touchstart`, a smooth `scrollBy` of `#pages`, then `touchend`: the page MUST come to rest on a
display from where it was scrolled to, and MUST NOT work the direction out from touch points.

## Browser calls the suite replaces

Each is replaced before any script of the page runs. The page MUST make the call it names, through the object
it names, at the time of use: a copy kept from another frame, or another way to the same end, is not seen.

| Replaced | By | What the page MUST do |
| --- | --- | --- |
| `Element.prototype.animate` | A recorder that then calls the real one | Start every scripted move and fade with it, on the element that moves. The keyframes are an array of objects, as below |
| `Response.prototype.json` | A recorder that then calls the real one | Read each poll's answer with it, and act on the answer in the same task |
| `window.AudioContext` | A stand-in with `createOscillator`, `createGain`, `resume`, `state`, `currentTime` and `destination` | Play the chime with one oscillator a tone, the pitch set on its `frequency` before `start()`. No context before the first tap or key |
| `window.webkitAudioContext` | The same stand-in | MAY be used where the other is missing |

## Mechanisms

No check can find these in the suite's code by name, so a person who adds or changes one MUST keep this
list by hand.

| Mechanism | What the page MUST do |
| --- | --- |
| Where it is | `GET /` serves the page. Its title is `swimcoach`, with `(n) ` before it while n milestones ask |
| The poll | Fetch exactly the state path of `api.md`, with no query, on the page's own origin. The suite answers it there, and counts the calls |
| A reload | Load `/` again as a navigation: the suite waits for the `load` event |
| The clock | The suite stops the page's clock and moves it on by hand (Playwright's `clock`). Every timer, and every time the page reads, MUST come from `setTimeout`, `setInterval`, `Date` or `performance.now()`. Moves, fades and scrolls run on the browser's own time |
| A breath | A CSS animation, not `animate()`, of 2000 ms by 40, `ease-in-out`: on `#health i`, and on the GO TO KEYBOARD Card. The suite knows a breath by those two numbers |
| A move | Made with `animate()`, so that the suite can tell it from a breath (a CSS animation) and from a CSS transition. The delay is in the call's `delay`, not in a timer |
| A Card's move | On the Card, its copy, or the `.donebar`. `transform` goes from or to `translateX(...)` or `translateY(...)`, and to `none`. A glide that resizes also has `height` in its first and last keyframes, and the `b` of the Title line has a glide of its own with `fontSize` in px |
| A change of the health box | Fades by `animate()` on `#health`, `#warn` and `#pages`, started in that order in one task. Out is `[{ opacity: 1 }, { opacity: 0 }]` and in is the reverse, as numbers. On `#pages` the keyframes hold `opacity` and `filter`, between `1` with `grayscale(0)` and `0.4` with `grayscale(1)`. The new state is written when the `finish` event of the fade-out on `#health` fires |
| Reduced motion | Read from `prefers-reduced-motion`, which the suite sets |
| A steady poll | Touch no node: the suite watches the whole document with a `MutationObserver` |
| The reveal's fade | A CSS transition on `body`, and the only one there: `opacity`, `0.2s`, `ease-in` |
| The typeface | Loaded by one `@font-face` rule with `font-display: block`, in a style sheet that `document.styleSheets` can read, from a file ending in `woff2`, `woff`, `ttf` or `otf` or from a `data:` URL, in the page or in a `.css` file. The suite holds the file back to see the page reveal without it |
| The home bar's room | `env(safe-area-inset-bottom)`, which the suite reads and the page MUST pad for |

## How the list is held

`acceptance/ui/selftest/hook-names.ts` reads the strings in the code of both suites as text, template strings and
the page script in them included, and collects every `.class`, `#id`, `--property` and `[attribute]`. It runs in
`npm run check`, with no browser. It fails, with the file and line, when:

- a name in the suites is in no table of hooks above;
- a class, an id, a custom property or an attribute in those tables is used by no case.

**What it cannot see, so a reviewer MUST look for it** in every change to a case:

- **Tags, parents and order.** It knows names, not places. `.nm > b`, `header > *`, "the second child" and an
  element's tag pass unseen, and so does a listed name used inside an element the table does not give.
- **Names put together as the case runs**, such as `"." + kind`, and names written without their mark, such as
  `el.id === "health"` or `getElementById("health")`. It does see the name in `classList.contains("loading")` and
  in `getAttribute("style")`.
- **Events** the suite sends, and **browser calls it replaces**. Each MUST have a row in its own table above.
- **What a name's value is expected to be**: the third column of the tables, and everything under
  [Mechanisms](#mechanisms).
- **A name in a sentence**: a string that starts with a capitalized word is taken for a message to a person. A
  name with the form of a file ending, a six-digit color or a command's flag is passed over too.

A case that uses one of these and is missed costs V2 one failed case and one added row here.

Until the open branches are in, a fuller reader in `acceptance/ui/selftest/hooks/` also runs. It follows names
through the code, and reads the `// Page hooks:` notes beside the lines it cannot follow.
