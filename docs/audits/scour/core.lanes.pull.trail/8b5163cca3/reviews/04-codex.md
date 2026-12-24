## Generated probe recording throws for a multi-axis channel
- where: src/engine/lanes/pull/probes.ts:210 (noterFor)
- scenario: In an environment that allows dynamic functions, sample a mix with a two-axis vector and let the mix keep the pose. The generated noter calls an unbound `numbers` identifier and throws a ReferenceError. The factory binds the helper as `n`, so the same sample works in the CSP fallback.
- evidence: read
- severity: high
- size: line
- cause: generated helper name differs from its binding
- confidence: sure

## A held mix accumulates one trail entry for every distinct batch
- where: src/engine/lanes/pull/trail.ts:91 (Trail.record)
- scenario: Pause a sampled mix and repeatedly pull singleton batches for the same persistent subject, alternating the singleton with larger batches of different subject combinations from a fixed pool. Every new list and column combination allocates a separate trail entry at the held time, even when its data is entirely superseded by later writes. With many subjects or repeated drops and replacements this grows throughout the pause instead of retaining the latest reading per subject and channel.
- evidence: read
- severity: medium
- size: design
- cause: trail retention is keyed by batch signature
- confidence: sure

## Dropping a pulled subject leaves its object strongly referenced by the trail
- where: src/engine/lanes/pull/trail.ts:191 (Trail.forget)
- scenario: Pull object subjects, advance and pull a replacement batch, then drop the original objects and leave the mix paused. The old frame keeps the dropped objects in its row list and may also keep them in its forgotten set. The weak lookup only hides the values from readers and the paused mix can hold those objects indefinitely.
- evidence: read
- severity: medium
- size: design
- cause: drop invalidates lookup without releasing row identities
- confidence: sure

## An aside pull can exempt unread rows from exception rollback
- where: src/engine/lanes/pull/pull.ts:239 (unmark)
- scenario: Prime an ordinary laned pull of A and B, then arrange a due motion change for B that the next pull's fill applies early. While the outer pull folds A on the general path, let its patch pull A and B with a recursion guard, then throw. The nested call is an aside because it includes A. Even though it keeps no samples and B never reaches the outer read, nested cleanup clears B's mark, so the outer undo skips B and its early motion change survives.
- evidence: read
- severity: medium
- size: line
- cause: aside reads clear the outer rollback marks
- confidence: likely

## A failed column conversion records a pose the caller never received
- where: src/engine/lanes/pull/pull.ts:383 (readAll)
- scenario: Enable retargets on a mix that has a valid scalar channel and a rest-less numeric array channel declared with `last<number[]>()`. Pull the scalar and array for a subject whose patch produced the array. The array column throws because it needs a declared width, but the row's whole pose has already been kept and can seed a later from-current cue despite the pull failing. Retargeting should use the last successful reading.
- evidence: read
- severity: medium
- size: function
- cause: sample published before output validation
- confidence: sure

## Seeking invalidates probe samples while retaining their nonnumeric copies
- where: src/engine/lanes/pull/probes.ts:141 (Probes.clear)
- scenario: On a history-enabled mix with lanes, probe objects with a nonnumeric payload, then seek and leave those subjects unread. The seek carries their chains forward and clears the probe epoch, but the pre-seek payload copies remain on those heads until another read, relink, drop, or collection. The invalidated samples should release their payloads at the seek.
- evidence: read
- severity: medium
- size: design
- cause: epoch reset leaves payloads on surviving heads
- confidence: sure

## Files read

src/engine/lanes/pull/probes.ts
src/engine/lanes/pull/pull.ts
src/engine/lanes/pull/sample.ts
src/engine/lanes/pull/trail.ts

<!-- done: 6 findings, files read: 4 -->
