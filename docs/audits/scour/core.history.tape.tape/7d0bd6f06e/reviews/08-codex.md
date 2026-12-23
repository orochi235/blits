## Writing immediately after switching tape branches carries stagger answers from the old branch
- where: src/engine/history/tape/tape.ts:145 (forkStaggers)
- scenario: Extend the saved-stagger-branch test with two futures that both drop and reintroduce the same subject with different stagger delays. Seek back on the second future, select the first with switchBranch, then immediately make a grouped drop and probe at the fork. The selected future already has an entry in branchStaggers, so forkStaggers skips detaching anything. The live journal still belongs to the second future because selectStaggers runs only during replay. The new branch can consume the second future's saved delay instead of asking for its own.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the branch selection is synchronized only on replay, while a host write can fork before replay
- confidence: likely

## A failed forward seek can consume a saved branch's stagger journal
- where: src/engine/history/tape/tape.ts:397 (replay)
- scenario: Seek back, switch to a saved branch with stagger answers, then seek forward into it while a patch throws during the move into its first recorded frame. Replay exchanges the journals and deletes the selected branch's saved restore entry before beginning the frame. The seek rolls back the tape and frame state, but the branch-journal exchange has no rollback, so the restored position no longer has the same branch journal state as before the failed seek.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/seek.ts
- size: function
- cause: branch-journal exchange happens outside seek rollback
- confidence: likely

## A replayed frame can place an anchor before a sibling mix updates its pinned start
- where: src/engine/history/tape/tape.ts:331 (begin)
- scenario: Put a voice with a host-time pinned start on the second mix of a transport and an anchor that follows that start on the first mix. Replay a frame whose clock correction changes where the pin lands. Replay moves each mix immediately in member order, so the first mix can place against the old start. Normal sync runs moveEach, which repins the moving mixes before any mix places its anchors.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: replay bypasses the shared pre-move pin update
- confidence: sure

## Replay moves gridded mixes on frames where normal sync keeps their sample
- where: src/engine/history/tape/tape.ts:336 (begin)
- scenario: Give a mix a 100 ms sampling grid and a reduce callback. Record a transport call at a sync between two grid boundaries, with no pending work on that mix. Normal sync skips moving it and skips asking reduce. Seek back and play across that recorded frame. Replay sees the raw mix time increase and calls move, which asks reduce and advances the mix's sampling frame even though both times round to the same sample. A reduce callback that throws at that point fails the replay on a frame that never invokes it on the original run.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts
- size: function
- cause: replay uses raw clock movement as the per-mix sampling predicate
- confidence: sure

## A forward seek can skip work landed by a repeated-timestamp sync
- where: src/engine/history/tape/tape.ts:335 (begin)
- scenario: On an unpaced tape, record a cue at a sync, then sync again with the same host timestamp to land the pending cue and record a grouped callback in that second frame. Seek back before both frames and seek forward through them on the recorded clock. The replay sees the second frame's sequence change at the same host and mix time. With no Pace and lands false in the seek, it skips move even though the mix waits. The grouped callback therefore runs before the cue has been landed, whereas the original repeated-timestamp sync lands waiting work even without a Pace.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: replay gates same-time moves on pace or a live sync's landing flag
- confidence: likely

## Files read

src/engine/history/tape/onseek.ts
src/engine/history/tape/tape.ts
<!-- done: 5 findings, files read: 2 -->
