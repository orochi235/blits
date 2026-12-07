## Paused input changes overwrite the values recorded for earlier frames
- where: src/engine/history/history.ts:265 (recordInput)
- scenario: Pause a mix with input history, change its input from 0.2 to 0.8 across two host frames at the same mix time, then project the earlier frame by number. The second reading overwrites the first entry and its sequence, so the projection cannot recover the earlier 0.2.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/project.ts, src/engine/fold/weigh.ts
- size: design
- cause: recording and lookup collapse frame identity to mix time
- confidence: sure

## Comparing cyclic host fields throws on the second recorded frame
- where: src/engine/history/history.ts:52 (same)
- scenario: A patch declares a host field containing a self-referential plain object in its reads. With input history enabled, structured cloning preserves the cycle. The next frame compares two distinct copies and recurses around the cycle until the stack overflows.
- evidence: read
- severity: medium
- fix: src/engine/history/history.ts
- size: function
- cause: recursive equality has no visited-pair tracking
- confidence: sure

## Host fields named after Object prototype properties are never recorded
- where: src/engine/history/history.ts:245 (recordHost)
- scenario: A patch declares and reads an own host field named constructor. The field changes between frames. The recording treats the inherited constructor on its empty accumulator as a field already copied, so a backward projection falls through to the live host value.
- evidence: read
- severity: low
- fix: src/engine/history/history.ts
- size: line
- cause: inherited keys count as recorded fields
- confidence: sure

## Updated Date and Map host values are mistaken for unchanged data
- where: src/engine/history/history.ts:48 (same)
- scenario: A patch reads a Date field and uses getTime() to calculate its output. Replace the date and probe the next frame. The two cloned Date instances both have zero enumerable keys, so recording skips the changed value and a later projection reads the old date. Map contents have the same problem.
- evidence: read
- severity: medium
- fix: src/engine/history/history.ts
- size: function
- cause: equality ignores state outside enumerable own keys
- confidence: sure

## A paused mix retains control and band history after their frames expire
- where: src/engine/history/history.ts:76 (noted), src/engine/history/history.ts:303 (recordBands)
- scenario: Keep a live mix paused and sync it regularly. Change a long-lived voice's weight between frames, alternating across the threshold of a rest-less channel. After the host-time history interval, Frames.push starts shedding the old numbered frames. The control log and the subject's band log keep growing with every change because their cutoff stays at the paused mix time minus the history interval.
- evidence: read
- severity: medium
- fix: src/engine/history/frames.ts, src/engine/time/transport/transport.ts
- size: design
- cause: log retention ignores expiration of held frames
- confidence: sure

## A live voice keeps expired subject records until another subject leaves
- where: src/engine/history/history.ts:432 (leave)
- scenario: Drop a large batch of subjects from a long-lived voice, then keep using the voice with other subjects without dropping any more. Even after the history window passes, the leaving records and object subjects remain strongly referenced by Leavings. The only expiry call is on the path that records another leaving.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/leavings.ts, src/engine/mix/move.ts
- size: design
- cause: expiry is triggered only by new departures
- confidence: sure

## A state serializer that returns undefined loses its state on restore
- where: src/engine/history/pack.ts:69 (unpackHeld)
- scenario: A patch uses undefined as its packed representation of a default state, and its unpack hook turns that representation back into the default state object. When a paged snapshot is restored, unpackHeld treats the representation as absent state and bypasses the hook. The next step receives undefined in place of the restored object.
- evidence: read
- severity: medium
- fix: src/engine/history/pack.ts
- size: design
- cause: absent state and packed undefined share a representation
- confidence: sure

## An excluded motion change can alter an earlier frame's already-committed trajectory
- where: src/engine/history/then.ts:34 (sampleThen)
- scenario: Commit a spring retarget at voice time 100, then insert and commit a backdated position set at voice time 50. The live run inserts the older stretch while preserving the committed retarget's position and velocity at 100. Record a frame after both commits, then queue another change in a later frame and project the recorded frame. Rejecting that later change makes sampleThen recompute both earlier stretches in effective-time order, so the retarget now starts from the backdated position and the historical pose changes.
- evidence: read
- severity: medium
- fix: src/engine/history/then.ts
- size: function
- cause: filtering a later change rebuilds committed stretches in a different order
- confidence: sure

## Host snapshots with renamed undefined properties compare equal
- where: src/engine/history/history.ts:51 (same)
- scenario: A patch declares a host field containing a plain settings object and branches on whether that object has an own enabled property. Replace { enabled: undefined } with { disabled: undefined }. The key counts match and reading enabled from the new object returns undefined, so recording suppresses the new snapshot. A historical read after that replacement still sees enabled as present.
- evidence: read
- severity: low
- fix: src/engine/history/history.ts
- size: line
- cause: comparison checks values without checking key presence
- confidence: sure

## Files read

src/engine/history/frames.ts
src/engine/history/history.ts
src/engine/history/pack.ts
src/engine/history/sorted.ts
src/engine/history/then.ts

<!-- done: 9 findings, files read: 5 -->
