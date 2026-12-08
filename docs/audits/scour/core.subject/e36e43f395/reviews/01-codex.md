## Replacing one subject can retire a voice that also names undefined
- where: src/engine/subject/named.ts:36 (Named constructor)
- scenario: Cue a tagged motion voice of subject type string | undefined on the sparse array [, 'a']. The mix indexes it under both undefined and 'a'. Cue a replacement motion for 'a' only. The replacement's whole-voice check uses every on the old named list, which skips the hole preserved by slice and retires the whole voice. The original voice should continue on undefined.
- evidence: read
- severity: low
- fix:
- size: line
- cause: sparse array copied with slice
- confidence: sure

## Sharing a long subject list can change the sign of zero seen by stagger
- where: src/engine/subject/named.ts:122 (Recent.find)
- scenario: Cue a voice on a list of 1,024 distinct numbers beginning at -0, then cue another while the first is live with the same list beginning at +0. The second voice's stagger callback, if it uses Object.is or the reciprocal to distinguish the two values, receives -0 from the shared list and chooses the wrong delay. The callback should receive the value the second cue supplied.
- evidence: read
- severity: low
- fix:
- size: line
- cause: strict equality permits sharing different zero representations
- confidence: sure

## A collected first object keeps its number and owner record indefinitely in a mixed-key registry
- where: src/engine/subject/numbers.ts:55 (Numbers.take)
- scenario: A long-lived mix numbers one object and then uses only string IDs. Once the object is collected, subject(slot) returns absent, but has(slot) remains true and the owner never receives forget(slot). Taking and dropping string IDs does not revisit lone; the dead subject's slot and any associated lane records stay allocated until a second object is numbered.
- evidence: read
- severity: low
- fix:
- size: function
- cause: lazy finalizer requires a second object even when the registry has other live keys
- confidence: sure

## Renumbering can overwrite a lane value still queued for a prior pull row
- where: src/engine/subject/renumber.ts:55 (renumber)
- scenario: With a warm, fully laned mix, leave slot 1 free and pull a list in slot order 2 through 17, then 0. On a subsequent pull append a repeat of the slot-2 subject followed by a different subject at slot 18. The unchanged prefix queues a contiguous block beginning at 2. The repeated subject moves from 2 to 1 and the next subject moves from 18 to 2. At flush, the first row in the block reads the value copied over slot 2 from slot 18, while the repeated row reads the intended value from slot 1.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: lane values copied before flushing queued contiguous reads
- confidence: sure

## Files read
src/engine/subject/named.ts
src/engine/subject/numbers.ts
src/engine/subject/renumber.ts
src/engine/subject/subject.ts
<!-- done: 4 findings, files read: 4 -->
