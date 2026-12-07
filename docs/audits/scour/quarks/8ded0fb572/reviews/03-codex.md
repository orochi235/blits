## The exact carry can hang before it calls the particle system
- where: packages/quarks/src/carry.ts:43 (Carry.take)
- scenario: A rate of 2 ** 55 * 1000 and a 1000 ms played interval are both finite and pass the driver's guard. The initial count is 2 ** 55, at which n + 1 rounds back to n. The second correction loop keeps testing the same reached threshold forever. An out-of-range emission should fail or be bounded without hanging.
- evidence: read
- severity: low
- size: function
- cause: correction loop assumes each integer increment is representable
- confidence: sure

## A large finite rate can permanently poison the exact carry
- where: packages/quarks/src/carry.ts:13 (twoProduct)
- scenario: An attached rate callback returns 1e302 for one 1 ms frame, then returns 1000. The first product passes the driver's finiteness check, but SPLIT times the rate is infinite and the residual becomes NaN. Both carry parts become NaN and every later write passes a NaN count into the emission path instead of resuming at the normal rate.
- evidence: read
- severity: low
- fix: packages/quarks/src/drive.ts, packages/quarks/src/carry.ts
- size: function
- cause: the split can overflow even when the product is finite
- confidence: sure

## Dropping the last subject during emission can leave its system scaled
- where: packages/quarks/src/drive.ts:215 (detach)
- scenario: With capture set to write, a particle behavior drops its emitter on the first particle, as a one-shot effect might. Its system has already been scaled. Detach skips restore in this mode and removes the system from the map that write's finally block walks. The host gets a system left scaled, and reattaching captures the scaled values as authored.
- evidence: read
- severity: medium
- size: function
- cause: restoration depends on the live attachment registry
- confidence: sure

## A subject's position callback can see the preceding subject's scaled generator
- where: packages/quarks/src/drive.ts:142 (emit)
- scenario: Two subjects share a system with authored speed 5. The first emits at speed multiplier 3. The second computes its placement from the system's startSpeed in its at callback, which reads 15 instead of 5 because restoration waits until the entire batch ends.
- evidence: read
- severity: medium
- size: function
- cause: temporary generator values survive past the individual emission
- confidence: sure

## An emission failure can leave live particles absent from the emitted counts
- where: packages/quarks/src/drive.ts:278 (write)
- scenario: A behavior throws during a subject's multi-particle burst. Quarks has already added the particle whose initialization threw, as the existing drive test documents, and may have added earlier particles too. The driver reports no count for that subject and leaves its particles alive, even though its documented failure behavior says those particles are dropped.
- evidence: read
- severity: medium
- fix: packages/quarks/src/drive.ts, packages/quarks/README.md
- size: design
- cause: the driver treats a particle system emission as atomic
- confidence: sure

## Empty burst tag registries accumulate on a live mix
- where: packages/quarks/src/drive.ts:98 (drainers)
- scenario: An effect manager creates and drops drivers with per-effect burst tags on a persistent mix. Detaching the last subject deletes its map from the tag's set, but each unique tag and empty set remain reachable until the mix dies. Repeating the effect leaks registry entries.
- evidence: read
- severity: low
- size: function
- cause: tag registry entries are installed eagerly and never pruned
- confidence: sure

## Tagged burst delivery depends on write order when drivers share a subject
- where: packages/quarks/src/drive.ts:258 (write)
- scenario: Attach the same subject to two drivers on one mix and tag to emit into two different systems. A tagged burst queued for the subject goes entirely to whichever driver writes first, so reversing write order moves the effect to a different system. The attachment API permits this ownership ambiguity without rejecting it or defining predictable routing.
- evidence: read
- severity: low
- size: design
- cause: the drainer's local binding wins before other bindings are considered
- confidence: likely

## Speed scaling can also change the particle's start rotation
- where: packages/quarks/src/authored.ts:39 (Authored.capture)
- scenario: Give a billboard system the same ConstantValue(1) for startSpeed and startRotation, alongside separate size and life generators. A speed multiplier of 2 mutates that shared generator, so new particles read 2 for their start rotation as well as their speed. The driver's alias check only compares speed, size, and life.
- evidence: read
- severity: medium
- size: function
- cause: alias detection excludes other generator fields consumed at birth
- confidence: likely

## Drivers reject custom-only kits even for host rates and explicit bursts
- where: packages/quarks/src/drive.ts:112 (drive)
- scenario: Build a mix whose pose is { heat: number } and use attach's own rate or burst to emit. There is no need for any of the driver's pose fields, and the runtime handles their absence, but the generic constraint rejects the pose because it shares no properties with Partial<Emission>.
- evidence: read
- severity: medium
- size: function
- cause: the weak pose constraint requires an overlapping field
- confidence: sure

## Write-time capture stops checking world-space mode after attachment
- where: packages/quarks/src/authored.ts:35 (Authored.capture)
- scenario: Attach a world-space system with write-time capture, then switch its worldSpace setting off while tuning it. The next write still supplies world coordinates as the birth matrix, although the driver's own validation requires world-space mode for that placement. The refreshed capture should refuse the incompatible system before emission.
- evidence: read
- severity: low
- size: function
- cause: world-space validation is only performed by the constructor
- confidence: likely

## Files read
packages/quarks/src/authored.ts
packages/quarks/src/carry.ts
packages/quarks/src/channels.ts
packages/quarks/src/drive.ts
packages/quarks/src/index.ts
packages/quarks/src/source.ts

<!-- done: 9 findings, files read: 6 -->
