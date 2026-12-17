# Code review brief, for 1.0 and for 2.0

RFC 2119 keywords; the capitals are load-bearing.

> **Written 2026-12-17 by the architect of 1.0 (localswim #0105), before any review.** Both versions of swimcoach are
> reviewed with this same brief, so that the two reviews can be compared (`docs/vision-2.0.md` section 4). "What to
> read" and "What to answer" MUST NOT be changed between them.
>
> **"Who reviews" was changed the same day, after 1.0's first review**: the reviewers had been shown hints, and Terry
> chose one reviewer of each model ("Fire up one Opus/high and one Fable/medium reviewer").

## Who reviews

- **Two reviewers for each version, working apart:** one `Opus/high` and one `Fable/medium`. Each is a fresh agent that
  wrote none of the code, and neither sees the other's report.
- **A reviewer MUST NOT be told what result anyone hopes for.** It gets the two sections below, word for word, and MUST
  NOT read this section or `docs/vision-2.0.md`.
- **So a reviewer MUST run in a session of its own, in a plain copy of the code outside any git repository**, without
  `AGENTS.md`, `CLAUDE.md`, the planning documents or the git history. A subagent is not enough: Claude Code hands it
  the project's `AGENTS.md` and the latest commit subjects by itself. That happened in 1.0's first review ([the
  result](code-review-1.0.md), "Limits of this review").
- **When 2.0 is reviewed, 1.0 MUST be reviewed again the same way**, at the tag `v1.0.0` and by the same model versions,
  so that neither the hints nor a newer model can explain a difference. The first review took each agent about 6 minutes
  or less.

## What to read

**All of the product's code:** the server, the page, the command, its own tests, and the build and deploy files. Generated
files and third-party code are left out, and so are the black-box suites and the contract, which both versions share. The
documents MAY be read to learn what the code is for.

## What to answer

1. **How clean is it?** One of: clean, mostly clean, mixed, messy. With the reasons, in a paragraph.
2. **Does it read as one design?** Say which parts look designed together, and which look added later to something not made for them. Name
   the evidence in the code, not in its history.
3. **The debts.** Tech debt is something in the code that makes the next change slower or riskier and that no requirement asks for: two
   ways of doing one thing, a leftover of a replaced decision, a rule kept in two places, parts that cannot be changed apart, a
   workaround, repeated code, a test that breaks when nothing is wrong. For each: the file and line, what it costs, the evidence, the kind,
   and a rating.

   | Rating | Means |
   | --- | --- |
   | Serious | It has caused a defect, or a likely change cannot be made safely without fixing it first |
   | Moderate | It slows a likely change, or has to be explained to each new reader |
   | Minor | Untidy, with no real cost |

   The kind is **bolted on** (added to a design not made for it), **leftover** (its reason is gone), or **other**.
4. **Three changes, tried in the head.** For each, list the files that change and say how hard it is: easy, moderate, hard.
   - The server tells the open page of a change, so that the page stops polling.
   - A report gets one more lane.
   - The card shows one more line of text.
5. **What is good** and worth keeping as a practice.

**Every claim MUST be checked in the code before it is written.** A debt that cannot be shown by file and line MUST be left
out. Finding few is a fine result; the list MUST NOT be padded.
