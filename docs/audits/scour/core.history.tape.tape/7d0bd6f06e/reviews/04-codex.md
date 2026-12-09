## Unsubscribing a duplicate seek listener moves the surviving registration
- where: src/engine/history/tape/onseek.ts:17 (listen)
- scenario: Register seek listeners in the order A, B, A using the same function for both A registrations. Unsubscribe the last registration and seek. The surviving listeners run B, A instead of A, B. If B seeks again, the surviving first A misses the original seek entirely.
- evidence: read
- severity: low
- fix: src/engine/history/tape/onseek.ts
- size: function
- cause: removal by callback identity instead of registration identity
- confidence: sure

## A grouped drop after a seek back consumes stagger history from the superseded future
- where: src/engine/history/tape/onseek.ts:67 (call)
- scenario: Drop and probe a subject again on a staggered voice, then seek back before the drop. Change the data its stagger callback reads and group a new drop followed by a probe in Mix.call. The nested drop's forkStaggers is suppressed by calling, so the departure and probe consume the old future's journal entries before the outer call forks the tape. The probe uses the superseded delay instead of asking for the new one.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/onseek.ts
- size: line
- cause: stagger journal fork runs after the grouped mutation
- confidence: sure

## A seek listener registered during dispatch hears the seek that preceded its registration
- where: src/engine/history/tape/onseek.ts:35 (told)
- scenario: A transport seek listener installs a mix seek listener for subsequent seeks. That newly installed listener immediately receives the seek already being delivered. Registering a transport listener from the same callback waits until the next seek, because the transport's callback list was copied before dispatch.
- evidence: read
- severity: low
- fix: src/engine/history/tape/onseek.ts
- size: function
- cause: member callbacks are snapshotted after transport callbacks have run
- confidence: sure

## Replayed grouped changes inherit the read phase at the end of the callback
- where: src/engine/history/tape/tape.ts:121 (record)
- scenario: After a sync and before the first read, use Mix.call to cue a voice and then probe its output in the same callback. The original cue is early and shows in that frame. The callback finishes with the mix marked read, so the tape stamps the group as late and forces that phase on its cue during replay. A historical projection of the replayed frame can omit the cue even though the replayed probe saw it.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/onseek.ts, src/engine/history/seek/cut.ts
- size: design
- cause: one post-callback read phase overrides the phase of every grouped mutation
- confidence: sure

## A grouped rebase replays one sync too late
- where: src/engine/history/tape/onseek.ts:103 (recordCall)
- scenario: On a taped mix, sync at 100, call Mix.call with a callback that invokes mix.rebase(), and sync at 200. The live sync at 200 leaves the mix clock at 100. After seeking to before the grouped call, let playback cross the same recorded interval with one sync. That sync decides whether to rebase before replay invokes the callback. It advances through the gap, and the following sync inherits the pending rebase instead.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts, src/engine/history/tape/tape.ts
- size: design
- cause: replay schedules a next-sync flag after the current sync has consumed it
- confidence: sure

## Matching host timestamps on a new branch overwrite the saved branch's replay times
- where: src/engine/history/tape/tape.ts:154 (record)
- scenario: Sync at 0 and 100, set rate to 1 inside Mix.call, then sync at 200 and cue a voice. Seek back to 0, sync at 300, set rate to 2 inside Mix.call, then sync at 400 and cue again. The seek adjusts the host offset, so the second run records the two calls at the same tape timestamps as the first, but its cue is at mix time 300 instead of 200. Seek back to 0 and pick the saved branch. Seeking forward to 200 skips the old cue because its stamp now says 300.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/stamps.ts
- size: design
- cause: the stamp lookup key has no identity that distinguishes sibling entries
- confidence: sure

## Files read

src/engine/history/tape/onseek.ts
src/engine/history/tape/tape.ts

<!-- done: 6 findings, files read: 2 -->
