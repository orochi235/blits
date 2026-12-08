## Staggered fractional loops use the wrong pass before the end and the wrong phase at the end
- where: src/gpu/row-clock.ts:35 (rowClock)
- scenario: A named, staggered voice with a 100 ms duration and loop: 1.5 freezes after. When the voice clock at delay zero is 125 ms, the row selects a base pass of 0.5 and encodes it as 1. A subject delayed 50 ms then receives pass 1 at elapsed 75 ms, where the CPU returns pass 0. Once the subject reaches 150 ms, the GPU returns phase 1 instead of phase 0.5.
- evidence: read
- severity: medium
- fix: src/gpu/wgsl/timing.ts, src/gpu/columns.ts
- size: design
- cause: fractional pass count used as a clock base and a whole-pass terminal phase assumed
- confidence: sure

## Dropping a subject leaves its GPU weight signal's elapsed step history in place
- where: src/gpu/reads.ts:225 (Reads.readAlike)
- scenario: Fold a stateless shader voice with weight `(_, s) => Math.min(1, s.dt / 1000)` for two subjects at 900 ms. Drop one with `mix.drop` and read both again at 950 ms while they remain registered. The CPU remakes the dropped subject's record and reads a 950 ms gap from its origin. The GPU keeps sharing the 900 ms last-probe time and reads a 50 ms gap for both. Re-registering a list containing the same subject also carries the old timing through `relist`.
- evidence: read
- severity: medium
- fix: src/gpu/met.ts, src/gpu/side.ts
- size: design
- cause: subject drop never invalidates GPU weight timing
- confidence: sure

## Returning from CPU fallback gives weight signals a gap across frames the CPU already sampled
- where: src/gpu/reads.ts:181 (Reads.read)
- scenario: A GPU-folded shader voice uses weight `(_, s) => Math.min(1, s.dt / 100)`. Cue a CPU-only voice writing the same channel and sample its CPU fallback for several 16 ms frames. Once the blocker leaves, the GPU resumes the first voice with the last GPU probe time from before the blocker, so it can give the voice weight 1 where the CPU's last probe implies about 0.16.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts
- size: design
- cause: independent CPU and GPU probe timestamps without a handoff
- confidence: sure

## Per-subject weight underflow discards a valid contribution before it can be scaled
- where: src/gpu/reads.ts:59 (stored)
- scenario: A shader voice has a per-subject signal returning `1e-46` and its handle weight is set to `1e38`. The CPU obtains a weight of `1e-8`, which can produce a visible contribution from a large delta. The GPU rounds the signal to zero before multiplying and drops the contribution entirely.
- evidence: read
- severity: low
- fix: src/gpu/table.ts, src/gpu/row-clock.ts, src/gpu/wgsl/timing.ts, src/gpu/unread.ts
- size: design
- cause: raw signal narrowed to f32 before applying the voice scale
- confidence: sure

## A staggered shader with infinite duration encodes a NaN clock
- where: src/gpu/row-clock.ts:37 (rowClock)
- scenario: Cue a `shaderPatch(Infinity, spec)` with a finite stagger and a shader that writes a value using `phase`. At 100 ms, its CPU phase and pass are both zero. The row computes `Infinity * 0` for its base and uploads NaN for its clock, then the shader clock uses the NaN in phase and pass arithmetic.
- evidence: read
- severity: low
- fix: src/gpu/wgsl/timing.ts
- size: function
- cause: infinite duration treated as a finite pass length
- confidence: sure

## Fade curves can push the values buffer over its storage binding limit
- where: src/gpu/submit.ts:42 (submit)
- scenario: A staggered shader's parameter tables fit the device's storage binding limit with 16 bytes to spare. Give it a non-linear staggered fade-in whose packed curve takes 20 bytes. The room check counts the shader's values but not the curve, and region compaction still leaves the live values over the limit. Submission binds the entire oversized buffer and WebGPU rejects it. Subsequent smaller folds reuse the oversized allocation and can fail too.
- evidence: read
- severity: medium
- fix: src/gpu/prepare.ts, src/gpu/side.ts, src/gpu/buffers.ts
- size: function
- cause: storage budget omits fade curve entries
- confidence: sure

## Unregistering every subject leaves retired voices held by the weight reader
- where: src/gpu/reads.ts:142 (Reads.relist)
- scenario: Fold per-subject-weight shader voices, then register an empty subject list and let those voices finish and leave the mix. Relisting retains each voice as a key with zero-length arrays. While the side stays open with no registered subjects, dispatch returns before the reader's only retirement sweep. The side keeps those voices and their reachable objects alive until a later nonempty dispatch or close.
- evidence: read
- severity: low
- fix: src/gpu/side.ts
- size: function
- cause: empty registration preserves voice keys and bypasses retirement
- confidence: sure

## Files read

src/gpu/buffers.ts
src/gpu/reads.ts
src/gpu/row-clock.ts
src/gpu/submit.ts
src/gpu/table.ts
src/gpu/weight.ts
<!-- done: 7 findings, files read: 6 -->
