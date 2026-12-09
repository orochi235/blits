## Unsubscribing a duplicate callback removes the earlier registration
- where: src/engine/history/tape/onseek.ts:16 (listen)
- scenario: Register A, then B, then A again with mix.onSeek. Unsubscribe the last registration. The next seek calls B then A because indexOf removes the first A. The surviving registrations should run A then B. If B seeks again, the surviving A can also miss the original seek altogether.
- evidence: read
- severity: low
- fix:
- size: function
- cause: unsubscription uses callback identity instead of registration identity
- confidence: sure

## A drop inside Mix.call can reuse the stagger delay from the future it replaces
- where: src/engine/history/tape/onseek.ts:66 (call)
- scenario: Follow the live-drop stagger test: meet a subject at 40 ms, drop and meet it again at 100 ms with delay 20, then seek back to 40 ms. Set the stagger callback to return 40 and run m.call('replace', () => { m.drop(a); m.probe(a); }). The inner drop skips its pre-mutation fork while calling is set. The drop consumes the old future's departure and the probe takes its delay 20. The outer record forks afterward, when that answer has already been given to the new branch. The new meeting should have delay 40.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/tape.ts
- size: function
- cause: branching cleanup runs after the callback mutates and reads the journal
- confidence: sure

## Forking the tape deletes stagger answers needed by the saved branch
- where: src/engine/history/tape/tape.ts:94 (forkStaggers)
- scenario: Meet a subject before 40 ms, drop it at 100 ms, and meet it again with a stagger delay of 20. Seek back to 40 ms and cue an unrelated voice to create a branch. Seek to the fork, switch to the original branch, and play past its drop. On the next meeting, a stagger callback now returning 40 supplies a different delay because the unrelated cue discarded the original branch's departure and answer. Picking the saved future should recover its original delay of 20.
- evidence: read
- severity: medium
- fix: src/engine/voice/stagger/staggers.ts
- size: design
- cause: stagger journals discard the previous future when the tape saves it
- confidence: sure

## Reading inside Mix.call marks its earlier cues as late on replay
- where: src/engine/history/tape/onseek.ts:73 (call)
- scenario: In an active mix, sync to 100 ms and call m.call('add', () => { m.cue(spec); m.probe(dot); }) before any other read that frame. The cue is early on the original run. Once the callback returns, record sees the mix has been read and saves a late phase for the entire call. Seek back before 100 ms and sync forward through it. The replay applies that late phase even to the cue before the probe, so a later projection of the replayed frame excludes the voice that the original frame showed.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/tape.ts, src/engine/history/seek/cut.ts
- size: design
- cause: a single phase sampled after the callback overrides every change inside it
- confidence: sure

## Mix.call replays a sleeping retarget before its original wake time
- where: src/engine/history/tape/onseek.ts:103 (recordCall)
- scenario: As in the sleeping retarget test, cue a resting tween, meet its subject, sync to 1000 ms and read m.inert. Wrap h.to(part, 10) in m.call, then wake at 1100 ms. The original untimed 100 ms retarget is moved to 1100 ms and still reads 0 there. Seek back before the call and sync through 1100 ms again. Re-running the callback stamps a new retarget at 1000 ms. The motion owner ignores wokeTo and refuses to queue it as a sleeping change while replaying, so it already reads 10 at 1100 ms.
- evidence: read
- severity: medium
- fix: src/engine/voice/stagger/strays.ts, src/values/motion/laws/changes.ts
- size: function
- cause: replay recreates the retarget without carrying its wake-adjusted timestamp
- confidence: sure

## Files read

src/engine/history/tape/onseek.ts
src/engine/history/tape/tape.ts
<!-- done: 5 findings, files read: 2 -->
