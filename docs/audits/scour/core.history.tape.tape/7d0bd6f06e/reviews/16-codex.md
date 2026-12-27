## An onSeek listener added to a later mix hears the seek already being dispatched
- where: src/engine/history/tape/onseek.ts:44 (told)
- scenario: On a transport with mixes A and B, register B.onSeek from the transport's onSeek listener, or from A's listener before B is visited. B's new listener receives the seek in progress. The listener decision in docs/decisions.md says additions during dispatch wait for the next dispatch.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: listener lists are snapshotted per mix after dispatch has already begun
- confidence: sure

## Replaying a Mix.call that joins a mix adds another transport member each time
- where: src/engine/history/tape/onseek.ts:126 (recordCall)
- scenario: Mount a cueing mix on a transport inside another member's Mix.call callback, using mix(kit, { transport }). Seek back before the call and play it again, as a driver can do when replaying a scene change. The first mix stays in Transport.members, and replay constructs and joins another one. Transport.join skips recording join metadata during replay, so further rewinds cannot even identify the replay-created mix as a later join. Each pass adds a member that survives the call's rewind.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts, src/types/mix.ts
- size: design
- cause: grouped replay reruns transport membership creation without restoring or reusing joins
- confidence: sure

## A patch can register seek listeners during a read
- where: src/engine/history/tape/onseek.ts:32 (onSeek)
- scenario: A patch's sample callback lazily subscribes its own mix to onSeek on its first probe. The subscription succeeds and receives later seeks, including after seeking back past the read that installed it. The callback decision and Mix.call documentation allow a patch callback to read its mix and require mutations to be refused.
- evidence: read
- severity: low
- fix: src/engine/time/transport/transport.ts
- size: function
- cause: listener registration omits the read guard used by mix mutations
- confidence: sure

## A live replay error can remove the failed cue from the tape
- where: src/engine/history/tape/tape.ts:169 (record)
- scenario: Cue a child under a span with a custom fit callback, seek back before the child was cued, then seek forward to replay it. Use a fit callback that throws once on the replay, like the transient fit fault in test/seek-regressions.test.ts. The live replay lets the exception escape from the operation inside redo. The tape can lose the redo entry before the seek rolls back, so the retry skips the child. The projected replay already catches failures inside the operation and rethrows after redo has completed.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the operation protects the redo cursor only during projected replay
- confidence: likely

## Same-time sibling stamps collide when idAt has no ID for those entries
- where: src/engine/history/tape/tape.ts:196 (record)
- scenario: Use a Tape adapter that can return stable IDs only for some entries, as allowed by the optional result of Tape.idAt. Follow the same-host-time fork in test/taperate.test.ts with no IDs available for either branch head. The presence of the method disables sibling timestamp disambiguation. Both heads receive the same predecessor and timestamp, and their fallback keys collide. Switching back to the first branch returns the second branch's frame metadata.
- evidence: read
- severity: low
- fix: src/engine/history/tape/stagger-branches.ts
- size: design
- cause: method availability is treated as entry identity availability
- confidence: sure

## Files read

src/engine/history/tape/onseek.ts
src/engine/history/tape/stagger-branches.ts
src/engine/history/tape/tape.ts

<!-- done: 5 findings, files read: 3 -->
