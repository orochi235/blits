## Large stagger code buffers survive unregistering all subjects and ending the voices
- where: src/gpu/timings.ts:271 (Timings.clear)
- scenario: Register a crowd of 32,768 or more subjects, cue named staggers with a few distinct delays, and then call `gpu.subjects([], fieldsOf)` while the same mix remains in use. Let the voices end and continue syncing and reading channels. Clearing the timing layout leaves the managed GPU code buffers and their voice references in `sent`. Empty registration skips preparation, so the ended voices are never pruned by those reads. A later staged stagger or closing the side is required to free the buffers.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: registration clears placement without releasing cached code buffers
- confidence: sure

## A staggered motion can consume a change while its arc still holds the first frame
- where: src/gpu/prepare.ts:90 (prepare)
- scenario: Give an arc a 200 ms enter and a 100 ms blend into an active spring. Name its subjects, give one a stagger of −80 ms, and queue a spring set at voice time 40 ms. Read during the blend at arc time 175 ms, before active starts. The CPU and GPU table both hold the active voice at elapsed 0. Preparation hands the mirror raw time 0, from which the mirror subtracts −80 ms, so it advances the spring through the set at 40 ms while the voice should still be showing its original first frame. Without history the released stretch can also replace the original run.
- evidence: read
- severity: medium
- fix: src/gpu/mirror.ts
- size: function
- cause: mirror preparation omits the pending voice's held-clock rule
- confidence: sure

## The stand-in gives a shader patch zero dt on every call
- where: src/gpu/hosted.ts:100 (Hosted.setting)
- scenario: Compile a GPU mix's first kernel, cue a new shader patch at mix time 0, then make its first sample after syncing to 20 ms while the new kernel is compiling. On an uncapped, unit-rate clock, a JS shader callback using `setting.dt` for its first-sample value gives 20, matching a WGSL expression using phase times the duration for that first sample. The stand-in invokes the JS callback with dt still at 0, so it uploads 0. The public setting contract gives the first sample's gap from the subject's origin.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: hosted callbacks receive a synthetic setting without subject sample timing
- confidence: sure

## Unregistering all subjects retains the hosted frame's CPU arrays
- where: src/gpu/hosted.ts:151 (Hosted.place)
- scenario: Fold a large registered crowd through a stand-in while a new shader compiles, then unregister all subjects with `gpu.subjects([], fieldsOf)`. The side skips preparation for empty registration and leaves the previous stand-in's per-voice, per-subject typed arrays referenced by `Hosted.placed`. A long-lived mix can retain the entire frame's arrays until another successful preparation or device teardown.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts
- size: line
- cause: registration teardown omits hosted placements
- confidence: sure

## Files read

src/gpu/hosted.ts
src/gpu/lay.ts
src/gpu/levels.ts
src/gpu/mirrors.ts
src/gpu/origins.ts
src/gpu/prepare.ts
src/gpu/timings.ts

<!-- done: 4 findings, files read: 7 -->
