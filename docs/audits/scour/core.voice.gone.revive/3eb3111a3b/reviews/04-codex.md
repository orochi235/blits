## Loading an older voice can overwrite the runs of a newer retired voice
- where: src/engine/voice/gone/revive.ts:393 (reviveVoice)
- scenario: Cue two successive voices on the same motion patch and set a different value for the same subject while each voice plays. Retire the second voice and advance until only the first is paged. Seek to a frame where the second was still playing, with a store that returns all records and a reviver that returns the original patch. Since the second voice retired, motion.owner is null. Installing the first voice unpacks its run into the patch the second voice still uses, overwriting the second voice's value before the seek restores it. Loading the first voice should preserve the second voice's runs.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: sharing check ignores the retired motion's paging owner
- confidence: sure

## A paged voice is treated as optional when its final frame was read before it left
- where: src/engine/voice/gone/revive.ts:168 (Outs.missing)
- scenario: Probe a voice in a frame, then fade it out immediately in that same frame. Keep the handle and advance until the frame and voice are paged out. Prepare a projection at that exact mix time with a store that supplies the frame but has lost the voice record. The projection's strict cut should include the voice because it was still playing when the frame was read. Outs.missing treats equality as already done for a time-only read, so the projection silently omits the voice instead of throwing HistoryMiss.
- evidence: read
- severity: low
- fix: src/engine/history/unpage.ts
- size: function
- cause: missing-voice check discards the ending frame's read phase
- confidence: sure

## Files read

src/engine/voice/gone/revive.ts

<!-- done: 2 findings, files read: 1 -->
