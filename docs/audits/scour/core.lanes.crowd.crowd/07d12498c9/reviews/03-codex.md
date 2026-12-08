## Retargeting a lodged tween changes the sample retained for the preceding fill
- where: src/engine/lanes/crowd/crowd.ts:171 (Crowd.restale)
- scenario: Probe a crowded single-subject tween while it is moving, then retarget its lodged patch before the next fill → the watcher clears READY but leaves its sample marked BARE. The patch overwrites the stretch in the same hot buffer, so the next fix reconstructs the preceding fill from the new stretch and can settle a value the probe never saw. The preceding fill's sample should be retained before the write.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: deferred sample shares mutable patch storage
- confidence: sure

## Repeated edits of one stale stretch grow the stale-row queue without a bound
- where: src/engine/lanes/crowd/crowd.ts:174 (Crowd.restale)
- scenario: Repeatedly retarget a placed crowd voice while probes are suspended → every patch write or flag change appends the same row, even though it is already stale. The queue retains one entry per notification until a fill and that fill must walk them all. The crowd needs only one queued entry per row.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: stale notifications queued without coalescing
- confidence: sure

## Signal-weighted crowd motion and keys fills leave the signal's last-read time stale
- where: src/engine/lanes/crowd/crowd.ts:360 (rows)
- scenario: Use a weight signal that depends on dt on a single-subject keys voice or tween, probe to place it, then probe in consecutive frames on the busy crowd path → the signal reads the same old record time on each packed fill, so dt grows across frames and changes the weight. Each successful read should advance the record timestamp as the ordinary keys and motion lanes do.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: signal read bookkeeping omitted from crowd fill
- confidence: sure

## A NaN weight signal poisons the crowd's motion output
- where: src/engine/lanes/crowd/crowd.ts:462 (rows)
- scenario: A placed motion's weight signal computes 0 / 0 for a frame, for example from an empty normalization range → weighed preserves NaN, the `w <= 0` guard lets it through, and a summed channel becomes NaN. The general contribution path treats that same weight as silent and leaves the other contributions intact.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: inverted positive-weight test admits NaN
- confidence: sure

## Fixing a muted tween can call its easing for a sample that was never read
- where: src/engine/lanes/crowd/bare.ts:85 (bareRows)
- scenario: Place a crowd tween with a custom easing, mute it, then probe on its next busy fill and stop it before advancing the frame → bareRows marks the zero-weight row as sampled but skips easing, and leaveCrowd calls settle, which invokes unbare to reconstruct the nonexistent sample. A silent tween should not acquire a sample or invoke its easing for that fill.
- evidence: read
- severity: low
- fix:
- size: function
- cause: sample marker installed before the silent-weight check
- confidence: sure

## Files read

src/engine/lanes/crowd/bare.ts
src/engine/lanes/crowd/crowd.ts
src/engine/lanes/crowd/placed.ts
src/engine/lanes/crowd/seat.ts

<!-- done: 5 findings, files read: 4 -->
