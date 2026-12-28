## Hosted patch dt skips frames probed at zero weight
- where: src/gpu/hosted.ts:176 (Hosted.values)
- scenario: While a new shader compiles, fold it through a cached kernel with a per-subject weight of 1 at mix time 0, 0 at 16, and 1 at 32. A CPU probe on each of those frames records the silent probe at 16 and gives the patch dt = 16 at 32. The hosted path skips the silent subject before recording its read time and gives dt = 32 with no cap.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: silent rows bypass the probe clock update
- confidence: sure

## A stable subject list leaves the motion registry growing for the life of the GPU side
- where: src/gpu/mirrors.ts:88 (Mirrors.of)
- scenario: Register a fixed object pool once and repeatedly cue fresh short-lived motion patches over it. After their voices and patches are collected, their WeakRef entries remain in the side's Set. The only sweep is in relist, so normal frame preparation with a fixed subject list accumulates an entry per patch indefinitely.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: weak reference entries are swept only on registration changes
- confidence: sure

## Closing after a failed shared motion fold can leave a watch attached
- where: src/gpu/mirrors.ts:94 (Mirrors.of), src/gpu/mirrors.ts:151 (Mirrors.clear)
- scenario: Cue the same bounded glide in two ordinary voices and schedule a push on a numbered subject. Make its bounds callback throw at release. The earlier mirror leaves the registry when the later one is built. During the placement callbacks the earlier mirror retakes the watch, then the release throws before the later mirror can take it back. Closing the GPU side detaches only the later mirror, leaving the externally retained patch listening to the earlier mirror and retaining its registered subjects.
- evidence: read
- severity: medium
- fix: src/gpu/mirror.ts
- size: design
- cause: a placed mirror can own a watch after leaving the teardown registry
- confidence: sure

## A failed mirror constructor can leave an unregistered subject cached on the patch
- where: src/gpu/mirrors.ts:85 (Mirrors.of)
- scenario: Register two subjects for a fresh spring whose from callback succeeds for the first subject and throws for the second. Numbering caches the first stretch before construction fails. Close the GPU side or unregister the subjects immediately after catching the error. The motion was never added to the registry consulted by relist, so the still-live patch retains the first subject and can reuse its stale initial stretch on a later registration.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: first-stretch cache ownership is registered after fallible initialization
- confidence: sure

## Hosted dt ignores recent CPU probes of a voice with shared records
- where: src/gpu/hosted.ts:186 (Hosted.values)
- scenario: With lanes enabled, cue a stateless, non-staggered shader on a sum channel. Probe a numbered subject on the CPU at mix time 16, then fold that subject through a cached stand-in at 32 while the new kernel compiles. For a voice that began at 0 and is still sharing records, the CPU's probe time is in its per-subject stamps. The hosted path looks only in voice.subjects and gives dt = 32 instead of 16 with no cap.
- evidence: read
- severity: medium
- fix: src/engine/voice/records/everyone.ts
- size: function
- cause: CPU clock lookup omits shared subject stamps
- confidence: sure

## Seeking back across a drop cannot restore the hosted subject clock
- where: src/gpu/hosted.ts:252 (Hosted.drop)
- scenario: With history enabled, host a shader for a registered subject at mix times 16 and 32 without probing it on the CPU. Drop the subject later, then seek back to the frame at 32 while the same stand-in is available. A restored stateless read should count its dt from the retained step at 16. Hosted.drop erased the record, so the hosted callback counts from the voice's original start instead.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts
- size: design
- cause: hosted drop deletes timing without a rewind record
- confidence: sure

## An unusable wide stand-in can throw before a viable narrow one is tried
- where: src/gpu/prepare.ts:140 (prepare)
- scenario: Use the wide and narrow cached kernels from test/gpu-stand-in.test.ts's nine-role case. If a hosted y callback throws when asked for a subject, prepare calls it for the wide choice before checking that choice's role count. The read of x throws even though the wide choice cannot dispatch and the narrower choice can fold x without hosting any y voice.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts
- size: function
- cause: hosted callbacks run before table acceptance
- confidence: sure

## Files read

src/gpu/hosted.ts
src/gpu/lay.ts
src/gpu/mirrors.ts
src/gpu/prepare.ts

<!-- done: 7 findings, files read: 4 -->
