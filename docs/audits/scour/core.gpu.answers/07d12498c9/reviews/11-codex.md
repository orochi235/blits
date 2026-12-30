## Answers for unregistered objects remain strongly held by a long-lived voice with history
- where: src/gpu/answers.ts:223 (Answers.record)
- scenario: Keep a looping target-filtered voice and a bounded in-memory history while repeatedly replacing the GPU registration with fresh object subjects, folding each registration. When old subjects leave the registration without a mix drop, their open entries stay in the strong runs map for the lifetime of the voice. Neither expiration of the corresponding frames nor unregistering the rows releases them. Keeping an answer for a still-live object that could return does not require keeping the object itself alive.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: open dated answers hold strong subject keys
- confidence: sure

## Re-registering a subject hides its earlier GPU meeting after a seek back
- where: src/gpu/met.ts:158 (Met.relist)
- scenario: With history enabled, fold a registered spring subject and save the frame number. Temporarily remove it from the GPU list, add it back, then seek to the saved frame. The current list again contains the subject and the old fold mark survives, but the untimed join cutoff stays at the later fold. A spring read or untimed retarget before the next fold treats the subject as unheld, although the saved frame already met it.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: join cutoffs do not rewind with meeting marks
- confidence: sure

## Retargeting an established spring can ask the target for an unrelated new subject
- where: src/gpu/met.ts:83 (Met.delay)
- scenario: Fold a spring with an unnamed target over A and leave A unprobed on the CPU. Add B to the GPU list without folding, then call the spring's untimed `to(A, value)`. A's existing meeting passes the drop and join checks, but looking up its delay rebuilds the full answer and calls the target for B. If B's target throws, A's retarget throws too even though A's fold delay is already known and B has never been folded.
- evidence: read
- severity: medium
- fix: src/gpu/answers.ts
- size: function
- cause: historical meeting lookup builds a speculative answer for the whole registration
- confidence: sure

## GPU meeting history grows without bound on a paused mix with bounded in-memory history
- where: src/gpu/met.ts:28 (keep)
- scenario: Fold a spring with bounded in-memory history, advance beyond the first frame, then pause the transport at rate 0. Keep syncing and touching the mix to refold it, as a paused interactive view can do. Frames discards the older frames inside the paused run while leaving its oldest pre-pause frame in place. Meeting history appends on every new sequence and prunes only against that stationary oldest frame, so it keeps an entry for every refold for as long as the pause lasts.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: meeting pruning only sees front eviction
- confidence: sure

## Files read

src/gpu/answers.ts
src/gpu/hosted.ts
src/gpu/met.ts
src/gpu/unread.ts

<!-- done: 4 findings, files read: 4 -->
