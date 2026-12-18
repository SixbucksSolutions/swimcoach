# The comparison of 1.0 and 2.0: the brief (localswim #0141)

RFC 2119 keywords; the capitals are load-bearing.

> **Written 2026-12-18 by 2.0's architect, before the comparison started**, for turn 7 of
> [`docs/planning/2.0-plan.md`](../planning/2.0-plan.md) and section 4 of [`docs/vision-2.0.md`](../vision-2.0.md).
> Both comparers get this same brief, word for word.

## Who compares

- **Two fresh sessions, working apart:** one `Opus 5.5/high` and one `Fable 5.2/medium`, the versions that reviewed both
  code bases. Each wrote none of either code base and reviewed neither.
- **Each reads 1.0's code, so neither MAY write 2.0's code afterward** (vision section 4, rule 5).
- **2.0's architect works in a clean room** and MUST NOT read anything that describes 1.0's code. So a comparer MUST NOT
  send the architect, in a message or in its last words, anything about 1.0's code: only where its files are, and its
  answers in the words of the scale below.

## The question

Terry, 2026-12-17, said what he hoped the comparison would find: "yeah 2.0 is a much cleaner codebase as nothing got
bolted on, the specs were clear and unchanging from the starting line." **It is a claim to test, not a result to
reach.** Nobody needs a particular answer, and a "no" with its evidence is worth exactly as much as a "yes". Answer each
part on its own:

1. **Is 2.0's code cleaner than 1.0's?** One of: much cleaner, a little cleaner, about the same, a little worse, much
   worse.
2. **Was anything bolted on to 2.0?** That is, code added after the design to patch something it did not foresee,
   rather than designed in. Turn 6 was a turn of fix cards, made from 2.0's reviews: weigh what it added the same way.
   One of: nothing, a little, a lot. Name each piece.
3. **Were the specs clear, and unchanged from the start?** The contract, the schemas, the UX ledger and the black-box
   suites that both versions share. One of: yes, mostly, no. Name each change and each unclear spec, with where it is
   recorded.
4. **What did 2.0 do worse than 1.0?** Every place, however small. "Nothing" MUST NOT be written unless it was looked
   for.

Every answer MUST show its evidence: a file and line in each code base, a review's words, a commit, or a card. Where
the evidence is not enough to answer, say so rather than guess.

## What to read

Your folder is `/home/ubuntu/compare/<who>/`, where `<who>` is `opus` or `fable`. It holds two plain copies, made with
`git archive`:

| Copy | What | Commit |
| --- | --- | --- |
| `v1/` | 1.0, at the tag `v1.0.0`, which both of 1.0's reviews read | `0fde5db8148e` in `SixbucksSolutions/swimcoach` |
| `v2/` | 2.0, as it will ship: `main` after turn 6 | `535064f` in `SixbucksSolutions/swimcoach-2` |

- **The code to compare is what [the review brief](code-review-brief.md), "What to read", names**, in each copy: the
  server, the page, the command, their own tests, and the build and deploy files, without generated or third-party
  code, the black-box suites or the contract.
- **The four reviews:**
  - 1.0's first review: `/home/ubuntu/swimcoach/docs/qualification/code-review-1.0.md`.
  - 1.0's second review: `/home/ubuntu/review/out/opus.md` and `fable.md`, made as
    `/home/ubuntu/review/PREPARATION.md` says.
  - 2.0's review: `/home/ubuntu/swimcoach/docs/qualification/code-review-2.0/` (`opus.md`, `fable.md` and its
    `README.md`). **It read 2.0 at `6115842`, before turn 6.** Check every debt it names against `535064f`: fixed,
    partly fixed, or open.
- **The history, for questions 2 and 3:** `swimcoach-2`'s git history and pull requests (`gh` works on this host),
  its `BASELINE.md`, `docs/` and `design.md`, the epic card #0115 and its stories on the `swimcoach` board
  (`/home/ubuntu/swimcoach/scripts/localswim.sh card get 62728944-eac7-482c-bd46-4d8f206e5381 <n>`), and Terry's list
  of open questions, `/home/ubuntu/swimcoach/docs/planning/2.0-questions.md`.
- **The numbers** are more data, not the proof (vision section 4 gives 1.0's). You MAY measure 2.0 the same way, with
  `uv run --no-project --with lizard==1.26.1 lizard ...`, and MUST say what was counted. You MUST NOT install or run any
  other tool the copies or this host do not already have; never `npx <tool>`.

## How to work

- **Read only.** You MUST NOT change either repository, push, commit, open a pull request, or move or comment on a
  card. You MUST NOT read the other comparer's folder until you are told its report is done.
- **No credential, account ID, address or version ID** goes into anything you write.
- **Times are written `h:mmam` in EST.**

## What to write

In your own folder:

1. **`report.md`, for Terry**, at most about two printed pages: your answer to each of the four questions first, each
   in the words of its scale, then the evidence. Add a table of counts for both versions: lines, functions, average and
   highest complexity, rules switched off, runtime dependencies, and each review's debts with how many of 2.0's are
   fixed at `535064f`.
2. **`findings-2.0.md`, for 2.0's builders**: every debt you find in 2.0 at `535064f`, with its weight (serious,
   moderate or minor), its file and line, and what is wrong. **It MUST be written in terms of 2.0's code alone** (vision
   section 4, rule 5): it MUST NOT name, describe or compare 1.0's code, its files, its names, its structure or its
   approach. Write "none" if you find none.

Then end your turn. Your last words MUST say only that both files are written, where, and your four answers in the words
of the scales.

**Afterward, the Opus comparer writes the one page** (vision section 4, rule 6), once it is told the Fable report is
done: `/home/ubuntu/compare/page.md`, with the verdict, both comparers' answers side by side, the four reviews side by
side, and the counts. Where the two comparers disagree, it MUST show both and MUST NOT change either one's answer. The
Fable comparer then reads the page and adds one line at its end: whether the page represents its report fairly, and if
not, where.
