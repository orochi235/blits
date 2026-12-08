## Hosted shader patches run for subjects their voice excludes
- where: src/gpu/hosted.ts:165 (Hosted.values)
- scenario: While a new shader runner compiles, cue its patch with a target that admits only subjects with usable patch input. If the JS at function throws on an excluded subject, requesting the GPU channel throws because the hosted loop calls at for every registered subject. The CPU rejects the subject before calling at, and the compiled GPU path checks the reach mask before running the shader.
- evidence: read
- severity: medium
- fix: src/gpu/prepare.ts
- size: function
- cause: hosted evaluation ignores the reach mask
- confidence: sure

## Fade curves can push the values buffer past the device binding limit
- where: src/gpu/prepare.ts:46 (roomOf)
- scenario: Cue a named staggered shader voice with a parameter table close to the storage binding limit and a nonlinear fade-in. The voice passes the values budget because roomOf only counts packed patch values. prepare then appends the curve and Regions.frame can only remove holes, so submit tries to allocate or bind an oversized values buffer instead of leaving that voice on the CPU.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: fade curve omitted from values capacity accounting
- confidence: sure

## An oversized hosted voice blanks independent GPU channels during compilation
- where: src/gpu/prepare.ts:104 (prepare)
- scenario: With a 16 MiB binding limit and 1.5 million registered subjects, start with a compiled kernel giving two scalar channels. Cue a new shader writing only one channel. Both outputs fit in 12 MB, but the hosted rows take 24 MB because they contain a flag and value for both channels. prepare rejects the entire frame, and the side returns null even for the independent channel the existing kernel can still fold.
- evidence: read
- severity: medium
- fix: src/gpu/hosted.ts, src/gpu/kernels.ts, src/gpu/stand-in.ts, src/gpu/side.ts
- size: design
- cause: stand-in capacity is checked after selecting the whole frame
- confidence: sure

## Clearing mirrors retains their previous subject list and size
- where: src/gpu/mirrors.ts:121 (Mirrors.clear)
- scenario: After folding a large registered population with a spring, replace the population with an empty list or a list used only by shader patches. clear detaches the mirrors but leaves their old subject list strongly referenced and their old length exposed. The list is only replaced by the next motion mirror, which these registrations never create.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: clear leaves the cached subject list and length intact
- confidence: sure

## Retired voices keep cue-time GPU buffers when the host does not dispatch a fold
- where: src/gpu/timings.ts:270 (Timings.stage)
- scenario: On a live GPU mix, repeatedly cue short-lived voices naming 40,000 subjects with a repeated stagger and sync them through retirement while the renderer is hidden or shows no registered subjects. Each cue adds an 80 KB GPU codes buffer and a strong voice reference. Retirement does not prune them, and the only pruning is in place, which the side never reaches without a usable dispatch. Memory grows with the number of retired voices until a fold or close.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts
- size: design
- cause: staged resource cleanup depends on dispatch
- confidence: sure

## Long staggers can start a subject early after rounding the delay
- where: src/gpu/timings.ts:96 (Block.constructor)
- scenario: Cue a forward looping shader voice with a 1,000 ms duration and a named subject delayed by 16,777,217 ms. At raw time 16,777,216 ms, the CPU still hides that subject. The stored f32 delay rounds down by 1 ms, so the kernel subtracts 16,777,216 from the rebased clock value 216, lands exactly at the rebased start, and shows the subject a millisecond early.
- evidence: read
- severity: low
- fix: src/gpu/eligible.ts, src/gpu/row-clock.ts, src/gpu/wgsl/timing.ts
- size: design
- cause: delays are rounded independently of the rebased clock
- confidence: sure

## The host runner cache grows across disposed mixes
- where: src/gpu/hosted.ts:39 (hostRunner)
- scenario: Create and close GPU mixes whose numeric channels are named for the current document or imported fields, using different channel layouts over time. Every layout adds a generated host runner to the module-wide cache in runner.ts, which never evicts it. Closing a mix releases its kernels while these generated runners and their WGSL accumulate for the lifetime of the process.
- evidence: read
- severity: low
- fix: src/gpu/runner.ts
- size: function
- cause: host runners use a permanent cache keyed by user-defined layouts
- confidence: sure

## A GPU fold that loses every channel leaves the old motion watch installed
- where: src/gpu/mirrors.ts:91 (Mirrors.place)
- scenario: Fold a spring on a mix with a single GPU channel, then cue a CPU-only function patch on that channel and leave it playing. The side returns before calling prepare, so it never calls place to drop the previous mirror. The old spring can retire and still retain its GPU listener and per-subject rows until another frame can dispatch or the side closes.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts
- size: function
- cause: mirror cleanup only runs when preparing a dispatch
- confidence: sure

## Files read

src/gpu/hosted.ts
src/gpu/lay.ts
src/gpu/levels.ts
src/gpu/mirrors.ts
src/gpu/origins.ts
src/gpu/prepare.ts
src/gpu/timings.ts

<!-- done: 8 findings, files read: 7 -->

