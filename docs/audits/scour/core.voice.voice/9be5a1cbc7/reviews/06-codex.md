## A revived record can give an outer keep's nested state to the wrong owner
- where: src/engine/voice/setting.ts:38 (keeping)
- scenario: A patch calls keep(A, ...) to initialize an object, and A's initializer calls keep(B, ...) to initialize an array. The patch also calls keep(C, ...) directly and uses its numeric result. The first record packs the values in A, B, C order. On revive, keep(A) returns A's saved value without invoking its initializer, so keep(C) consumes B's array instead of C's saved number. The callback has kept the same call order and code across the round trip.
- evidence: read
- severity: medium
- fix: src/engine/history/pack.ts, src/engine/subject/subject.ts
- size: design
- cause: flat replay queue loses nested initialization boundaries
- confidence: sure

## A cue's initial seek is ignored while a pending voice freezes before its start
- where: src/engine/voice/voice.ts:841 (readsHeldClock)
- scenario: Cue a 100 ms tween with a future start, freeze: 'before', and seek: 50. While it waits, shownTime returns the opening frame at 0 because pendingSeek defaults to false. Seeking to 50 on the pending handle instead shows the halfway pose, as the schema promises for both forms.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts
- size: line
- cause: cue sets elapsed without marking the held frame
- confidence: sure

## Seeking back to a paused opening frame loses its frozen state
- where: src/engine/voice/voice.ts:761 (stateAt)
- scenario: In a mix with history, cue a finite voice backward with freeze: 'before', sync until it freezes at its opening frame, then set its rate to 0 and record another frame. Live playback preserves the frozen state when the clock stops there. Advance and seek back by frame number to that paused frame. stateAt sees a heading of 0 and takes the forward branch, so the handle reports live; the mix's still check also loses its frozen fast path.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/seek.ts, src/engine/voice/gone/revive.ts
- size: design
- cause: recorded controls do not distinguish a paused freeze from a live hold
- confidence: sure

## Files read

src/engine/voice/setting.ts
src/engine/voice/voice.ts

<!-- done: 3 findings, files read: 2 -->
