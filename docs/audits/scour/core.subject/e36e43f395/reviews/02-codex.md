## A sparse subject list can make replacement fade a subject it did not replace
- where: src/engine/subject/named.ts:36 (Named constructor)
- scenario: Cue a tagged voice with `[, 1]` as its subjects, then replace the tag with a spring naming only 1. The short-array copy preserves the hole. Membership and iteration include undefined, but the replacement check skips the hole in `list.every` and fades the whole old voice, including its undefined subject.
- evidence: read
- severity: low
- fix: src/engine/subject/named.ts
- size: line
- cause: sparse array copied without normalization
- confidence: sure

## Renumbering can overwrite a slot an earlier queued pull row still needs
- where: src/engine/subject/renumber.ts:54 (renumber)
- scenario: Start with a warmed lane-only pull of subjects numbered 0 through 17 whose poses differ. Drop subject 16 and pull subjects 0 through 15 followed by 15, 14, and 17. The unchanged prefix queues a contiguous block from slots 0–15. The next occurrence of 15 moves it to 16, and the last row moves 17 to the now-free slot 15. The first block still reads the original contiguous slots at flush, so its row for subject 15 gets subject 17's pose.
- evidence: read
- severity: medium
- fix: src/engine/subject/renumber.ts
- size: line
- cause: deferred block copy retains a physical slot across reuse
- confidence: sure

## Reusing a long list changes the sign of zero passed to stagger
- where: src/engine/subject/named.ts:121 (Recent.find)
- scenario: Cue a dense list of 1024 distinct numbers containing +0, then cue the same list with -0 in its place and stagger `id => Object.is(id, -0) ? 100 : 0`. While the first list is held, the second cue shares it and computes zero delay from +0. With no previous matching list the second cue computes 100.
- evidence: read
- severity: low
- fix: src/engine/subject/named.ts
- size: line
- cause: cache equality loses callback-visible sign
- confidence: sure

## Files read

src/engine/subject/named.ts
src/engine/subject/numbers.ts
src/engine/subject/renumber.ts
src/engine/subject/subject.ts

<!-- done: 3 findings, files read: 4 -->
