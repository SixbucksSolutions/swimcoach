# The comparison of 1.0 and 2.0 (localswim #0141)

RFC 2119 keywords; the capitals are load-bearing.

**Turn 7's result, made on 2026-12-18 with [the brief](../comparison-brief.md)**, for section 4 of
[`docs/vision-2.0.md`](../../vision-2.0.md). Two sessions compared 1.0 at `v1.0.0` with 2.0 at `535064f`, working apart:
Opus 5.5/high and Fable 5.2/medium. The files are kept as the comparers wrote them, unedited.

| File | What | Who MAY read it |
| --- | --- | --- |
| [`page.md`](page.md) | **Terry's page**: the verdict, both comparers' answers, the four reviews and the counts side by side, and the Fable comparer's line on whether it is fair | Terry, and anyone outside 2.0's clean room |
| [`report-opus.md`](report-opus.md), [`report-fable.md`](report-fable.md) | Each comparer's answers, with the evidence | The same |
| [`findings-2.0-opus.md`](findings-2.0-opus.md), [`findings-2.0-fable.md`](findings-2.0-fable.md) | Every debt each found in 2.0 at `535064f`, written in terms of 2.0's code alone | Anyone, 2.0's builders included |
| [`prep-check.md`](prep-check.md) | Whether 1.0's and 2.0's review copies were prepared alike (2.0-questions item 24), in terms of the preparation only | Anyone |

**2.0's architect and builders MUST NOT read `page.md` or either `report-*.md`**: they describe 1.0's code (vision
section 4, rule 5). The architect checked mechanically that neither `findings-2.0-*.md` names anything of 1.0's before
reading them, and has not opened the other three.

**Both comparers gave the same four answers:** 2.0's code is a little cleaner than 1.0's; a little was bolted on; the
specs were mostly clear and unchanged; and 2.0 did worse than 1.0 in places, nine by the Opus count and fourteen by the
Fable count. Neither found a serious debt in 2.0. The Fable comparer withdrew its finding 30 (no rollback rule written)
on the page, because `server/store/migrations.ts:17-25` writes it.
