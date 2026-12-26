## A failed replacement can retire a span child and leave its replacement half-adopted
- where: src/engine/voice/cue.ts:217 (take)
- scenario: Cue two children in a span with a custom fit, tag one child, and let it start. Cue an unanchored top-level spring replacing the tagged child on its only subject. Have the span's fit throw on the next request. The cue skips rehearsal because the new voice has no anchor or fitted owner. Replacing retires the donor, whose surviving sibling causes retire to refit the span. The throw escapes after the donor is marked done and before the new spring is inserted into the mix, although a failed takeover should leave the donor playing. If the replacement has an ordinary owner, join has also already adopted it.
- evidence: read
- severity: medium
- fix: src/engine/voice/replaces.ts
- size: function
- cause: rehearsal only checks fits caused by placement
- confidence: sure

## Replaying simultaneous arc replacements changes what velocity callbacks can read
- where: src/engine/voice/cue.ts:550 (recue)
- scenario: With a history tape, cue a moving tagged donor for subject A and a function patch with a velocity callback for subject B that reads A's pose via mix.probe. Simultaneous arc enter parts replace the A and B donors in that order, with separate tags. Initially both callbacks are evaluated before either donor is removed. Replay recomputes B's loan only after replaying A's replacement, so the callback on the live seek can see A's replacement pose instead of the donor pose. The public replaces contract promises the same velocities on replay.
- evidence: read
- severity: medium
- fix: src/engine/voice/replaces.ts
- size: design
- cause: batched takeovers replayed as individual cues
- confidence: likely

## Two arc parts sharing a fresh spring overwrite each other's replacement loan
- where: src/engine/voice/replaces.ts:121 (replace)
- scenario: Create a simultaneous arc enter pair using the same spring and subject. The first replaces a moving tagged glide, the second replaces an absent tag, and neither part carries a replacement tag itself. Both pass freshness validation before either joins. The first stores the borrowed velocity and the second deletes it from the shared motion before either part is sampled. The first part therefore starts without its loan. If the motion must keep one run for both voices, the conflicting pair needs to be refused before either takeover.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts
- size: design
- cause: per-voice takeover stored on a shared patch
- confidence: sure

## Arc initialization samples the reduced-motion callback outside the cue's held setting
- where: src/engine/voice/cue.ts:186 (make)
- scenario: Use a reduce callback that reads a live accessibility preference and can change its answer between calls, or instrument the callback to count reads. An arc cue reads reduce when constructing the owner, then take reads it again for placement. If those answers differ, the arc's initial stilled history and its placement use different reduced-motion states for the same cue. The intended single held answer is acquired after initialization has already read it.
- evidence: read
- severity: low
- fix: —
- size: function
- cause: reduction snapshot starts after arc construction
- confidence: sure

## Files read

src/engine/voice/cue.ts
src/engine/voice/replaces.ts
src/engine/voice/sample-setting.ts
src/engine/voice/writes.ts

<!-- done: 4 findings, files read: 4 -->
