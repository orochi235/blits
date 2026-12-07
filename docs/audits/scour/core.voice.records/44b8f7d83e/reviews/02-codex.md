## Touching a shared patch changes its dt within the same frame
- where: src/engine/voice/records/everyone.ts:138 (open)
- scenario: Cue a stateless callback writing a sum channel and returning setting.dt, then sample the same subject at mix times 10 and 20 with the voice starting at 0. After touch(subject) at 20, probe again. The shared record has probed=20 but open resets stepped to 0, and prime only updates stepped when probed is strictly earlier than now, so the callback sees dt=20 instead of the dt=10 that a private record preserves for the reread.
- evidence: read
- severity: medium
- size: function
- cause: shared stamps omit the previous sample time
- confidence: sure

## Dropped subjects leave their waiting records on the voice
- where: src/engine/voice/records/held.ts:276 (waits)
- scenario: Probe subjects of a voice that freezes before a future start, then drop them before the start. Every record stays in voice.early after dropIn removes it from voice.subjects. Repeating with fresh subjects while the clock is paused before the start grows this list indefinitely and retains patch state from each dropped subject. The doubling prune only checks the origin time, which has yet to pass for any of these records.
- evidence: read
- severity: medium
- fix: src/engine/voice/fade.ts
- size: function
- cause: record removal leaves the waiting list entry live
- confidence: sure

## Dropping a subject can prevent a shared voice from finishing a fade at rest
- where: src/engine/voice/records/everyone.ts:218 (unsight)
- scenario: Probe A and B through a fresh sharing voice, drop A, then call fade({ at: 'rest' }) without a deadline. The lane's forget hook clears A's sight bit but leaves seen at 2. The fade unshares the voice and B inherits its slot without incrementing seen. Even once B rests, restedCount is 1 and the retirement check keeps waiting for a second subject that has already been dropped.
- evidence: read
- severity: medium
- fix: src/engine/mix/hosts.ts
- size: function
- cause: forgetting a sight bit leaves the active-subject count inflated
- confidence: sure

## A historical read reruns a target that already rejected the subject
- where: src/engine/voice/records/chain.ts:173 (heldAt)
- scenario: Enable history, cue a voice with target reading membership in a Set, and probe A while the Set excludes it. Advance the mix, add A to the Set without dropping it, then project to a time after that probe and before the current frame. heldAt calls aimsAt even though the live record already contains a negative answer and there is no parting event. It treats the cached answer as missing, so projection can include a voice that the live fold still excludes. The predicate is documented to run on first sight and retain its answer.
- evidence: read
- severity: medium
- size: function
- cause: cached target rejection is mistaken for a record left by a parting
- confidence: sure

## A named voice cued during first sight can be omitted from that subject's chain
- where: src/engine/voice/records/chain.ts:90 (linkAll)
- scenario: Use lanes: false and cue a general looping voice whose target callback cues a second looping voice with subjects: [A] the first time it sees A. On the first probe of A, linkAll has already captured the absence of a named list. changed for the second voice finds no stored head for A to invalidate and does not advance mix.version, so relink installs a chain marked current that omits the new voice. Later probes of A still omit it until another change invalidates the chain.
- evidence: read
- severity: low
- size: function
- cause: subject-local invalidation misses a chain under construction
- confidence: sure

## Files read

src/engine/voice/records/chain.ts
src/engine/voice/records/everyone.ts
src/engine/voice/records/held.ts
src/engine/voice/records/record.ts
src/engine/voice/records/relink.ts
src/engine/voice/records/unreached.ts

<!-- done: 5 findings, files read: 6 -->
