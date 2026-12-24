## Numbering a callable subject keeps it alive
- where: src/engine/subject/numbers.ts:55 (Numbers.take)
- scenario: Use a long-lived motion patch in a mix typed with object subjects, probe successive function objects as subjects, and let the host release those functions. The patch's subject store uses weak keys for functions, but Numbers keeps the functions directly in refs and never registers them for collection. The functions and their run slots accumulate as new subjects arrive. A callable subject should have the same weak lifetime as any other object subject.
- evidence: read
- severity: low
- size: line
- cause: reference classification excludes callable objects
- confidence: sure

## Files read

src/engine/subject/named.ts
src/engine/subject/numbers.ts
src/engine/subject/renumber.ts
src/engine/subject/subject.ts

<!-- done: 1 findings, files read: 4 -->
