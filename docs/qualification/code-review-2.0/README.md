# 2.0's code review (localswim #0138)

RFC 2119 keywords; the capitals are load-bearing.

**Two reports on swimcoach 2.0's code, made on 2026-12-18 with [the brief](../code-review-brief.md)**, for the
comparison of `docs/vision-2.0.md` section 4. They are kept here as each reviewer wrote them, unedited.

| Report | Reviewer | Verdict | Debts |
| --- | --- | --- | --- |
| [`opus.md`](opus.md) | Opus 5.5/high | Mostly clean | 15: 1 serious, 5 moderate, 9 minor |
| [`fable.md`](fable.md) | Fable 5.2/medium | Mostly clean | 18: 1 serious, 11 moderate, 6 minor |

## How they were made

- **The code:** `SixbucksSolutions/swimcoach-2` at `611584283e9c10ae89010503258a0b76cb1cf7d9`, main at the end of
  turn 4. Turn 5's card #0139 changes the look and removes CI's claims step after this commit.
- **Each reviewer was a session of its own**, not a subagent, working alone in its own plain copy made with
  `git archive`, outside any git repository. Removed from each copy: `AGENTS.md`, `CLAUDE.md`, `BASELINE.md`,
  `baseline/`, `acceptance/`, `contract/`, `third_party/`, `design/v1-reference/` and `docs/qualification/`.
- **Each was given only the brief's "What to read" and "What to answer", word for word**, plus where to write its
  report, and told to read nothing outside its own copy. Neither was told what result anyone hopes for. Each wrote its
  report in under 10 minutes.
- **The models are the versions of 1.0's second review** (T01-S05), so that review stands.
- **1.0's copy was prepared as `/home/ubuntu/review/PREPARATION.md` says, which 2.0's architect MUST NOT read.** These
  copies were made from the brief alone; whether the two were made alike is item 24 of
  [`2.0-questions.md`](../../planning/2.0-questions.md).

2.0's builders MAY read these reports: they describe 2.0's code. Turn 6's fix cards come from them and from #0139's
`docs/proofs/look.md`.
