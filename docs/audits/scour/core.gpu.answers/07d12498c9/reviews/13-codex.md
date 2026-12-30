## GPU meeting marks accumulate indefinitely while the mix is paused
- where: src/gpu/met.ts:19 (keep)
- scenario: With in-memory history, fold a looping voice, advance to a later mix time, set the mix rate to zero, and continue syncing and drawing. The transport removes expired frames from inside the paused run while keeping earlier mix times seekable. The oldest frame therefore stays fixed and every new fold adds a meeting mark even after its frame ceases to be seekable. The fold history should stay bounded by the retained seekable state.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: pruning checks only the oldest frame and misses cuts inside the frame list
- confidence: sure

## A re-registered subject loses its historical GPU meeting on seek
- where: src/gpu/met.ts:79 (Met constructor, unheld hook)
- scenario: Fold a spring for A, save that frame, temporarily remove A from the GPU list, register it again, and fold. Seek back to the saved frame while A remains on the current list. Met.back restores the earlier voice mark, but the joined table still contains the later registration and unheld reports A as never met. A spring change issued before the next draw can then miss the voice clock that the saved frame had established.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: registration cutoffs are forward-only while voice marks rewind
- confidence: sure

## Reading an already folded spring from its target callback can recurse until the stack overflows
- where: src/gpu/met.ts:68 (Met constructor, unheld hook)
- scenario: Fold an unnamed spring for A using only the GPU, with a target predicate that accepts A and reads the spring handle's current value for A to decide whether to accept B. Extend the registration from A to A and B. While Answers.of builds the new array and calls target(B), handle.read(A) reaches the old GPU meeting mark and calls Answers.of for the same voice again. No answer is cached until the outer call finishes, so target(B) repeats. Reading A should use A's established meeting without asking B.
- evidence: read
- severity: medium
- fix: src/gpu/answers.ts
- size: function
- cause: a single-subject meeting read rebuilds the full registration's answers
- confidence: sure

## Files read

src/gpu/answers.ts
src/gpu/hosted.ts
src/gpu/met.ts
src/gpu/unread.ts

<!-- done: 3 findings, files read: 4 -->
