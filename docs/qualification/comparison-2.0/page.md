# swimcoach 1.0 against 2.0: the one page (localswim #0141)

> **Written 2026-12-18 at 5:36pm EST by the Opus comparer (Opus 5.5/high)**, from its own report and the Fable
> comparer's (Fable 5.2/medium), who worked apart. It covers 1.0 at `v1.0.0` and 2.0 at `535064f`, the end of turn 6.
> The full reports are `opus/report.md` and `fable/report.md`. The debts for 2.0's builders are in each folder's
> `findings-2.0.md`.

## The verdict

**Terry's sentence holds in part.** He hoped for "2.0 is a much cleaner codebase as nothing got bolted on, the specs
were clear and unchanging from the starting line". Both comparers answer each part with the same word:

- 2.0 is **a little cleaner**, not much cleaner.
- **A little** was bolted on.
- The specs were **mostly** right: unchanged from the start, but not clear everywhere.

Neither finds a serious debt left in 2.0. Before turn 6, 2.0's own reviewers found it no cleaner than 1.0. Turn 6's
fixes moved it ahead. The main costs are these:

- About a fifth more code.
- Complexity gathered into fewer, bigger functions.
- No linter.

## The two comparers' answers

| Question | Opus 5.5/high | Fable 5.2/medium |
| --- | --- | --- |
| 1. Is 2.0's code cleaner than 1.0's? | A little cleaner | A little cleaner |
| 2. Was anything bolted on? | A little | A little |
| 3. Specs clear, and unchanged from the start? | Mostly: unchanged, yes; clear, not everywhere | Mostly: unchanged, yes; clear, not everywhere |
| 4. What did 2.0 do worse? | Nine things | Fourteen things |
| Debts found in 2.0 at `535064f` | 18: none serious, 7 moderate, 11 minor | 32: none serious, 11 moderate, 21 minor |

**Both name these as worse in 2.0:**

- No linter, and a stray `biome-ignore` comment for a linter that is not installed.
- About 21% more code: 5,698 lines against 4,691.
- Higher complexity: the highest is 29 against 14, and 12 functions score over 10 against 4.
- The frame is one closure of about 480 lines.
- A third runtime dependency, Preact.
- The third-party notices name files and versions 2.0 does not have.

Both also rate the page's second walk of the server's verdict table a moderate debt, with no test that ties the two.
Opus counts it as the same in both versions, not worse.

**Only one comparer names these:**

