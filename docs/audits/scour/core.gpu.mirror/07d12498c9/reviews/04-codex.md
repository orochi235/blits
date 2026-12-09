## Retargets queued by another subject's release callback miss the current GPU fold
- where: src/gpu/mirror.ts:203 (Mirror.prepare)
- scenario: Register tween subjects A then B. Let B's previous tween finish so it has no pending or older stretch. When A's per-subject ms callback runs for a retarget at 100 ms, have it queue B's retarget at 100 ms. Fold at 150 ms. B enters the mirror's write set after the advance loop, so it uploads B's old stretch and shows the old target for that frame. CPU probes of A then B commit both changes and show B 50 ms into its new tween.
- evidence: read
- severity: medium
- fix: src/gpu/numbering.ts
- size: function
- cause: notifications raised during advancement are used only for row writes
- confidence: sure

## Dropping a pending subject from another subject's release callback can crash the GPU fold
- where: src/gpu/mirror.ts:188 (Mirror.prepare)
- scenario: Queue timed retargets for tween subjects A then B, and let an ms callback during A's release call mix.drop(B). The drop frees B's slot and clears its pending list, leaving the pending bit in the old run storage. The mirror already captured both slots and rechecked them before A ran. When it reaches B it uses the cached rows to advance the freed slot, and commit throws looking up the length of B's cleared pending list. B's row should be handled as unnumbered.
- evidence: read
- severity: medium
- fix: src/gpu/numbering.ts
- size: function
- cause: slot ownership is checked only before user callbacks run
- confidence: sure

## The first GPU mirror can retain an initial stretch dropped by a later initializer
- where: src/gpu/numbering.ts:39 (Numbering.constructor)
- scenario: Register A before B and use a spring initializer that reads each subject's starting position. In B's initializer, change A's starting position from 0 to 9 and call the mix's drop on A, following the initializer-retarget pattern in test/values/motion/gpu-mirror.test.ts. Numbering already cached A's stretch at 0. The motion patch invalidates its own first stretch on drop, but the new mirror has yet to attach its watch. A remains unnumbered, so the second pass leaves A's stale row cache in place, and the GPU still draws A at 0 instead of 9.
- evidence: read
- severity: low
- fix: src/gpu/mirror.ts
- size: function
- cause: a per-row first-stretch cache is populated before drop notifications are attached
- confidence: sure

<!-- Review note: A broad documentation search surfaced two historical audit entries about long stagger precision after the three findings above had been drafted. Neither entry informed these findings. -->

## Files read

src/gpu/anchors.ts
src/gpu/mirror.ts
src/gpu/numbering.ts
src/gpu/region.ts
src/gpu/run-row.ts

<!-- done: 3 findings, files read: 5 -->
