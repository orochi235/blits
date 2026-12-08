## The stand-in calls shader patches for subjects excluded by their target
- where: src/gpu/hosted.ts:164 (Hosted.values)
- scenario: Compile a new shader runner for a voice with a target and no stagger. Its JS implementation assumes that the target's selected subjects have the fields it uses. While the runner compiles, the stand-in calls at on excluded subjects too and can throw. The normal CPU fold and the compiled kernel both check reach before calling the patch.
- evidence: read
- severity: medium
- fix: src/gpu/prepare.ts
- size: function
- cause: hosted evaluation ignores the reach mask
- confidence: sure

## Stand-in rows can exhaust the buffer budget and suppress unrelated channels
- where: src/gpu/prepare.ts:104 (prepare)
- scenario: With many registered subjects, cue a shader with a small parameter payload whose runner is still compiling. The earlier size check accepts the packed shader, but the stand-in allocates rows covering every GPU channel for each subject. When those rows exceed the binding limit, prepare rejects the entire frame, including channels the existing kernel could still fold. At a sufficiently large row count the typed-array allocation can throw before the size check.
- evidence: read
- severity: medium
- fix: src/gpu/hosted.ts, src/gpu/stand-in.ts, src/gpu/side.ts
- size: design
- cause: stand-in selection ignores its alternate storage cost
- confidence: sure

## Fade curves can push the values binding past the device limit
- where: src/gpu/prepare.ts:46 (roomOf)
- scenario: Cue a parameterized shader with a named stagger and a curved fade-in. Set its table payload to fit the device's values limit with less space left than the curve takes. Eligibility admits it, prepare appends the curve, and Regions compacts the same oversized payload. Submission attempts to bind more bytes than the device supports.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: fade curve omitted from values budget
- confidence: sure

## Staged timing buffers accumulate when no channel can dispatch
- where: src/gpu/timings.ts:345 (Timings.place)
- scenario: Keep the mix's only GPU-capable channel on the CPU with a long-running unsupported patch. Repeatedly cue and finish named staggered voices over 32,768 subjects with a few distinct delays. Each cue can stage a separate GPU codes buffer, but the side returns before prepare because it has no channels to fold, so no completed voice's buffer is freed until a usable dispatch or close.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts
- size: design
- cause: staged buffer cleanup depends on successful entry into preparation
- confidence: sure

## A rejected cue can leave a staged codes buffer behind for the life of the GPU side
- where: src/gpu/timings.ts:270 (Timings.stage)
- scenario: Inside a fitted span, try to cue an endless child with at least 32,768 named subjects and one common delay. The cue stages the codes before the span rejects the endless child. The child never enters the mix, never reaches done, and never gets a timing block. Even later successful dispatches retain the staged buffer and its voice. Repeating the rejected cue grows the retained allocations.
- evidence: read
- severity: low
- fix: src/engine/voice/cue.ts
- size: line
- cause: timing buffer allocated before cue validation completes
- confidence: sure

## A mirror that throws during construction leaves an orphaned motion watch
- where: src/gpu/mirrors.ts:81 (Mirrors.of)
- scenario: Register a subject for which a motion's initial-value callback throws. Mirror installs its watch before numbering runs the callback. The constructor throws before Mirrors.of stores the mirror, so clearing the collection or closing the GPU side cannot detach that watch. A caller retaining the motion patch also retains the failed mirror and its subject list.
- evidence: read
- severity: medium
- fix: src/gpu/mirror.ts
- size: line
- cause: watch installed before fallible initialization
- confidence: sure

## Signed zero can force an unnecessary per-subject timing layout
- where: src/gpu/levels.ts:44 (distinct)
- scenario: A stagger returns both +0 and -0, such as a delay computed by multiplying an index of zero by a signed direction. They compare equal but start probing at different hash slots. If an empty slot occurs first, the same delay is counted twice. At the 4,096-level boundary this can switch an otherwise compressed stagger to a per-subject layout and put an otherwise fitting voice over the storage limit.
- evidence: read
- severity: low
- fix:
- size: line
- cause: bitwise hash disagrees with numeric equality for signed zero
- confidence: sure

## A long-lived timing anchor can distort a short fade-in
- where: src/gpu/timings.ts:217 (Block.lay)
- scenario: Fold a looping voice at mix time 0 with one subject delayed by 16,777,217 ms and a 4 ms linear fade-in. With no clock changes, the block keeps anchor 0 and uploads that subject's origin rounded to 16,777,216. At mix time 16,777,218 the GPU computes a half-strength fade while the CPU computes one quarter. The old anchor remains in use even while the late subject is actively fading.
- evidence: read
- severity: low
- fix: src/gpu/row-clock.ts
- size: design
- cause: fade origin and frame time rounded separately against a stale anchor
- confidence: sure

## The stand-in evaluates shader patches at silent weights
- where: src/gpu/hosted.ts:164 (Hosted.values)
- scenario: A per-subject weight signal mutes subjects with no usable shader input. The CPU contribution and GPU kernel skip the patch for those subjects, but the stand-in calls JS at before applying the subject's weight. It can throw on missing input or refuse the whole standby fold when an otherwise uncalled branch uses keep or send.
- evidence: read
- severity: medium
- fix: src/gpu/prepare.ts
- size: function
- cause: hosted evaluation runs before the subject's effective weight is applied
- confidence: sure

## Motion mirror setup initializes subjects excluded by the voice
- where: src/gpu/prepare.ts:71 (prepare)
- scenario: Register a mixed list and cue a spring targeted at the subjects with a position field. Its subject-dependent initializer expects that field. prepare constructs a mirror for the full list before constructing its unread predicate. Mirror numbering calls the initializer even for excluded subjects and can throw. CPU probing checks reach first, and the kernel discards those rows.
- evidence: read
- severity: medium
- fix: src/gpu/mirrors.ts, src/gpu/mirror.ts, src/gpu/numbering.ts
- size: design
- cause: reach is checked for motion advancement but omitted from mirror initialization
- confidence: sure

## Files read

src/gpu/hosted.ts
src/gpu/lay.ts
src/gpu/levels.ts
src/gpu/mirrors.ts
src/gpu/origins.ts
src/gpu/prepare.ts
src/gpu/timings.ts

<!-- done: 10 findings, files read: 7 -->
