## An untimed set shows before a sleeping mix wakes
- where: src/values/motion/motions.ts:512 (sample), src/values/motion/motions.ts:641 (read)
- scenario: Cue a linear tween from 0 to 0, probe a subject, and sync until the mix reports inert. Call the patch's untimed set(subject, 20), then call patch.read(subject) before another sync. The read applies the queued set at its provisional time and returns 20, even though set is documented to start at the next sync and the value should still be 0. A live sample that reaches the pending run also takes the peek path and can show the jump early.
- evidence: read
- severity: medium
- fix: src/values/motion/laws/changes.ts, src/values/motion/laws/chain.ts
- size: function
- cause: peek applies sleeping changes before their wake time is assigned
- confidence: sure

## A reentrant initial-value callback can number the same subject twice
- where: src/values/motion/motions.ts:281 (slot)
- scenario: In a tween's per-subject from callback, guard a one-time call to the same tween's to(subject, 20, 50). An outer set(subject, 5, 0) on a new subject calls from, and the nested to gives the subject its first slot and queues the retarget. When from returns, the outer slot gives the subject a second slot and updates the lookup to point there. A read after 50 ms never sees the nested retarget, and dropping that subject releases only the second slot.
- evidence: read
- severity: low
- fix:
- size: line
- cause: first-time numbering uses a lookup made before user callbacks
- confidence: sure

## GPU subject relisting leaves every old primitive ID in the motion's first-run cache
- where: src/values/motion/motions.ts:371 (freshRun)
- scenario: Run a long-lived GPU tween over string IDs. As rows scroll out, replace the GPU subject list with new IDs using side.subjects(), then fold the new list. Even if the list always holds 100 IDs and the CPU never probes any of them, Numbering caches a first run on the patch for each ID ever listed. Relisting discards the old mirrors, but the strong entries in the patch's Store remain. Memory grows with the total number of IDs encountered instead of the active list.
- evidence: read
- severity: medium
- fix: src/gpu/numbering.ts, src/gpu/side.ts
- size: design
- cause: unnumbered GPU runs are cached for the patch's lifetime
- confidence: sure

## Files read

src/values/motion/motions.ts

<!-- done: 3 findings, files read: 1 -->
