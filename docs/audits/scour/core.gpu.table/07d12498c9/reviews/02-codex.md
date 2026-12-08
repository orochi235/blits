## Staggered voices finish a fractional last pass at the wrong phase and pass index
- where: src/gpu/row-clock.ts:37 (rowClock)
- scenario: A named staggered voice loops for 1.25 passes and freezes after its end. When a subject reaches the end, CPU phaseAt and passAt give phase 0.25 and index 1. The row uses passes - 1 as the final index and can use that fractional index as its time base. The GPU's end branch then returns phase 1 and index 0.
- evidence: read
- severity: medium
- fix: src/gpu/wgsl/timing.ts
- size: design
- cause: staggered row clock assumes whole pass counts
- confidence: sure

## Per-subject GPU weight reads start dt too early while a voice holds its first frame
- where: src/gpu/reads.ts:44 (metAt)
- scenario: Play a staggered loop backwards with freeze-before off. During its fade out at the start, holdsFirst can be true while freezesBefore is false. First register and read a delayed subject during that fade, with its own origin still ahead in mix time. The CPU's meet uses the future origin as stepped, giving a negative first dt, while Reads uses now and gives zero. This changes the result for signals that branch on dt.
- evidence: read
- severity: low
- fix:
- size: function
- cause: first-read timestamp ignores the freezesBefore check
- confidence: likely

## Packing a weight factor before multiplication can turn an ordinary final share into zero
- where: src/gpu/reads.ts:59 (stored)
- scenario: Give an otherwise eligible voice a per-subject signal returning 1e-46 and set the voice's weight to 1e38. The CPU multiplies the doubles and folds at roughly 1e-8, while the signal's uploaded f32 rounds to zero and the GPU skips the contribution altogether. The opposite range problem occurs for a finite signal beyond f32's largest value.
- evidence: read
- severity: low
- fix: src/gpu/table.ts, src/gpu/row-clock.ts, src/gpu/wgsl/timing.ts
- size: design
- cause: separately narrowing factors before the final weight product
- confidence: sure

## GPU eligibility reads run state initializers and discard their results
- where: src/gpu/reads.ts:88 (Reads.setting.keep)
- scenario: Give a GPU-capable patch a weight signal that uses setting.keep to create per-subject state, with an initializer that assigns the next ID from a counter. The GPU's first eligibility read calls the initializer for every reached subject and throws the states away. The CPU fallback initializes its own records again, so the same subjects receive different IDs depending on whether the host first asked for a GPU channel. The extra calls also repeat any resource acquisition the initializer performs.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: eligibility detection executes the refused initializer
- confidence: sure

## Moving a channel between CPU and GPU leaves its weight signal on an old dt clock
- where: src/gpu/reads.ts:180 (Reads.read)
- scenario: Fold a GPU-capable voice whose weight is min(1, dt / 100). Add a CPU-only voice writing the same channel, and probe on the CPU for several frames. Once the CPU-only voice leaves, the original voice returns to this method with its old GPU probed time, so the next fold uses the whole time since it last ran on the GPU. A CPU probe uses the short gap since the preceding frame, yielding a different weight on the transition.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts, src/engine/fold/weigh.ts
- size: design
- cause: separate read histories have no handoff
- confidence: sure

## Changing a level leaves an owner's children at the old weight for the rest of the frame
- where: src/gpu/weight.ts:38 (ownerRead)
- scenario: Fold a child of an owner weighted by level(1), call level.set(0), and ask for the GPU channel again before the next sync. The reported input change triggers a fresh dispatch, but the owner cache returns 1 because the frame number stayed the same. A voice reading the same level directly resamples it and goes to zero during that dispatch.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: owner input cache keyed only by frame
- confidence: sure

## A staggered clock can jump to the next pass before a subject reaches it
- where: src/gpu/row-clock.ts:44 (rowClock)
- scenario: On a 100 ms loop with a subject delay of 100.000001 ms, read at a raw voice time of 200 ms. The CPU reads elapsed 99.999999 ms, near phase 1 in pass 0. The rebased raw time uploaded for the GPU is zero and the delay rounds to 100 in f32, so the shader returns phase 0 in pass 1. A sawtooth or a shader that changes with pass_index jumps early.
- evidence: read
- severity: low
- fix: src/gpu/timings.ts, src/gpu/wgsl/timing.ts
- size: design
- cause: f32 delay rounding crosses a discontinuous clock boundary
- confidence: sure

## Missing subject fields can upload NaN instead of the default zero
- where: src/gpu/buffers.ts:57 (Buffers.subjects)
- scenario: Declare a shader subject field named constructor and use a normal object from fieldsOf with that field omitted. The field name passes shaderPatch validation. The lookup finds Object.prototype.constructor instead of an absent field, so the Float32Array converts the function to NaN where the upload would ordinarily default an omitted number to zero.
- evidence: read
- severity: low
- fix:
- size: line
- cause: inherited properties treated as field values
- confidence: sure

## Files read

src/gpu/buffers.ts
src/gpu/reads.ts
src/gpu/row-clock.ts
src/gpu/submit.ts
src/gpu/table.ts
src/gpu/weight.ts

<!-- done: 8 findings, files read: 6 -->
