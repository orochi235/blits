## Hosted shader patches run for subjects outside their target
- where: src/gpu/hosted.ts:165 (Hosted.values)
- scenario: Compile a kernel, then cue a new shader patch targeted at one kind of registered subject, with a JS implementation that reads a field only that kind has. While the new kernel compiles, the host runner calls the patch for every registered subject and can throw on a subject the voice never reaches. The kernel's reach mask is applied after the JS calls, whereas CPU contribution checks reach before calling the patch.
- evidence: read
- severity: medium
- fix: src/gpu/prepare.ts
- size: function
- cause: host sampling ignores reach
- confidence: sure

## Hosted shader patches always read zero from setting.weight
- where: src/gpu/hosted.ts:158 (Hosted.values)
- scenario: Cue a shader patch at full weight with WGSL returning 1 and a matching JS implementation returning setting.weight. After an earlier kernel has compiled, the temporary host runner evaluates that JS implementation with setting.weight fixed at 0, so the voice contributes 0 until the new kernel finishes. A CPU sample of the same fully weighted voice supplies 1.
- evidence: read
- severity: medium
- fix: src/gpu/prepare.ts
- size: function
- cause: host setting omits the computed subject weight
- confidence: sure

## Values admission leaves out staggered fade curves
- where: src/gpu/prepare.ts:46 (roomOf)
- scenario: Fill the GPU values binding near its limit with shader table data, then add a staggered voice with a non-linear fade-in curve. Admission counts only the packed runner values, but prepare appends the fade curve. Regions can compact holes but cannot reduce the live entries, and submission attempts to bind a buffer beyond the device limit instead of leaving an over-budget voice on the CPU.
- evidence: read
- severity: medium
- fix: src/gpu/timings.ts
- size: function
- cause: timing curve omitted from the values budget
- confidence: sure

## Hosted channel masks can put the values binding over its limit
- where: src/gpu/prepare.ts:62 (prepare)
- scenario: With an older kernel ready, cue a new shader voice with no parameters while other voices already use the full values budget. Its packed values cost zero during admission, but hosting substitutes a mask with one float per GPU-capable channel. If the per-subject rows fit, prepare still submits the oversized values binding.
- evidence: read
- severity: low
- fix: src/gpu/side.ts
- size: function
- cause: stand-in values are not included in the binding check
- confidence: sure

## A motion mirror can remain subscribed after GPU folding stops
- where: src/gpu/mirrors.ts:42 (Mirrors)
- scenario: GPU-fold a motion on the mix's only channel, then cue a CPU-only patch on that channel and retire the motion while the CPU-only patch stays active. Dispatch returns with zero eligible channels before calling Mirrors.place, so the retired motion's mirror, rows, and watch remain indefinitely while the side stays open.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts
- size: function
- cause: mirror pruning depends on a successful placement
- confidence: sure

## Staged timing code buffers accumulate without a GPU placement
- where: src/gpu/timings.ts:345 (Timings.place)
- scenario: Keep a GPU side open on a mix whose only channel is occupied by a CPU-only voice. Repeatedly cue and retire short voices naming 32,768 subjects with a repeated stagger. Each cue stages a new 64 KiB code buffer before eligibility, and dispatch exits without placing any timing blocks. The map retains every retired voice and staged allocation until close or a later placement.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts
- size: function
- cause: staged buffers are pruned only during placement
- confidence: sure

## The host fallback allocates and samples rows before checking their size
- where: src/gpu/prepare.ts:97 (prepare)
- scenario: With a compiled kernel and a large registered list, cue several new parameterless shaders. Their normal GPU runners need no subject rows, so admission lets them all through. The stand-in path allocates and fills a full set of rows for every hosted voice before checking the total against the binding limit. A large enough frame can exhaust memory or throw in the typed-array allocation before reaching the fallback it already knows it needs.
- evidence: read
- severity: medium
- fix: src/gpu/hosted.ts
- size: function
- cause: stand-in row size is checked after materialization
- confidence: sure

## One refused hosted voice suppresses unrelated GPU channels
- where: src/gpu/prepare.ts:104 (prepare)
- scenario: Start with a compiled kernel for x and y, then cue a new shader on x whose JS implementation calls setting.keep. Hosting correctly refuses that voice, but the frame returns unhosted and dispatch publishes neither channel until compilation completes. The existing kernel could still fold y, whose voices and inputs were unaffected.
- evidence: read
- severity: medium
- fix: src/gpu/hosted.ts, src/gpu/side.ts, src/gpu/stand-in.ts
- size: design
- cause: one voice's host refusal aborts the whole stand-in fold
- confidence: sure

## Packing delays as single floats can move the start of a stagger
- where: src/gpu/timings.ts:96 (Block constructor)
- scenario: Register a named subject with a delay of 21,600,001 ms on a voice with no before-start freeze. On a sync at elapsed 21,600,000 ms, CPU contribution still hides the subject. The packed delay rounds down to 21,600,000, so the GPU can instead show the subject at the start of its first pass one millisecond early.
- evidence: read
- severity: low
- fix: src/gpu/row-clock.ts, src/gpu/wgsl/timing.ts
- size: design
- cause: absolute subject delays lose precision in f32
- confidence: sure

## A long stagger can quantize a short fade-in
- where: src/gpu/timings.ts:217 (Block.lay)
- scenario: First fold a voice at mix time 0 with one subject delayed by exactly 21,600,000 ms and a 4 ms linear fade-in. Keep the same clock and fold at 21,600,001 ms. The delay itself is representable and the CPU fade reaches 25%, but the frame's fade end and the packed shown origin both round to 21,600,000 relative to the original anchor. The kernel gives zero fade weight.
- evidence: read
- severity: low
- fix: src/gpu/row-clock.ts
- size: function
- cause: the fade anchor stays fixed as the fade end moves away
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
