## A rate ramp that will reverse hides a predictable natural exit from the mark index
- where: src/engine/voice/voice.ts:882 (Voice.endsAt)
- scenario: Play a 100 ms patch at rate 1 with a 40 ms fade out. At mix time 50 ramp to rate -1 over 400 ms. The forward leg reaches elapsed 100 at mix time about 109, well before the turn at 250. Immediately after the ramp write, `markOf` has no natural `out` or `end` to report because `endsAt()` returns Infinity. Playback's `exitBeforeTurn` can resolve the same crossing and starts the fade there. The marks should be available at about 109 and 149 while the ramp is in force, including to a voice anchored to that exit.
- evidence: read
- severity: medium
- fix: src/engine/marks/marks.ts, src/engine/mix/turn-exit.ts
- size: function
- cause: turning ramp hides a reachable completion edge
- confidence: sure

## A still-waiting fade ignores the start floor on a stopped owner's clock
- where: src/engine/voice/voice.ts:980 (Voice.unstarted)
- scenario: Pause an owner and cue a child whose start is anchored to another voice's future start on the mix clock. The anchor places the child at the owner's current reading and uses `startFloor` to keep it pending until the future mix time. Fade the pending child with a positive ramp before that time. Once the state becomes fading, `unstarted()` checks only the owner's reading, so a child with no freeze before can contribute at raw time 0 during the fade even though its start floor has not arrived.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: fading path bypasses start floor
- confidence: sure

## A pending endless loop keeps the wrong opening behavior after its rate flips
- where: src/engine/voice/voice.ts:841 (Voice.constructor)
- scenario: Cue a keyed patch to loop forever at a future start, with the default positive rate. Set its handle rate to -1 before it starts. Its initial clock is 0, but `beginless` still reflects the cue's original rate. At its first active frame it has already reached the backward completion edge, so it resolves `played` and leaves instead of opening backward into the preceding pass like the same pending cue with rate -1 set in its spec.
- evidence: read
- severity: medium
- fix: src/engine/voice/handle.ts, src/engine/time/stints.ts
- size: design
- cause: opening direction latched before pending rate changes
- confidence: likely

## A projected rise forgets which subject records need their rest flags cleared
- where: src/engine/voice/voice.ts:1158 (Voice.copy)
- scenario: In a taped mix, have a voice fade at rest with two probed subjects, one at rest and one still moving. Record a `rise()` followed by a second `fade({ at: 'rest' })`, then seek back to while the first fade is waiting and project ahead through those calls. The projected voice drops `restedRecords` but its lazily copied subject record retains `restedAt`. The replayed rise has no record to clear and resets only the count. The next fade skips the already-rested subject without counting it, so it can keep waiting after both subjects are at rest. Live playback clears the first fade's rest flag on rise and can count both subjects again.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/copy.ts, src/engine/voice/fade.ts
- size: design
- cause: projected rest bookkeeping loses its record index
- confidence: likely

## Files read

src/engine/voice/voice.ts

<!-- done: 4 findings, files read: 1 -->
