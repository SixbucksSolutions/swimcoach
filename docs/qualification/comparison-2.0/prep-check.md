# Were 1.0's and 2.0's review copies made alike? (item 24, localswim #0141)

Checked 2026-12-18 by the Opus comparer, by reading `/home/ubuntu/review/` and `/home/ubuntu/review-2.0/`; nothing changed.

- **Alike:**
  - Both are `git archive` copies with no `.git`, `.claude/`, `AGENTS.md` or `CLAUDE.md`.
  - The two reviewers of each version had byte-identical copies (`diff -rq`).
- **The hope is in both copies, alike.** Each copy's `docs/concept.md` keeps Terry's "confirm tech debt came down
  sharply" (1.0 line 994, 2.0 line 996), though `vision-2.0.md` was removed. None of the four reports mentions it.
- **Differences:**
  - 1.0's copy kept `contract/`, `acceptance/`, `third_party/` and `design/v1-reference/`. 2.0's had them removed,
    along with `docs/qualification/`, `BASELINE.md` and `baseline/`. So only 2.0's reviewers could not check what the
    contract forces.
  - 1.0's `README.md` had its sentence about 2.0 removed. 2.0's `README.md` still says "a clean room rewrite of
    swimcoach 1.0" and links 1.0's `2.0-plan.md`, and 2.0's `docs/design.md` names `vision-2.0.md` as its brief.
    Neither says what result is hoped for.
- **What each reviewer was told:**
  - 2.0's: the brief's two sections word for word, kept in `review-2.0/BRIEF-SECTIONS.md`.
  - 1.0's: what its second reviewers were told is not recorded in `/home/ubuntu/review/`, so I cannot confirm it.
- **Could it tilt the comparison? Not by a grade, as far as I can see.** The hint is the same on both sides. Without the
  contract, 2.0's reviewers may have counted a few contract-forced choices as debts. Both 2.0 reviews still set two
  aside as forced, so any tilt is slight and against 2.0.
