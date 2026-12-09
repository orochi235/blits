## Bounded voices can stay alive indefinitely after a fade at rest
- where: src/engine/lanes/off.ts:32 (markReach)
- scenario: Pull two plotted subjects repeatedly with a numeric lane on x and a looping, stateful bounded patch on y. Let the patch meet both subjects inside its ball at positive weight, move the ball away, and pull until both reported weights are zero and their read records have been pruned from the bound map. Call fade({ at: 'rest' }) on the y voice without a deadline, then keep pulling the same subjects. The refreshed mask still treats the voice as affecting only subjects in the ball or with remembered weights. The optimized pull skips the y voice on both subjects, so contribution never settles either record and the next sync cannot retire the voice. Reading both records on the general path outside the ball would settle them.
- evidence: read
- severity: medium
- fix: src/engine/lanes/off.ts
- size: line
- cause: bounded reach omits fade-at-rest bookkeeping outside the bound
- confidence: sure

## Files read

src/engine/lanes/off.ts
src/engine/lanes/qualify.ts

<!-- done: 1 findings, files read: 2 -->
