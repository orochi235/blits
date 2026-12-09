## Timing buffers survive replacement of the registered subjects until another fold or cue
- where: src/gpu/timings.ts:271 (Timings.clear)
- scenario: Fold a staggered voice over 40,000 subjects with a few distinct delays, then call `gpu.subjects([], () => ({}))` to release the crowd. `clear` drops the placement but retains the dedicated codes buffer and its voice. Dispatch on the empty list returns before timing placement, so even after the voice finishes the allocation remains until another qualifying operation or device close. Releasing the registered subjects should release the retired placement's resources.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: placement teardown leaves staging entries behind
- confidence: sure

## Timing blocks retain completed voices when the last GPU channel disappears
- where: src/gpu/timings.ts:376 (Timings.place)
- scenario: Fold a finite staggered voice on a one-channel mix, then cue an ordinary CPU-only function patch on that channel and advance past the staggered voice's end. While the CPU patch plays, eligibility has no GPU channels and dispatch returns before `place`. The map and placement retain the retired voice, delay arrays and fade origins, and any dedicated codes buffer stays allocated. The no-channel frame should retire the old timing placement.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts
- size: function
- cause: retirement depends on a subsequent nonempty GPU placement
- confidence: sure

## Stand-in refusal runs patch state initializers before falling back
- where: src/gpu/hosted.ts:106 (Hosted.setting.keep)
- scenario: Use the shader fallback pattern in `test/gpu-stand-in.test.ts` that calls `setting.keep`, with an initializer that creates and registers per-subject state. While compiling, `channel` runs that initializer for every reached, audible subject and discards the results before refusing the voice. A CPU probe initializes them again. State initialization should be deferred to the real CPU read, as it is for a weight signal that calls `keep`.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: refusal executes the initializer and continues sampling
- confidence: sure

## A rejected stand-in can commit live motion changes
- where: src/gpu/prepare.ts:88 (prepare)
- scenario: Keep a motion runner on an existing kernel, queue an untimed retarget, and cue a new shader for the same channel whose host callback calls `keep`. Reading the channel during compilation prepares the mirror and stamps or commits the retarget, then refuses the shader and falls back to a CPU-only channel. If the caller delays its first CPU probe, the motion has already been advancing from the rejected frame. An unsuccessful GPU fold should leave the retarget for the actual read.
- evidence: read
- severity: medium
- fix: src/gpu/mirror.ts, src/gpu/side.ts
- size: design
- cause: motion state is mutated during speculative preparation
- confidence: sure

## Cueing a CPU-only voice stages GPU codes for its named subjects
- where: src/gpu/timings.ts:293 (Timings.stage)
- scenario: On a GPU mix, cue ordinary function patches on large named crowds with repeated stagger delays, while drawing those voices via the CPU. The cue hook creates a dedicated GPU buffer for each voice with at least 64 KiB of codes, even when no subjects are registered or the patch cannot run on the GPU. Multiple live voices retain these buffers for their lifetime. Staging should be limited to voices and registrations that can use the uploaded codes.
- evidence: read
- severity: low
- fix: src/gpu/side.ts
- size: function
- cause: staging ignores registration and eligibility
- confidence: sure

## A staggered motion commits changes past the frame a pending arc part holds
- where: src/gpu/prepare.ts:90 (prepare)
- scenario: Give an arc an active motion part with a named subject staggered by -100 ms and a blend that makes the part visible before its start. Queue a subject change at voice time 50 ms. During that overlap, the part is pending and the CPU and shader hold voice time 0. Mirror preparation subtracts the negative stagger from the pending part's raw time and advances the motion at 100 ms. The change commits during the held frame, when it should still be pending.
- evidence: read
- severity: medium
- fix: src/gpu/mirror.ts
- size: function
- cause: motion advancement omits the pending part's held-clock rule
- confidence: sure

## Files read

src/gpu/hosted.ts
src/gpu/lay.ts
src/gpu/levels.ts
src/gpu/mirrors.ts
src/gpu/origins.ts
src/gpu/prepare.ts
src/gpu/timings.ts

<!-- done: 6 findings, files read: 7 -->
