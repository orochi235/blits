## Numbering a function subject retains it after the host lets it go
- where: src/engine/subject/numbers.ts:52 (Numbers.take)
- scenario: Use render callbacks as identity keys in a mix and probe them, then let their owning components go without dropping the keys explicitly. The subject stores use weak keys for functions, but the lane number table keeps the callbacks and their captured state alive, so those lane slots cannot be reclaimed through collection and the table grows as components come and go.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: function subjects bypass weak registration
- confidence: sure

## Renumbering a subject leaves its blend input revision at the old slot
- where: src/engine/subject/renumber.ts:74 (reblend)
- scenario: Fill a laned blend with a per-subject selector, then pull a list whose swap-removed subject leaves a free slot for the last subject. The move copies the last subject's selector value and frame stamp but leaves the removed subject's input revision at the destination. If the selector's reported input changed since the destination was last read, a subsequent lane read in the same frame rejects the moved cache entry and calls the selector again instead of sharing the already computed answer.
- evidence: read
- severity: low
- fix:
- size: function
- cause: blend cache move omits the input-revision array
- confidence: likely

## Files read

src/engine/subject/named.ts
src/engine/subject/numbers.ts
src/engine/subject/renumber.ts
src/engine/subject/subject.ts

<!-- done: 2 findings, files read: 4 -->
