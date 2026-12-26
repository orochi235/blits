## Replaying a blend asks its span to fit an incomplete member list
- where: src/engine/voice/cue.ts:364 (recordCue)
- scenario: Under history, blend two patches in a span with order 'together' and a custom fit that accepts the empty span and the pair of claims, but throws for one claim because the members must be fitted together. The first cue succeeds because enter fits the pair in one call. Seek before the cue and forward through it again. The first member's separate tape entry calls recue and refits with one claim, throwing on a cue that succeeded originally.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: batch cue recorded as independent voice cues
- confidence: sure

## An arc samples the reduction callback twice during a single cue
- where: src/engine/voice/cue.ts:186 (make)
- scenario: Cue an arc with a nonzero blend and a reduce callback that reads the current preference. Arc construction reads the preference to initialize stilled before take reads it again for the rest of placement. The callback runs twice even when preference is stable. If the answers differ, the arc starts with a boundary policy from one answer while the cue places against the other. One answer should govern the entire cue.
- evidence: read
- severity: low
- fix:
- size: function
- cause: arc records reduction before the cue's held reduction sample
- confidence: sure

## An unanchored replacement can retire a span child before a throwing fit aborts the cue
- where: src/engine/voice/cue.ts:217 (take)
- scenario: Give a finite-budget span a tagged glide and a second, untagged child. Let the glide start, then cue a top-level spring replacing the glide's tag. Have the span's custom fit throw when asked to refit the remaining child. The top-level replacement has no anchor or fitted owner, so take skips rehearsal. join retires the tagged glide, and retirement triggers the throwing refit before join inserts the spring. The failed cue should leave the old glide playing.
- evidence: read
- severity: medium
- fix: src/engine/voice/replaces.ts, src/engine/voice/fade.ts
- size: function
- cause: cue preflight accounts for placement fits but omits fits caused by replacement retirements
- confidence: sure

## Replacement drops initial velocity from a just-cued child
- where: src/engine/voice/replaces.ts:89 (takeover)
- scenario: Sync the mix, cue an ordinary owner, cue a tagged glide with nonzero starting velocity under it, then cue a spring replacing that tag under the same owner before probing the subject. Both children start at the current owner time. The replacement retires the glide but velocityUnder's unframed check excludes every owned voice, so the spring gets no loan. The same sequence with two top-level voices carries the glide's starting speed, as the replaces contract promises for a donor that starts at the cue.
- evidence: read
- severity: medium
- fix: src/values/motion/easing/velocity.ts
- size: function
- cause: handoff's first-sample eligibility assumes a top-level donor
- confidence: sure

## Spreading a blend selector's settings silently drops its frame gap
- where: src/engine/voice/sample-setting.ts:102 (SelectorSetting.dt)
- scenario: A blend selector forwards a snapshot with `(_subject, setting) => choose({ ...setting })`, where choose accepts a value with a numeric dt and uses it for smoothing. This typechecks because the selector receives Setting, but the spread drops dt because it is a prototype getter, so choose receives undefined. The snapshot should retain the frame gap as it does with an ordinary weight signal's setting.
- evidence: read
- severity: low
- fix:
- size: function
- cause: documented setting data exposed only as an inherited accessor
- confidence: sure

## A velocity read splits shared state between keep owners
- where: src/engine/voice/sample-setting.ts:42 (keepAside)
- scenario: A function patch keeps an object under A and keeps an index pointing to that object under B by calling keep(A, init) inside B's initializer. After a probe initializes both, its velocity callback updates the sampled A copy and reads the change through B's index. During Handle.read, each owner value is cloned independently, so B points at a different copy and the returned velocity misses the update. The read should preserve the relationship inside its private state while leaving the live object alone.
- evidence: read
- severity: low
- fix: src/engine/mix/debug/clone.ts
- size: function
- cause: independent clone traversal per keep entry
- confidence: sure

## Files read

src/engine/voice/cue.ts
src/engine/voice/replaces.ts
src/engine/voice/sample-setting.ts
src/engine/voice/writes.ts

<!-- done: 6 findings, files read: 4 -->
