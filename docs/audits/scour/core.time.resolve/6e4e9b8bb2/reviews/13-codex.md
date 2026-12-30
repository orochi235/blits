## A live voice can skip its scheduled next-mark fade
- where: src/engine/time/resolve.ts:259 (pickMark)
- scenario: A looping voice is live with an `out` anchor selecting the next announced beat. At sync 50 it has scheduled its fade for beat 100, and another beat is announced for 200. A sync at 110 places anchors before processing due fades. The live voice's query uses cutoff 110 and moves the fade to 200. A sync at 100 would have started the fade at 100. Repeating the pattern with more beats can keep the voice playing indefinitely.
- evidence: read
- severity: medium
- fix: src/engine/time/place.ts
- size: function
- cause: next cutoff advances past a due fade before it is processed
- confidence: sure

## A future numeric start can land immediately after a reverse drive is paused
- where: src/engine/time/resolve.ts:72 (resolve)
- scenario: On a mix with a tape and an initially one-to-one clock, sync to host 200, drive backward at rate -1 until host 250 and mix time 150, then set rate to 0. Cue `anchor: { start: 275 }` at host 250. The seek has set the mix offset to 100, so the anchor passes 175 to `mixAt`. The held drive compares that to 250 and dates the start at its current mix time, even though host time 275 is still ahead.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts
- size: function
- cause: a seek-relative timestamp is compared with the drive's continuous host clock
- confidence: sure

## A held drive does not wake when a numeric start anchor becomes due
- where: src/engine/time/place.ts:169 (startNext)
- scenario: Cue a top-level voice with `anchor: { start: 1000 }` on a history tape, record a later call, then run backward to a frame where the voice is pending and pause with that recorded call still ahead. On the first held sync the anchor resolves to Infinity while host time is below 1000. Subsequent held syncs only revisit placement for a stirred mix or a host-time pin that came due. Numeric anchors are not registered as pins, so syncing through host 1000 leaves the voice waiting until some unrelated operation stirs the mix.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/drive.ts
- size: function
- cause: numeric anchor deadlines are absent from the held drive's wake condition
- confidence: likely

## Files read

src/engine/time/anchor.ts
src/engine/time/cue-layer.ts
src/engine/time/place.ts
src/engine/time/resolve.ts
src/engine/time/sample-clock.ts

<!-- done: 3 findings, files read: 5 -->
