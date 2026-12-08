## Dropping a registered subject with no motion number leaves its old first stretch in the mirror
- where: src/gpu/numbering.ts:70 (unmetAt)
- scenario: Register a subject whose spring starts from a mutable property and draw it only on the GPU, leaving it unnumbered. Change the property and call mix.drop(subject) while keeping the GPU registration. Release deletes the patch's cached first stretch but emits no slot notification for an unnumbered subject. The mirror keeps drawing the old stretch, while the next CPU probe starts from the changed value.
- evidence: read
- severity: medium
- fix: src/gpu/mirror.ts, src/gpu/mirrors.ts, src/gpu/side.ts
- size: design
- cause: unnumbered row cache has no release invalidation
- confidence: sure

## Repeated GPU subjects keep stale motion rows after a retarget
- where: src/gpu/numbering.ts:31 (constructor)
- scenario: Register a GPU subject list [a, a], then retarget a after the first frame. Both positions represent a, but the subject and slot maps keep only the last row. The mirror rewrites row 1 and row 0 continues following the old stretch.
- evidence: read
- severity: medium
- fix: src/gpu/mirror.ts
- size: design
- cause: subject-to-row mapping drops earlier occurrences
- confidence: sure

## A failed mirror construction leaves its watch attached
- where: src/gpu/mirror.ts:58 (constructor)
- scenario: A registered subject's motion initializer throws while Numbering builds its first stretch. The constructor has already installed its listener, but the caller never receives a mirror to detach. The patch retains the failed mirror and its registered subjects and keeps sending it changes. If a previous mirror owned the watch, it also loses that watch.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: listener installed before fallible initialization
- confidence: sure

## The mirror calls motion initializers for subjects the voice cannot reach
- where: src/gpu/numbering.ts:34 (constructor)
- scenario: Register characters and scenery together, cue a motion voice only for the characters, and have its from callback read a character-only nested property. The CPU checks reach before sampling the patch. Mirror construction instead calls freshRun for every registered subject, including scenery, and can throw before the GPU reach mask is applied.
- evidence: read
- severity: medium
- fix: src/gpu/mirror.ts, src/gpu/mirrors.ts, src/gpu/prepare.ts
- size: design
- cause: eager row initialization ignores reach
- confidence: sure

## Long stagger delays defeat the precision of the mirror's release times
- where: src/gpu/mirror.ts:163 (prepare)
- scenario: Give a subject a delay of 33,554,432 ms and retarget it with a short tween at local time 0. When a frame reanchors at global voice time 33,554,433 ms, the one-millisecond-old release packs as f32(-33,554,433), which rounds to -33,554,432. The runner subtracts the delay from anchored time 0 and reads zero time since release, while the CPU is already 1 ms into the tween.
- evidence: read
- severity: low
- fix: src/gpu/run-row.ts, src/gpu/runners/motion.ts
- size: design
- cause: a voice-wide anchor leaves the full stagger delay in f32 subtraction
- confidence: sure

## Files read
src/gpu/anchors.ts
src/gpu/mirror.ts
src/gpu/numbering.ts
src/gpu/region.ts
src/gpu/run-row.ts
<!-- done: 5 findings, files read: 5 -->
