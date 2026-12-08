## Long staggers can show a subject before its delay expires
- where: src/gpu/row-clock.ts:46 (rowClock)
- scenario: A looping 1000 ms voice with a subject delayed 18,000,001 ms reaches raw time 18,000,000 ms. The rebased row contains clock 0 and start -18,000,000. The f32 timing block rounds the delay to 18,000,000, so the GPU sees the subject at its start and shows phase 0. The CPU sees raw time -1 ms and hides the subject until its delay expires.
- evidence: read
- severity: low
- fix: src/gpu/timings.ts, src/gpu/wgsl/timing.ts
- size: design
- cause: absolute delays discard milliseconds before subtraction from the rebased clock
- confidence: sure

## Dropping a subject leaves its GPU weight-signal clock active
- where: src/gpu/reads.ts:184 (Reads.read)
- scenario: Cue a looping voice at 0 with a weight of `(_, s) => s.dt / 100`, fold a registered subject at 20 ms, then call `mix.drop(subject)` at 40 ms and fold it again without changing the registration list. The CPU drops the subject's record and the fresh read counts 40 ms from the voice origin. The GPU retains the previous 20 ms probe and supplies 20 ms, producing half the expected weight.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts, src/gpu/met.ts
- size: function
- cause: per-subject read history ignores the mixer drop hook
- confidence: sure

## Owner level changes leave GPU children at the old weight until a new mix frame
- where: src/gpu/weight.ts:39 (ownerRead)
- scenario: Fold a child whose owner is weighted by `level(0.25)`. Set the level to 0.75 and request the channel again without syncing. The level changes the input revision and the GPU side dispatches again, but the owner cache returns 0.25 because the mix frame has not changed. The same level used directly on the child is resampled and takes effect immediately.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: owner sample cache key omits the input revision
- confidence: sure

## Missing shader subject fields can upload inherited functions as NaN
- where: src/gpu/buffers.ts:57 (Buffers.subjects)
- scenario: Declare a numeric shader field named `toString` and omit it from the ordinary object returned by `fieldsOf` for one subject. The lookup reads `Object.prototype.toString`, and the typed array converts that function to NaN. An omitted numeric field should get the same zero default as an omitted field with a name absent from the prototype.
- evidence: read
- severity: low
- fix:
- size: line
- cause: field lookup includes inherited nonnumeric properties
- confidence: sure

## GPU discovery runs state initializers for records it discards
- where: src/gpu/reads.ts:90 (Reads.setting.keep)
- scenario: A weight signal uses `s.keep(key, () => ({ id: ++nextId }))` to assign one ID per subject on its first read. A GPU channel attempt consumes IDs while discovering that the signal keeps state, then discards all those records. The CPU fallback calls the initializer again and gets different IDs from a CPU-only fold of the same subjects.
- evidence: read
- severity: low
- fix:
- size: function
- cause: speculative keep executes the initializer after refusing the signal
- confidence: sure

## Files read

src/gpu/buffers.ts
src/gpu/reads.ts
src/gpu/row-clock.ts
src/gpu/submit.ts
src/gpu/table.ts
src/gpu/weight.ts

<!-- done: 5 findings, files read: 6 -->
