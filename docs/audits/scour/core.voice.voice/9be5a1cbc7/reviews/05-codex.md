## Paging a subject loses keeps initialized inside another keep
- where: src/engine/voice/setting.ts:28 (keeping)
- scenario: A stateful patch initializes owner A with a callback that also initializes owner B to 10, then adds the separately kept value for owner C, initialized to 20. After the history store pages the subject out and loads it, A consumes its saved value and skips the callback that called B. C then consumes B's saved 10. The restored patch should still receive 20 for C.
- evidence: read
- severity: medium
- fix: src/engine/history/pack.ts, src/engine/history/history.ts, src/engine/subject/subject.ts
- size: design
- cause: positional restore skips nested keep calls
- confidence: sure

## A history seek restores a paused voice frozen at its first frame as live
- where: src/engine/voice/voice.ts:760 (Voice.stateAt)
- scenario: Cue a finite voice at rate -1 with `freeze: 'before'`, let it reach elapsed 0 and freeze, set its handle's rate to 0, and record a sync frame. Advance the mix and seek to that frame. Normal playback keeps the voice frozen at elapsed 0 while its rate is 0, but history restores `handle.state` as `live` because the saved clock has heading 0 and the restoration only checks the first edge at negative headings. A voice initially parked at elapsed 0 with rate 0 can be live, so position and rate alone cannot distinguish these cases.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: controls omit the latched first-edge freeze
- confidence: sure

## A live subject fade changes the result of an existing projection
- where: src/engine/voice/voice.ts:919 (Voice.copy)
- scenario: Cue an ongoing voice reaching subjects A and B. Begin a 100 ms fade for A on the live mix, then call `project(now + 50)` with no recorded calls ahead. Before probing B through that projection, begin a 100 ms fade for B on the live mix at the same mix time. B reads at half weight in the existing projection because the new fade is inserted into the shared `parts` map. B should read at full weight in the projection made before its fade was requested.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: projected voice aliases live per-subject fade maps
- confidence: sure

## Projecting across an owner's completion can lose its coast mark
- where: src/engine/voice/voice.ts:507 (Voice.play)
- scenario: Give a scored standalone voice and a scored owner the same tag. The standalone voice coasts at 100 ms and the owner has one finite child that coasts at 200 ms. At 250 ms, cue a follower anchored to the latest `coast` on that score and tag, plus 300 ms. Seek back before either finishes, then project to 450 ms. The projection never records the child's `played = true`, so retirement marks it cut short and the departed owner cannot supply its coast. The replayed follower is placed at 400 ms using the standalone voice's coast and is already visible at 450 ms. Live playback places it at 500 ms.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: projection suppresses completion bookkeeping along with promise settlement
- confidence: sure

## Files read

src/engine/voice/setting.ts
src/engine/voice/voice.ts

<!-- done: 4 findings, files read: 2 -->
