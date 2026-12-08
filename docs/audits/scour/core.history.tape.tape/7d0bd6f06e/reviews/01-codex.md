## A recorded callback that syncs its mix replays from the end of the callback
- where: src/engine/history/tape/onseek.ts:70 (call)
- scenario: With history enabled, sync to 300 and run a call that reads the current time and then syncs again to 316. The callback originally reads 300. After seeking back before it, seeking to 310 does not run the call at all, and replay past 316 starts the callback at 316. The callback should be replayed from the frame where it was invoked.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/tape.ts
- size: design
- cause: stamp captured after callback execution
- confidence: sure

## A rate write inside a recorded callback becomes a different clock operation on replay
- where: src/engine/history/tape/onseek.ts:95 (recordCall)
- scenario: On a mix with a tape, seek back while recorded calls remain ahead, then use a call to set the rate to 2. On the original run, the setter sees the future and steers a drive before the enclosing call records and branches. After seeking back before this new call and playing it again, the setter runs with replaying set and changes the recorded pace instead. A host drive already in effect still controls the effective rate, so the original rate change can disappear on replay.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts, src/engine/time/transport/drive.ts
- size: design
- cause: recorder uses different rate semantics from the original callback
- confidence: sure

## A callback that cues a sleeping mix starts its replayed voice too early
- where: src/engine/history/tape/onseek.ts:95 (recordCall)
- scenario: At 100 read an inert mix as inert, then cue an implicit-start voice in a call. The original voice starts at the waking sync at 500. After a rewind, replay runs the callback in its frame at 100 with the mix awake. The sleep wrapper sets wokeTo, but cue's implicit start uses asleep and ignores wokeTo, so the replayed voice starts at 100 and is already 400 ms into playback at 500.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/tape.ts, src/engine/voice/cue.ts
- size: function
- cause: replay omits implicit cue start timing
- confidence: sure

## A callback loses the wake time of a different sleeping mix on the same transport
- where: src/engine/history/tape/onseek.ts:85 (recordCall)
- scenario: On one transport, keep mix A active and read mix B as inert at 100. Run A.call with a callback that fades a resting voice on B over 200 ms. The original fade begins at B's waking sync at 300. The call suppresses B's fade entry and wraps only A, so during replay B has no wokeTo and its fade starts at 100. By 300 it has finished.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/tape.ts, src/engine/time/transport/doze.ts
- size: design
- cause: compound entry tracks sleep only on the mix that owns the callback
- confidence: sure

## Calls in the same frame can overwrite one another's read timing
- where: src/engine/history/tape/tape.ts:137 (record)
- scenario: Sync to 300, make two taped changes, probe, then make a third change without syncing. The second and third entries have the same previous and current stamp, so the third overwrites the second entry's early flag in Stamps. After a rewind, a read ahead stops before the second change even though the original probe included it. A stateful voice therefore steps through that intermediate sample with the wrong configuration.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/stamps.ts
- size: design
- cause: per-call read timing stored under a frame-shared stamp pair
- confidence: sure

## Live replay rewrites late cues as if they preceded the frame's first read
- where: src/engine/history/tape/tape.ts:120 (record)
- scenario: Sync to 300 and probe before cueing a constant voice in that frame. Advance, then rewind to before 300 and sync through the cue again. Replay begins a fresh frame and applies the cue without its late context. The cue path records it as early, so a later historical projection of the replayed frame includes the voice that the original frame's first probe did not show.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts, src/engine/history/seek/cut.ts
- size: function
- cause: live replay discards the operation's recorded before-read context
- confidence: sure

## Nested replay can apply a projected call to the live mix
- where: src/engine/history/tape/tape.ts:286 (replay)
- scenario: Supply a tape adapter whose redo hook projects an independent mix with pending calls before delegating to the real redo. While the first mix is being projected, the nested projection replays its own tape and resets stage to live. When the outer redo then applies a cue, it re-cues the parked voice on the live mix and leaves the projection without it.
- evidence: read
- severity: low
- fix:
- size: design
- cause: nested redo resets the shared replay context instead of restoring it
- confidence: sure

## Files read

src/engine/history/tape/onseek.ts
src/engine/history/tape/tape.ts

<!-- done: 7 findings, files read: 2 -->
