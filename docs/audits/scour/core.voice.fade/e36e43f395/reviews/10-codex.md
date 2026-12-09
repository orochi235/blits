## A projected replacement can leave a fully replaced named voice alive
- where: src/engine/voice/replaces.ts:68 (leave)
- scenario: With tape history, play a tagged looping voice naming A and B, fade A out over 100 ms, then cue a spring replacing the tag on B after the ramp has ended. Live playback has A in parted and retires the whole donor. Project from a frame during A's ramp across the replacement cue → projection leaves completed ramps in parts, so leave only parts B and leaves the donor alive. A later taped cue anchored to the donor's end mark cannot resolve that mark as it did live.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts
- size: function
- cause: whole replacement ignores completed ramps that projection retains
- confidence: sure

## A subject fade resets a shared motion that another voice still plays
- where: src/engine/voice/fade.ts:134 (part)
- scenario: Cue the same spring patch twice on A, probe A, and retarget the spring so A is moving from its current value. Fade A out of the second handle with over: 0 → the second voice owns the patch, so part deletes A's run. The first voice still reaches A but its next read starts the spring afresh from its initial parameters, losing the ongoing retargeted motion.
- evidence: read
- severity: medium
- size: function
- cause: patch ownership is treated as exclusive use of the subject's run
- confidence: sure

## A projected rise leaves old per-subject rest flags in place
- where: src/engine/voice/fade.ts:394 (beginRise)
- scenario: With tape history, start a rest fade on a looping voice after probing A and B. Let A settle while B keeps moving. Rise, start another rest fade, and let both land. Seek back to the first fade after A settled, then project across the rise and second fade → the copy carries A's restedAt but starts with restedRecords cleared. The replayed rise cannot clear A's flag. On the second fade A's reads skip it as already rested without counting it, so the voice can miss the end mark it reached live when both subjects settled.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/copy.ts, src/engine/fold/contribution.ts
- size: design
- cause: canceling a rest fade relies on a record set projection copies omit
- confidence: sure

## A projected subject fade can release a parked motion's real run
- where: src/engine/voice/fade.ts:500 (asks)
- scenario: With tape history, cue a spring after the first frame, probe A, and fade A out with over: 0. Seek before the cue so the voice is parked and rewind can restore the released run. Project forward over the cue and fade → cue replay does not attach the motion to the projected mix. Both owner fields are null and the patch still carries the parked voice's ID, so part can call release on the shared patch, removing the real run and its cached initial state during a read.
- evidence: read
- severity: medium
- size: line
- cause: two null motion owners compare equal in the ownership check
- confidence: likely

## Files read

src/engine/voice/drop.ts
src/engine/voice/fade.ts
src/engine/voice/replaces.ts

<!-- done: 4 findings, files read: 3 -->
