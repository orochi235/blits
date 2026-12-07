## Staggered fade curves can push the values binding past the device limit
- where: src/gpu/prepare.ts:51 (roomOf)
- scenario: Cue supported shader patches whose parameter tables nearly fill the device's storage binding, with staggered fade-ins using sampled easing curves → admission counts the tables and omits the curves, then prepare adds the curves to the same values buffer. Regions can remove holes but cannot shrink live data, so the oversized binding fails WebGPU validation instead of leaving enough voices on the CPU.
- evidence: read
- severity: medium
- fix: src/gpu/timings.ts
- size: function
- cause: fade curve storage omitted from admission
- confidence: sure

## A stand-in evaluates shader callbacks for subjects outside the voice's scope
- where: src/gpu/hosted.ts:164 (Hosted.values)
- scenario: Cue a shader patch only for named subjects while its kernel compiles. Its JS callback reads a property guaranteed by that named subset, and another registered subject lacks it → the stand-in invokes the callback on that unrelated subject and can throw during channel access. The regular fold skips subjects outside the named subset.
- evidence: read
- severity: medium
- fix: src/gpu/prepare.ts
- size: function
- cause: hosted evaluation ignores the reach mask
- confidence: sure

## Oversized hosted candidates allocate and evaluate every row before being rejected
- where: src/gpu/prepare.ts:113 (prepare)
- scenario: Add a new shader voice while a kernel is pending on a large registered list. The output and inputs can fit while hosted rows, which include flags and values for every GPU-capable channel per subject, exceed the per-subject binding limit → the wider stand-in allocates and fills the oversized arrays before checking their size. A fold that can use a narrower cached kernel can stall on those callbacks and allocations or fail with an allocation error before trying it.
- evidence: read
- severity: medium
- fix: src/gpu/hosted.ts
- size: function
- cause: hosted size checked after allocation and evaluation
- confidence: sure

## A rejected stand-in can commit live motion changes
- where: src/gpu/prepare.ts:85 (prepare)
- scenario: A cached stand-in can fold a motion channel and host a newly cued shader channel, but the hosted rows exceed the binding limit. Give the motion a change due at the current time and call channel access → mirror preparation commits the change before hosted capacity is checked. If the candidate is rejected and no fallback folds the motion, the motion still advanced and can discard old stretches even though that channel had no live fold.
- evidence: read
- severity: medium
- fix: src/gpu/mirror.ts, src/gpu/side.ts
- size: design
- cause: speculative preparation mutates live motion state
- confidence: sure

## A closed mix keeps its GPU side and its last host allocations alive
- where: src/gpu/engine.ts:43 (gpu.create)
- scenario: Register many subjects, fold GPU voices, and close the mix while retaining it in application state → the installed close wrapper still strongly references the side after deleting its WeakMap entry. The side retains the registration and fields callback, its values backing store, and any hosted rows left from the last fold. Those allocations remain reachable for the lifetime of the retained mix.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts
- size: function
- cause: installed teardown closure retains the closed side
- confidence: sure

## Touching a changed subject leaves its GPU shader fields stale
- where: src/gpu/buffers.ts:51 (Buffers.subjects)
- scenario: Register an object with a numeric field used by both halves of a shader patch, fold, mutate the field, and call mix.touch(subject) → CPU probing reads the new field, and GPU channel access dispatches a new fold, but the subject upload returns early because the list and field names match. The GPU continues to read the old field until the host registers the subjects again or switches field layouts.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts, src/gpu/submit.ts
- size: function
- cause: subject upload cache ignores explicit host invalidation
- confidence: sure

## Hosted voice masks can overflow a values binding that passed admission
- where: src/gpu/prepare.ts:72 (prepare)
- scenario: Keep a compiled shader voice with a parameter table near the storage binding limit, then cue a new shader voice with no parameters while the combined kernel compiles → the cached stand-in substitutes a nonempty channel mask for the new voice's zero packed values. Admission counted zero, and preparation only checks the hosted per-subject rows. The packed table and mask exceed the values binding limit even after region compaction, so the stand-in submits an invalid binding instead of yielding to another choice.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts
- size: function
- cause: admission uses native packed size for hosted values
- confidence: sure

## Files read

src/gpu/buffers.ts
src/gpu/engine.ts
src/gpu/hosted.ts
src/gpu/lay.ts
src/gpu/mirrors.ts
src/gpu/prepare.ts
src/gpu/submit.ts
src/gpu/webgpu.ts
<!-- done: 7 findings, files read: 8 -->
