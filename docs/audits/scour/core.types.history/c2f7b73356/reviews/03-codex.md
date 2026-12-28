## The store's time-only load rule can omit the state needed by a numbered frame
- where: src/types/history.ts:64 (HistoryStore.load)
- scenario: A store implements the documented minimum for each stream. A subject has a stored state at mix time 90, the transport pauses at 100, and the subject gets a new state in a later frame of that pause. Loading at 100 restores the paused frame rows but returns only the subject's state at 100. After a time projection has brought those frame rows into memory, a numbered projection of an earlier paused frame can find the frame but cannot recover the state at 90 that was still in force there. Preparing that now-resident frame skips the store.
- evidence: read
- severity: medium
- fix: src/engine/history/paging.ts, src/engine/history/unpage.ts, packages/rapier/src/store.ts
- size: design
- cause: store coverage by mix time is treated as coverage by frame
- confidence: sure

## A timing query with no selected subjects can report the passes of other subjects
- where: src/types/timing.ts:14 (TimingOptions.subjects)
- scenario: A schedule editor passes the result of filtering its selection to timing(handle, { subjects }). When the selection becomes empty, timing returns state 'never' and no subjects, but still fills plays and elapsed from the voice's overall stagger bounds. A caller using the documented subject-scoped plays to draw the selection still draws the entire voice's pass interval.
- evidence: read
- severity: low
- fix: src/engine/marks/timing.ts
- size: function
- cause: an empty explicit selection falls back to the default voice bounds
- confidence: sure

## The timing loop override cannot take the documented single-pass loop setting
- where: src/types/timing.ts:20 (TimingOptions.loop)
- scenario: An editor previews the timing of a looping cue using the same loop option it can commit to VoiceSpec. Its toggle generates false for one pass, which is the documented VoiceSpec value, but timing rejects passing that setting through. The equivalent numeric override 1 works, despite the timing docs presenting the override as using VoiceSpec.loop's counting convention.
- evidence: read
- severity: low
- fix: src/engine/marks/timing.ts
- size: line
- cause: timing's override and validation omit a supported single-pass spelling
- confidence: sure

## A transport projection exposes a mix parked before it joined
- where: src/types/transport.ts:52 (TransportProjection.of)
- scenario: On a transport with a tape, sync a frame, add a second mix at a later host timestamp, then seek to the earlier frame. has(second) reports false. Project the frame the transport is standing at and call of(second). It returns a projection of the parked mix even though the contract limits readings to mixes on the transport and the exception for historical drops.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/project.ts
- size: function
- cause: projection copies every member, including members parked before their join
- confidence: sure

## Transport.has conflates joins in different frames at one host timestamp
- where: src/types/transport.ts:161 (Transport.has)
- scenario: Sync a taped transport at host time 20, read a mix, and save the frame number. In another sync at host time 20, advance the frame number without changing the tape's depth, then create a second mix without cueing it. After syncing on and seeking to the saved frame, has(second) returns true even though the mix only joined in the later frame. The join and the sought frame have identical host times and tape positions.
- evidence: read
- severity: low
- fix: src/engine/time/transport/joined.ts
- size: function
- cause: joins record host time and tape position without frame order
- confidence: sure

## A dropped mix reports that a debugger holds its stopped clock
- where: src/types/watch.ts:131 (Watched.held)
- scenario: Hold a shared transport through one listed mix, then drop a different listed mix from that transport. Its watched entry still reports held as true even though it reads from a detached clock and its own hold() refuses because the shared hold cannot move that clock.
- evidence: read
- severity: low
- fix: src/engine/mix/debug/watch.ts
- size: line
- cause: held reads the original transport after the mix detaches
- confidence: sure

## The hold's step capability documentation omits the zero-step case
- where: src/types/watch.ts:348 (Hold.canStep)
- scenario: A debugger takes a hold before the first sync and passes zero as the step distance. The documentation says canStep is false before the first sync, but canStep(0) returns true and step(0) succeeds as a no-op. The existing hold test explicitly expects true.
- evidence: read
- severity: low
- fix: src/types/watch.ts
- size: line
- cause: the unsynced check applies only to positive steps
- confidence: sure

## Files read
src/types/history.ts
src/types/timing.ts
src/types/transport.ts
src/types/watch.ts
<!-- done: 7 findings, files read: 4 -->