| Named by | What |
| --- | --- |
| Opus | A refused sign-in's reason is not logged (`server/worker/handle.ts:282-285`); 1.0 logs it |
| Opus | The page makes about 43 requests a load against 20 (2.0's open questions, item 26) |
| Opus | A non-`GET` to 2.0's nested page-file paths gets `405` where 1.0 says `404` (item 20). This is the one visible difference besides `--version` |
| Fable | A report's decision runs inside the SQL transaction, where 1.0 decides in a pure function (`server/store/board-store.ts:149-244`) |
| Fable | About ten times the type casts: 110 against 10 |
| Fable | No unit test draws a page component |
| Fable | The command's catch-all prints an error's words without hiding the secret (`command/run.ts:34`) |
| Fable | The state read runs one query per milestone |
| Fable | Finished spikes, and a `test` environment it says only a spike uses |
| Fable | Two ways for a part to redraw between polls. Opus lists this as a minor debt, not as worse than 1.0 |

### Where the two disagree

Each answer is shown as its comparer wrote it.

| On | Opus says | Fable says |
| --- | --- | --- |
| Rollback after a migration | The rule is written: `migrations.ts:19-25` asks a migration to keep the previous build working and says a rollback past it makes every open throw. That refusal (`:92-96`) is the debt, because it stops the board even after a safe migration | "Nothing says what happens to a board if a build is put back after a migration ran" (findings 30). 1.0 keeps the old columns; 2.0 "says nothing about rolling back" |
| What was bolted on | `sc2_` table names, the versioned migrations, the refit's wait, the build's versioned preloads, the h1 click, and the pixel-fitted bell and hand | `refitAtRest`, `sc2_` table names, the WebKit slot lock, and the second copy of the verdict rule. Migrations and turn 6's other fixes were "design changes", not bolted on |
| The verdict table's copy on the page | Moderate. The copy is not forced: every input of `verdict` is in the body the page holds, so it could live in `shared/` | Moderate. The comment "accepts it and cites a review; a comment is not a guard" |
| Slot floors 101.7 and 83.5 | Not a debt: they are the contract's numbers (UX-142, UX-170) | Minor debt: measured numbers that nothing ties to the stylesheet |
| The `test` environment in `wrangler.jsonc` | Not counted. 2.0 runs there before the swap (open questions, item 7) | Minor debt: "used only by one" spike |
| CSS lines, 1.0 against 2.0 | 829 against 915, not counting blank lines | 882 against 1,076 |
| Rules switched off in 1.0 | 9 `biome-ignore` comments in scripts | 16, with the 7 in CSS |
| Specs that were unclear | 12 items of the open questions, including 4 (math only in the prototype) and 25 (where measuring the page ends) | 10 items |

## The four reviews side by side

All four reviews used the same brief. The two 2.0 reviews read `6115842`, before turn 6.

| Review | Opus 5.5/high | Fable 5.2/medium |
| --- | --- | --- |
| 1.0, first (the reviewers had seen hints) | Mostly clean. 19 debts: 0 serious, 7 moderate, 12 minor | Mostly clean. 19: 0 serious, 8 moderate, 11 minor |
| 1.0, second (no hints) | Mostly clean. 13: 0 serious, 6 moderate, 7 minor | Mostly clean. 16: 0 serious, 10 moderate, 6 minor |
| 2.0 | Mostly clean. 15: 1 serious, 5 moderate, 9 minor | Mostly clean. 18: 1 serious, 11 moderate, 6 minor |

The comparers checked 2.0's 33 review debts at `535064f`. Both agree the serious one (the store could not change) is
fixed.

| Review's debts | Checked by Opus | Checked by Fable |
| --- | --- | --- |
| Opus's 15 | 11 fixed, 3 partly, 1 open | 11 fixed, 3 partly, 1 open |
| Fable's 18 | 10 fixed, 6 partly, 2 open | 11 fixed, 5 partly, 2 open |

**Both 1.0 reviews and both 2.0 reviews name the same weak spot:** the page's motion and fitting code.

## The counts

Both comparers counted with `lizard` 1.26.1:

- **1.0:** `src/` (without generated types), `public/js/` and `cli/`. This reproduces the vision's numbers.
- **2.0:** `server/`, `shared/`, `page/` and `command/`, without tests or test support.
- **Lines** are code lines, without blanks or comments.

The two comparers agree on every number in this table.

| Measure | 1.0 | 2.0 |
| --- | --- | --- |
| Lines of code | 4,691 | 5,698 (5,433 before turn 6) |
| Of those, the page's scripts | 2,137 | 3,396 |
| Functions | 413 | 546 |
| Average complexity | 2.8 | 2.7 |
| Highest complexity | 14 | 29 (the access check) |
| Functions over 10 | 4 | 12 |
| Longest function, lines | 48 | 89 (the store's report step) |
| Rules switched off | 9 (Opus) or 16 (Fable), each with its reason | None: no linter is installed |
| Runtime dependencies | 2 (`jose`, `commander`) | 3 (`jose`, `commander`, `preact`) |

## For Terry to decide

- **Whether "a little cleaner" is enough for the swap.** The vision lets the comparison inform the decision without
  blocking it.
- **The moderate debts in either `findings-2.0.md`.** The vision says these MUST be fixed before the swap, or
  accepted by Terry by name. Both comparers rate these moderate: the third-party notices, the frame's closure, the
  verdict copy on the page and the WebKit lock. The refit's timing patch is moderate for Fable and minor for Opus.
- **Each comparer adds moderate debts of its own:**
  - Opus: the unlogged sign-in reason, rollback past a migration, and the faces kept twice in `docs/design.md`.
  - Fable: no linter, the report decision inside the transaction, the access check's complexity, the overview
    writing state while it renders, two ways to redraw, and no component tests.

**Fable comparer (Fable 5.2/medium), 2026-12-18 at 5:37pm EST:** This page represents my report fairly, with one small exception: in "The two comparers' answers", my report says the third-party notices name files 2.0 does not have, not versions. In "Where the two disagree", the rollback row quotes me correctly, and Opus is right there: I checked `server/store/migrations.ts:17-25` again and the rule is written, so my finding 30 is wrong as stated.
