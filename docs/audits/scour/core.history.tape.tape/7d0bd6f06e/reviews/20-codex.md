## A sync consumes a taped cue when its span fit throws
- where: src/engine/history/tape/tape.ts:233 (makeAgain)
- scenario: Cue a child of a span, seek back before the cue, and sync past it with the span's fit callback set to throw once. The replay catches the error inside the tape operation, lets redo advance the cursor, then rethrows to the sync. The next sync passes the consumed cue, so the child stays absent even though fit would now succeed. test/callbacks.test.ts has this sequence as an expected failure.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts
- size: design
- cause: failed replay operation committed without retry or rollback
- confidence: sure

## A mix dropped by an earlier seek listener still receives the seek notification
- where: src/engine/history/tape/onseek.ts:46 (told)
- scenario: On a shared transport register an onSeek listener on a mix, then register a transport onSeek listener that drops that mix. A seek that lands with the mix attached snapshots its listener, then calls the transport listener first. The mix listener still runs with the mix detached and cannot use it as a live mix at the sought position. Dispatch should skip a mix that left the transport before its turn.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/onseek.ts
- size: function
- cause: dispatch snapshot loses listener ownership
- confidence: sure

## Cutting a new branch overwrites a fade's wake time on its saved branch
- where: src/engine/history/tape/tape.ts:148 (record)
- scenario: Fade a voice while its mix sleeps, sync at 2000 to wake the fade, and record a later call on that run. Seek to 1500 between the fade call and its wake, then record another call to start a branch. Cutting wakes writes 1500 into the same Woke object the tape's inSleep wrapper retained for the original fade. Select the saved future and replay from before the fade call. The tape can now start the original fade from the replacement wake rather than its recorded wake at 2000.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/doze.ts
- size: design
- cause: branch cut mutates wake metadata shared with the old replay
- confidence: likely

## A call on one mix leaves a sibling motion waiting for the old branch's wake
- where: src/engine/history/tape/tape.ts:194 (record)
- scenario: On a shared transport, let mix B sleep and retarget its motion, then sync to wake it. Seek back between the retarget and its wake so B has the change in its dozed list again. Start a new branch with a cue on mix A, then seek forward short of the old wake. The cue clears recorded motion wake times only on A, even though it replaces the future of the whole transport. B's wakeMotions can still defer the retarget until the old branch's wake. A forward seek on the new branch should land the pending retarget as it does when the branch-starting cue is on B.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/tape.ts
- size: line
- cause: branch-wide wake cleanup limited to the call's mix
- confidence: likely

## Grouped replay assigns a recreated mix's read phase to the old instance
- where: src/engine/history/tape/tape.ts:165 (record)
- scenario: A grouped call on a persistent mix creates a child mix on the same transport and stores it in a driver variable. In a later frame the driver probes the child, then makes another grouped call on the persistent mix that cues a voice on the current child. Seek back before creation and replay both calls without a separate driver probe between them. The second group's late-read metadata updates the original child object, while the callback cues on the replacement child, whose looked flag is still false. A projection of the replayed frame can therefore include the cue in the frame's read even though it originally came afterward.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/tape.ts
- size: function
- cause: grouped read-phase restoration uses recorded object identity
- confidence: likely

## Files read

src/engine/history/tape/onseek.ts
src/engine/history/tape/stagger-branches.ts
src/engine/history/tape/tape.ts

<!-- done: 5 findings, files read: 3 -->
