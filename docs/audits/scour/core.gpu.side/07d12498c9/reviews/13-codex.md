## GPU stack diagnostics allocate a staging buffer for every fold while maps are pending
- where: src/gpu/stack-warnings.ts:20 (StackWarnings.after)
- scenario: A development mix folds an ordered color channel that stays within its layer limit. During a burst of syncs and channel reads, or while the GPU is behind, each fold allocates a staging buffer, submits another copy and starts a map. Zero flags never mark the rule as reported, and there is no limit on in-flight diagnostic work, so the diagnostic backlog grows with the number of folds instead of staying bounded.
- evidence: read
- severity: medium
- fix: src/gpu/stack-warnings.ts
- size: design
- cause: diagnostics track completed warnings but impose no limit on pending maps
- confidence: sure

## Equivalent CPU fallback warnings accumulate for different orders of the same writes
- where: src/gpu/reasons.ts:37 (Reasons.note)
- scenario: An editor regenerates CPU patches with the same channel writes in the order the user selected them. When those patches have the same fallback reason, writes ['x', 'y'] and ['y', 'x'] generate two warnings and two retained keys for the same channels and cause. A fixed kit can generate a combinatorial number of retained keys over its lifetime, including in production, where warnOnce emits nothing.
- evidence: read
- severity: low
- fix: src/gpu/reasons.ts
- size: function
- cause: warning identity includes write order and is retained even when warnings are disabled
- confidence: sure

## Repeated relists bypass the readback staging limit
- where: src/gpu/readback.ts:204 (Readback.read)
- scenario: A host updates its subject list and reads the same channel each frame while earlier GPU reads are still mapping. Once the three ring slots are busy, each subjects() call forgets the held shot and the next read allocates a fresh loose buffer. Reads awaiting earlier lists retain their copies, so the process can accumulate an unbounded number of staging buffers even though only one channel is being read.
- evidence: read
- severity: medium
- fix: src/gpu/readback.ts
- size: design
- cause: first-read fallback has no in-flight limit and relisting resets first-read eligibility
- confidence: sure

## A cached stand-in can exceed the GPU buffer limits after a subject relist
- where: src/gpu/side.ts:346 (GpuSide.dispatch)
- scenario: Compile a shader with many subject fields on a small list. Replace it with a shader writing the same channel with fewer fields, register a larger list, and ask for the channel while the replacement kernel compiles. The new layout fits the device limit, so the initial check passes. The cached stand-in still binds the old kernel's full field layout, which can exceed the limit for the new list. Buffers.sized throws from channel() instead of dispatch rejecting that stand-in and reporting the channel unavailable or trying another candidate.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts
- size: function
- cause: storage preflight checks the requested kernel but not the actual stand-in
- confidence: sure

## A CPU-only fold leaves readiness tied to an obsolete kernel
- where: src/gpu/side.ts:322 (GpuSide.dispatch)
- scenario: On a one-channel mix, start compiling its shader kernel and then cue an ordinary CPU-only function patch on the same channel. Ask for the channel again, which recomputes eligibility and has no GPU channel left. The readiness promise still waits for the prior kernel and can reject with that kernel's error. A fold that requires no kernel should clear readiness, as subjects([]) does.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts
- size: function
- cause: early return bypasses clearing the last kernel selection
- confidence: sure

## Readback can report a fold older than the previous frame when touches went unread
- where: src/gpu/readback.ts:165 (Readback.turn)
- scenario: Read a shader channel driven by a registered subject field. Change the field and call mix.touch(subject) twice before the next read, without folding in between. Each touch starts a frame but leaves the clock sequence unchanged. The read copies or reuses the fold from before both touches even with free staging slots. GpuSide.read documents waiting for the current fold when the previous frame has no fold to copy.
- evidence: read
- severity: medium
- fix: src/gpu/readback.ts, src/gpu/side.ts
- size: design
- cause: clock sequence is used as a proxy for adjacent mix frames
- confidence: sure

## Files read

src/gpu/readback.ts
src/gpu/reasons.ts
src/gpu/side.ts
src/gpu/stack-warnings.ts

<!-- done: 6 findings, files read: 4 -->
