## Numbering a function subject keeps it alive after the host releases it
- where: src/engine/subject/numbers.ts:55 (Numbers.take)
- scenario: Use render callbacks as identity keys in a long-lived laned mix, probe them, then discard them as the rendered items are replaced. After the mix clears its temporary probe references, the per-subject Store's weak keys would let the callbacks go. Numbers stores the callbacks themselves in refs and never registers them for collection, so the callbacks, their captured state, and their lane slots accumulate unless the host explicitly drops them.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: the weak-reference check omits functions
- confidence: sure

## Files read

src/engine/subject/named.ts
src/engine/subject/numbers.ts
src/engine/subject/renumber.ts
src/engine/subject/subject.ts

<!-- done: 1 findings, files read: 4 -->
