## Dropping one subject lets CPU probes change the target answer for other subjects
- where: src/gpu/answers.ts:76 (Answers.forget)
- scenario: Fold a target-filtered voice on A and B without CPU probes while both subjects pass its selection predicate. Change the backing selection to exclude B and call `mix.drop(A)`. This clears the entire CPU hook. A CPU probe of B then records that B is excluded, but the next GPU fold still reaches B because `unnamed` uses its saved answer before looking at the CPU record. Dropping A should invalidate A alone and leave both engines using the original B answer.
- evidence: read
- severity: medium
- size: function
- cause: single-subject invalidation removes the whole CPU hook
- confidence: sure

## An unsubmitted GPU answer can override a later CPU meeting
- where: src/gpu/answers.ts:95 (Answers.of)
- scenario: Start a loop with a selection predicate while its first GPU kernel compiles. The GPU eligibility pass caches A as reached, but no fold succeeds. Change the selection to exclude A and use a CPU probe while waiting. The CPU records A as excluded. When the kernel becomes ready, the GPU reuses its old candidate and folds A. It should take the CPU's recorded answer now that the CPU has met A.
- evidence: read
- severity: medium
- size: function
- cause: speculative candidates are reused across frames without reconciling CPU meetings
- confidence: sure

## Duplicate subject registrations can split one subject across two delays
- where: src/gpu/answers.ts:172 (Answers.answer)
- scenario: Register the same subject twice to render it in two output rows. Cue an endless staggered shader with the counting stagger used in `test/engine/voice/gpu-stagger-seek.test.ts`, which returns 40 ms on the first call and 80 ms on the second. The candidate answers the subject twice before either row is installed. The two GPU rows play at different phases, and the CPU hook reads only the first row. Both rows should use the same first answer.
- evidence: read
- severity: medium
- size: function
- cause: first-meeting answers are cached after processing all registration rows
- confidence: sure

## A motion cued at zero weight loses the timestamp of changes made while muted
- where: src/gpu/eligible.ts:53 (idle)
- scenario: Register a subject and cue a GPU-compatible tween at numeric weight 0. Read the GPU channel, then retarget the tween without an explicit time. Advance the mix and raise the weight. The idle filter prevented the tween from being marked as met, so the retarget stays untimed until the first visible fold and starts then. Probing at weight 0 on the CPU creates the subject record, so the same retarget is stamped at the call and has already progressed by the time the weight rises.
- evidence: read
- severity: medium
- size: function
- cause: idle filtering conflates skipping a sample with skipping a subject meeting
- confidence: sure

## Seeking back discards a motion meeting that already happened at the destination
- where: src/gpu/met.ts:64 (Met constructor seek listener)
- scenario: Fold a tween for a registered subject at 100 ms and 200 ms without a CPU probe, with history enabled. Seek back to the 100 ms frame, retarget without an explicit time before another read, then advance to 150 ms and fold. The 200 ms mark replaced the 100 ms one and the listener deletes it, so the retarget is stamped by the 150 ms sample instead of starting at 100 ms. A meeting made by the destination frame should still supply the clock for the retarget.
- evidence: read
- severity: medium
- size: design
- cause: only the most recent fold mark survives
- confidence: sure

## Seeking between two drops makes an unrefolded subject look met again
- where: src/gpu/met.ts:52 (Met constructor drop hook)
- scenario: Fold a motion for a registered subject, drop that subject, then drop it again during later cleanup without any intervening fold. Seek back to a frame after the first drop and before the second, then call the patch's untimed retarget before reading. The listener deletes the newer drop and exposes the old fold mark. The retarget gets a timestamp from a meeting that the first drop had already cleared, so it can progress before the subject is met again.
- evidence: read
- severity: low
- size: design
- cause: a second drop overwrites the earlier drop even when no fold intervenes
- confidence: sure

## Unregistering the last subjects leaves their old row map pinned by live voices
- where: src/gpu/answers.ts:53 (Answers.register)
- scenario: Fold a long-running target-filtered voice over a set of object subjects, then unregister all rows with `side.subjects([], fieldsOf)` and release the objects in the host. Registration replaces the index and answer caches, but the voice's installed hook still strongly references the old index and arrays. An empty list never dispatches, so the old objects and arrays stay retained for as long as the voice plays or until the side closes. The hook should preserve the answers without retaining the superseded list of objects.
- evidence: read
- severity: medium
- size: design
- cause: installed hooks retain obsolete registration maps with strong keys
- confidence: sure

## Files read

src/gpu/answers.ts
src/gpu/eligible.ts
src/gpu/met.ts
src/gpu/unread.ts

<!-- done: 7 findings, files read: 4 -->
