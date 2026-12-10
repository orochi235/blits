## A fallback CPU probe can be ignored when GPU folding resumes
- where: src/gpu/reads.ts:220 (Reads.read)
- scenario: Fold a per-subject dt-weighted shader at 16 ms. Add a subject to the registration, so the old kernel cannot stand in for the new row count. At 32 ms the new kernel is still compiling, so the host probes an existing subject on the CPU. At 48 ms the new kernel is ready, but the old voice is still in Reads.active because the unavailable dispatch never committed. The GPU signal gets dt 32 instead of dt 16 from the CPU probe.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts
- size: function
- cause: previous successful fold mistaken for continuous GPU coverage
- confidence: sure

## Existing CPU records miss later GPU samples at fallback
- where: src/gpu/met.ts:73 (Met constructor, sample hook)
- scenario: With lanes disabled, probe a subject of a dt-weighted shader on the CPU at 16 ms, then fold it on the GPU at 32 ms. At 48 ms probe it on the CPU again, for example while a kernel for a changed registration compiles. The CPU signal gets dt 32 from the existing record's probe at 16 ms. Only the new-record branch in held consults the GPU sample, so the same fallback with no existing record gets the correct dt 16 from the fold at 32 ms.
- evidence: read
- severity: medium
- fix: src/engine/voice/records/held.ts
- size: function
- cause: GPU timing handoff runs only when allocating CPU records
- confidence: sure

## A backward seek across a drop does not restore the GPU weight clock
- where: src/gpu/reads.ts:171 (Reads.drop)
- scenario: Fold a dt-weighted shader from time 0 at 16 and 32 ms. At 40 ms drop a registered subject, then seek to the frame at 32 ms. Met rewinds the drop marker, but Reads.drop already replaced that subject's stepped and probed times with NaN. The first fold on the restored frame reads dt 32 from the voice's origin instead of dt 16 from the previous sample. Other subjects keep their clocks.
- evidence: read
- severity: medium
- fix: src/gpu/met.ts, src/gpu/side.ts
- size: design
- cause: drop destroys timing state without a seekable record
- confidence: sure

## A paged history keeps every GPU meeting in memory
- where: src/gpu/met.ts:126 (Met.first)
- scenario: Run a persistent looping shader or spring with a history store and a 5 s memory window. Fold once per sync. Each new sequence appends a meeting to the long-lived voice's takes array and the pager path always returns 0 as the trim boundary. After hours of play the array still holds one meeting per folded frame, despite the configured history window. Repeated drops also accumulate in memory this way.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: GPU meeting history has no paging or memory trim
- confidence: sure

## Closing the GPU side leaves meeting histories attached to live voices
- where: src/gpu/met.ts:141 (Met.close)
- scenario: Fold a long-running spring under history, then close the GPU side or lose the device while the mix stays in use on the CPU. The mix keeps the closed side reachable through gpuOf, and the cued spring keeps the weak key in Met.marks alive. Its accumulated meeting array remains allocated after close, even though no consumer can query or prune it.
- evidence: read
- severity: low
- fix:
- size: line
- cause: teardown leaves the meeting WeakMap reachable
- confidence: sure

## A failed replacement kernel can pin the retired voices' signal records
- where: src/gpu/reads.ts:230 (Reads.read)
- scenario: Successfully fold a batch of short per-subject weighted shaders without history, let all of them retire, and cue an equally sized batch whose GPU kernel fails compilation and has no compatible stand-in. Each GPU attempt reads the replacement batch, but held.size equals by.size and no commit follows. The retired voices and their per-row timing and weight arrays stay in held throughout CPU fallback.
- evidence: read
- severity: low
- fix:
- size: line
- cause: cleanup uses map size as a proxy for key membership
- confidence: sure

## Files read

src/gpu/met.ts
src/gpu/reads.ts
src/gpu/row-clock.ts
src/gpu/table.ts
src/gpu/unread.ts
src/gpu/weight.ts

<!-- done: 6 findings, files read: 6 -->
