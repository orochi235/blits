## GPU stack diagnostics allocate a new staging buffer on every fold while maps are pending
- where: src/gpu/stack-warnings.ts:18 (StackWarnings.after)
- scenario: Render a development mix with an ordered color channel that stays within its layer limit. If the GPU falls behind, every fold allocates and submits another staging buffer while the previous diagnostic maps are pending. The per-rule reported flag never becomes true for this ordinary input, so the number of live diagnostic buffers and maps grows with the backlog. Diagnostic sampling should bound its in-flight work and resume when a slot frees.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: no cap on in-flight diagnostic readbacks
- confidence: sure

## Different channel lists can suppress each other's CPU fallback warning
- where: src/gpu/reasons.ts:37 (Reasons.note)
- scenario: In a kit with channels named `base color`, `left,right`, `left`, and `right`, cue patches declaring writes of `['base color', 'left,right']` and `['base color', 'left', 'right']`. Both are refused first on the name `base color`, so the reason text is identical. The first warning consumes the second list's warning key. Each distinct list of affected channels should warn once.
- evidence: read
- severity: low
- fix:
- size: line
- cause: comma-joined channel names are an ambiguous deduplication key
- confidence: sure

## A cached stand-in can exceed the binding limit after the subject list grows
- where: src/gpu/side.ts:346 (GpuSide.dispatch)
- scenario: Compile a kernel folding scalar channels y and z for 40 subjects with a 512-byte binding limit. Register 100 subjects and cue a CPU-only writer for z, so the requested kernel now folds only y and its 400-byte output passes the limit check. While it compiles, the old kernel qualifies as a stand-in for y. It still needs 800 bytes for its full output. channel('y') throws in Buffers.sized and read('y') resolves null. The side should skip the oversized stand-in and continue choosing among the candidates that fit.
- evidence: read
- severity: medium
- fix: src/gpu/bounds.ts
- size: function
- cause: binding sizes are checked for the requested kernel only
- confidence: sure

## Ready keeps an obsolete compilation after the last GPU channel falls back
- where: src/gpu/side.ts:322 (GpuSide.dispatch)
- scenario: With one scalar channel and registered subjects, request channel('y') to start compilation, then cue a CPU-only writer of y and request the channel again. The new fold has no eligible channels. ready still waits on the obsolete compilation and can reject with its error even though the current voices need no GPU kernel.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the no-channel path leaves the previous kernel selected
- confidence: sure

## Repeated subject registrations bypass the readback ring limit
- where: src/gpu/readback.ts:202 (Readback.read)
- scenario: Read a GPU channel after each replacement of a changing registered subject list without waiting for the preceding GPU maps. Each registration forgets the held shot, while any staging slot with a pending map remains busy. After three outstanding copies every new registration and read allocates another loose staging buffer. When the GPU stalls, the outstanding buffer and map counts grow with the number of registrations. The first-copy fallback needs bounded in-flight work across registrations too.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: every missing held shot bypasses the staging-slot limit
- confidence: sure

## Files read

src/gpu/readback.ts
src/gpu/reasons.ts
src/gpu/side.ts
src/gpu/stack-warnings.ts

<!-- done: 5 findings, files read: 4 -->
