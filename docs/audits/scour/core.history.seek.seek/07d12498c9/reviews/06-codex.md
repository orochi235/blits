## Paused owner seeks accumulate unreachable leap records with a history store
- where: src/engine/history/seek/leaps.ts:19 (leap)
- scenario: Enable a history store and repeat the paused-mix sync and owner-seek sequence in test/seek-regressions.test.ts. The held-frame window drops old frame numbers as host time advances without advancing mix time. With a pager, keepsFrom returns negative infinity and the frame check is bypassed, so the owner keeps every leap and its pending-child references, even for held frames removed inside Frames.push that never reach the store. A bounded tape does not bound this array. Those unreachable leaps should be released.
- evidence: read
- severity: medium
- fix: src/engine/history/frames.ts
- size: design
- cause: pager bypasses reachability checks for leaps
- confidence: sure

## A forward replay loses the owner leap on its landing frame
- where: src/engine/history/seek/seek.ts:369 (seekTo)
- scenario: At mix time 20 pause a span and seek its handle across a waiting child, as in the owner-leap regression test. Advance one frame to start the child, rewind to a frame before time 20, then seek forward to 20. Replay applies the handle seek and journals the leap in its replay frame. seekTo then ticks again without moving or carrying that leap because replay already reached 20. The child is still pending in this new landing frame. Advance to start it and rewind to the landing frame number. leapBack finds no leap for that frame and stateAt treats the child as already live. The child should still be pending.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/leaps.ts
- size: line
- cause: extra landing tick without carrying the replayed leap
- confidence: sure

## A rewind keeps undrained events first sent in discarded frames
- where: src/engine/history/seek/seek.ts:558 (back)
- scenario: Sync to time 100, save its frame number before probing a subject, pause and sync again at the same mix time, then probe the subject so its stateful step emits an event stamped 100. Rewind to the saved frame before draining. The timestamp filter retains the event from the discarded frame. Probing again can emit it a second time because putBack also cut its send-count log by frame. The first copy should be removed before the branch can send it again. The same mismatch affects late first probes whose catch-up events are stamped before the sought time.
- evidence: read
- severity: medium
- fix: src/engine/mix/mixer.ts
- size: design
- cause: delivery queue cut by event time instead of emission frame
- confidence: sure

## A failed forward seek can permanently forget voices the restored history still reaches
- where: src/engine/history/seek/seek.ts:370 (seekTo)
- scenario: Use the two-mix transport and conditionally throwing span fit in test/seek-regressions.test.ts. Also let a short voice on the first mix finish before the saved frame, with its lifetime still within history. Seek farther ahead than the history window with the fit fault enabled. The first mix completes move and forget removes the departed voice using the attempted destination as its cutoff. The second mix then throws. The catch restores the old time and frame, but back can only rebuild from voices still in cued or gone. Seeking to a retained frame where the short voice played now loses its output. The failed seek should preserve the voice until a successful advance expires it.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts, src/engine/time/transport/transport.ts
- size: design
- cause: speculative movement performs irreversible history expiry
- confidence: sure

## A failed rewind between frames leaves the transport partly rewound
- where: src/engine/history/seek/seek.ts:393 (seekTo)
- scenario: Use the conditional span fit from test/seek-regressions.test.ts, sync at 50 and 150 with the fault disabled, then enable it and seek to an unrecorded time between those frames where the fit runs. The rewind moves the tape cursor, drops later frames and restores voice controls before back calls move to reach the precise target. If the fit throws there, the rewind exits before ticking or updating the host offset. The caller gets a failure with later frame numbers already gone, the transport time changed and the old offset still in force. A failed rewind should leave the previous position usable.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts
- size: design
- cause: destructive rewind precedes a fallible move
- confidence: sure

## A new branch can restore a rest interval from its discarded future
- where: src/engine/history/seek/seek.ts:69 (restore)
- scenario: Give a stateless resting fade two subjects. Save a frame before either rests, let A become neutral at 100 while B keeps the fade alive, then rise at 200 to close A's rest interval. Rewind to the saved frame, make a new branch and probe A with a non-neutral value throughout. Rewind again to a new-branch frame between 100 and 200. The first restore kept the old interval in h.rests. restedBy accepts it at the second rewind because its times straddle the target and the new frame number is higher than the discarded interval's start frame. A is restored as rested even though it never rested on the new branch.
- evidence: read
- severity: medium
- fix: src/engine/history/history.ts
- size: function
- cause: restoring rest state leaves discarded intervals in the record
- confidence: sure

## Files read

src/engine/history/seek/leaps.ts
src/engine/history/seek/seek.ts

<!-- done: 6 findings, files read: 2 -->
