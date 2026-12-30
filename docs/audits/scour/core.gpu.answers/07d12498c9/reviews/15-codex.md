## Probing an existing subject can run a newly registered subject's target
- where: src/gpu/met.ts:86 (Met constructor, sample)
- scenario: Fold a targeted shader for A, then call `side.subjects([A, B], fields)` and probe A before the next GPU fold. A still has a meeting mark, so the probe's clock lookup calls `Met.delay`, which rebuilds the invalidated answer table and asks the target for B. A probe of A can therefore throw an error from B's callback. Only the GPU fold or a read of B should have to ask B's target.
- evidence: read
- severity: medium
- fix: src/gpu/answers.ts
- size: function
- cause: the sampling clock lookup uses a whole-table forecast
- confidence: sure

## History keeps objects that leave GPU registration indefinitely
- where: src/gpu/answers.ts:236 (Answers.record)
- scenario: Enable bounded in-memory history and keep a looping targeted GPU voice alive. Register and fold successive batches of fresh object subjects, letting the previous batches go when updating `side.subjects()`. A subject's standing answer is held weakly in `by`, but its history is keyed strongly in `runs`. Registration never closes those runs, so their keys accumulate indefinitely even after their frames expire and the host has no references. Live answers for temporarily unregistered objects can survive in weak storage while expired history releases the engine's strong references.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: open answer history holds subject identities strongly across registration changes
- confidence: sure

## Re-registering a subject prevents rewind from restoring its earlier GPU meeting
- where: src/gpu/met.ts:158 (Met.relist)
- scenario: With tape history, fold a spring for A without CPU probes and save the frame. On a later frame drop A, remove it from GPU registration, then register it again and fold. Seek to the saved frame and call the spring's untimed `to(A, value)` before asking for a new GPU fold. `Met.back` restores the earlier voice mark, but the rejoin guard still compares it against the later fold count, so the change is queued as though A had never been met. Seeking across the drop with A continuously registered restores the earlier meeting and timestamps the same change at the sought voice time.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: subject registration replaces a historical meeting boundary with an undated fold count
- confidence: sure

## Files read

src/gpu/answers.ts
src/gpu/hosted.ts
src/gpu/met.ts
src/gpu/unread.ts

<!-- done: 3 findings, files read: 4 -->
