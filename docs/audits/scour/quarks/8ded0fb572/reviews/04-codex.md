## An invalid live capture skips emission on every other system
- where: packages/quarks/src/drive.ts:228 (write)
- scenario: With capture set to write, attach two independent systems emitting at 10 particles per second. As in the live-capture test, replace the first system's startSpeed with its startLife before a 100 ms write. Capture throws outside the failure handling, so the valid second system misses its particle and cannot recover that elapsed time. The documented per-subject failure behavior calls for the valid system to emit before the error is rethrown.
- evidence: read
- severity: medium
- size: function
- cause: capture errors escape before per-subject failure handling
- confidence: sure

## Exact emission loses a whole particle when writes split an elapsed second
- where: packages/quarks/src/drive.ts:225 (write)
- scenario: Attach a subject with a constant host rate of one particle per second and sync at 0, 0.1, and 1000 ms without a maxDt cap. If the driver writes at every sync, it adds the represented 0.1 and 999.9 ms differences. Their exact sum is slightly below 1000 ms, so Carry emits zero. If the driver skips the middle write, mix.played is 1000 at the last write and the driver emits one. The default exact mode promises one particle for that elapsed second regardless of where writes split it.
- evidence: read
- severity: medium
- fix: packages/quarks/src/carry.ts
- size: design
- cause: elapsed time rounds in the subtraction before reaching the exact accumulator
- confidence: sure

## Reattaching the last subject during a birth captures temporary start values
- where: packages/quarks/src/drive.ts:186 (attach)
- scenario: Attach one subject to a system with default capture, authored speed 5, and pose speed 2. During a particle behavior's initialize callback, detach that subject and attach it again to the same system. Detach removes the capture while speed is temporarily 10, and attach captures 10. The current emit restores 5, but the next write emits at 20 and restores 10. Reattaching should capture the host's authored speed of 5.
- evidence: read
- severity: low
- size: design
- cause: final detach discards the canonical capture while emission is using it
- confidence: sure

## Source emitters can enter a mix whose subject type excludes them
- where: packages/quarks/src/source.ts:69 (wire)
- scenario: Make a driver from the repository's mix<Spot, Emission> pattern, where Spot requires a string id. Call driver.wire(system).at([0, 0, 0]) and cue a patch that reads its subject's id.length. The declarations accept the whole sequence, but the patch receives an Emitter with no id and throws on probe. The source API should require a mix subject type that admits emitters, as its README already requires of callers.
- evidence: read
- severity: medium
- fix: packages/quarks/src/drive.ts
- size: design
- cause: unchecked conversion of an emitter to the mix subject type
- confidence: sure

## A nested write clears the outer write's emission counts
- where: packages/quarks/src/drive.ts:223 (write)
- scenario: Queue one burst each for two attached subjects. Have the second subject's position callback flush the driver by calling write once. The outer write emits and records the first subject before calling that callback. The nested write clears emitted and returns an empty map because the outer write has already taken the queued bursts and time. The outer write emits the second subject, then returns a map that omits the first. A nested write needs to preserve the active write's result or be refused before clearing it.
- evidence: read
- severity: low
- size: function
- cause: nested writes share and clear an active result map
- confidence: sure

## Files read

packages/quarks/src/authored.ts
packages/quarks/src/carry.ts
packages/quarks/src/channels.ts
packages/quarks/src/drive.ts
packages/quarks/src/index.ts
packages/quarks/src/source.ts

<!-- done: 5 findings, files read: 6 -->
