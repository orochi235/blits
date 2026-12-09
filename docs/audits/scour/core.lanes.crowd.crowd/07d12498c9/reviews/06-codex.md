## A crowded motion can miss a timed set queued by its own weight signal
- where: src/engine/lanes/crowd/crowd.ts:402 (rows)
- scenario: Cue a numeric tween on a single named subject. Give it a weight signal that returns 1 and, on the first read at a chosen elapsed time, calls `tween.set(subject, 50, setting.elapsed)`. Probe the subject on earlier frames so the crowd has copied its stretch. The signal queues the set and the stretch watcher marks the row stale, but `rows` read its flags before calling the signal. On the first probe of the new frame it can fold the old stretch through the closed-form path, skipping the due set. Rechecking the stretch flags would send the row through `move`, which either handles the due change or sends the probe through the general path to apply it.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: cached stretch flags across a weight callback
- confidence: sure

## Files read

src/engine/lanes/crowd/bare.ts
src/engine/lanes/crowd/crowd.ts
src/engine/lanes/crowd/placed.ts
src/engine/lanes/crowd/seat.ts

<!-- done: 1 findings, files read: 4 -->
