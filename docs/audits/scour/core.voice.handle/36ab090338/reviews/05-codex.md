## A child handle reads the wrong clock segment immediately after its owner seeks back
- where: src/engine/voice/handle.ts:180 (VoiceHandle.elapsed), src/engine/voice/handle.ts:187 (VoiceHandle.rate)
- scenario: Use an owner and looping child on a mix synced from 0. At owner time 100 set the child's rate to 2, at owner time 200 seek the child to 500, then call owner.seek(150). An immediate read of child.elapsed returns 400 by extrapolating backward from the seek at 200. The child's clock at owner time 150 reads 200 on the segment preceding that seek. An immediate rate read can likewise report the wrong rate if the overwritten segment changed speed. The next sync applies the child's earlier segment, so the handle and the next frame disagree.
- evidence: read
- severity: medium
- fix: src/engine/mix/hosts.ts, src/engine/time/span-clock.ts
- size: function
- cause: handle reads use the installed clock before owner rewind reconciles it
- confidence: sure

## A same-rate write pins a fitted child's rate even after rewinding before the write
- where: src/engine/voice/handle.ts:212 (VoiceHandle.ramp)
- scenario: Let a fitted span start a child and advance its clock, then assign child.rate = child.rate before any other handle rate writes. The write sets rateWritten, which tells future fits to preserve the child's manual rate. Seek the span back before the assignment and advance it again. There is no child clock segment at the assignment to cross backward, so rateWritten stays set and a later fit that would otherwise speed up or slow down the child treats its rate as fixed. A write that changes the numeric rate does save the prior rateWritten flag for the rewind.
- evidence: read
- severity: medium
- size: function
- cause: same-rate shortcut skips saving the new fit constraint in clock history
- confidence: sure

## Tape replay of two sleeping clock writes loses the first write's position
- where: src/engine/voice/handle.ts:216 (VoiceHandle.ramp), src/engine/voice/handle.ts:252 (VoiceHandle.seek)
- scenario: With a tape, let a finite voice freeze after its end and read mix.inert at time 1000. Call h.seek(20), then h.rate = 0, then sync at 60000. Live, both writes use time 1000 and the wake frame moves their shared anchor to 60000, so the voice holds at 20. Rewind to before the calls and replay through 60000. The replayed seek immediately moves the anchor to 60000 through settled, but the replayed rate write then evaluates that clock at the tape frame at 1000. It bakes the resulting negative position into the zero-rate clock, so the voice fails to hold the sought frame.
- evidence: read
- severity: medium
- fix: src/engine/mix/hosts.ts, src/engine/time/transport/doze.ts
- size: function
- cause: replay rebases each sleeping write before the remaining writes read its clock
- confidence: sure

## A fading child's pre-start clock writes are overwritten by its old future segment
- where: src/engine/voice/handle.ts:207 (VoiceHandle.ramp), src/engine/voice/handle.ts:243 (VoiceHandle.seek)
- scenario: Start a child at owner time 100 and write its rate at owner time 200. Start a long fade on the child, seek the owner to 50, and sync while the fade is still in progress. The child's earlier clock is restored and the old rate write waits in later. Seek the fading child to 25, or set a new rate, before the owner reaches 100 again. The child applies the new control from its start, but at owner time 200 unfit reinstalls the old segment and overwrites the new control. A clock write made after that rewind should replace the old future, as it does for a started child.
- evidence: read
- severity: medium
- size: function
- cause: pre-start branches leave the superseded future clock attached
- confidence: sure

## Files read

src/engine/voice/handle.ts

<!-- done: 4 findings, files read: 1 -->
