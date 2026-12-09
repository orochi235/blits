## Unsubscribing a later duplicate listener removes the earlier registration
- where: src/engine/history/tape/onseek.ts:16 (listen)
- scenario: Register seek listeners A, B, and A again using the same function object for A. Unsubscribe the third registration and seek. The callbacks run B then A because indexOf removes the first registration. The surviving registrations were added A then B.
- evidence: read
- severity: low
- fix:
- size: function
- cause: registration lookup by callback identity
- confidence: sure

## A relative seek inside Mix.call is replayed from its destination
- where: src/engine/history/tape/onseek.ts:69 (call)
- scenario: Sync a history-backed mix to 100, then call mix.call('skip', () => mix.seek(mix.now + 50)). The first callback starts at 100 and lands at 150. The callback's entry is stamped after the seek at 150, and its inner jump is suppressed by calling. After seeking back before 100 and replaying to 150, replay begins the entry's frame at 150 and invokes the callback there. It now requests 200 and can also emit another onSeek notification during replay. A recorded callback must start from the clock state it originally saw, or this call order must be refused.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: callback frame captured after reentrant seek
- confidence: sure

## Mix.call records a pre-read cue as late if its callback probes the mix
- where: src/engine/history/tape/onseek.ts:73 (call)
- scenario: After syncing an unread frame, use Mix.call to cue a visible voice and then probe its subject for the first time in the frame. The original cue is early and appears in a historical projection of that frame. The enclosing entry is captured after the probe, so replay forces beforeRead to false even for the cue preceding the probe. Seek back before the call, replay past it, and project that replayed frame. The strict history cut excludes the cue.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/onseek.ts, src/engine/history/tape/tape.ts
- size: design
- cause: callback read phase sampled at exit
- confidence: sure

## Mix.call uses discarded-future stagger answers before it forks
- where: src/engine/history/tape/onseek.ts:69 (call)
- scenario: Cue a voice with a stagger callback driven by the current layout, leaving subjects unnamed. In a later frame make a taped call and first probe a subject. Seek back before that frame, change the layout, and start a new future with Mix.call that probes the same subject. The probe consumes the old queued answer before recordCall forks the tape. The new branch should ask for the current layout's delay.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: branch cleanup deferred until after the callback
- confidence: sure

## A saved branch loses the stagger answers its replay needs
- where: src/engine/history/tape/tape.ts:93 (forkStaggers)
- scenario: On a history-backed mix, cue a voice with unnamed subjects and a stagger based on layout. Make a later taped call and first probe a subject on that future. Seek back before that call and branch with another taped call. The old tape future remains available, but its queued stagger answers are deleted. Seek back to the fork, switch to the original branch, and replay, probing that subject again. The stagger callback is asked again and can return a different delay if the layout changed.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/tape.ts, src/engine/voice/stagger/staggers.ts
- size: design
- cause: stagger journal discards entries for retained tape branches
- confidence: sure

## Recording a new branch at the same host time overwrites the old branch's frame metadata
- where: src/engine/history/tape/tape.ts:154 (record)
- scenario: Sync to mix time 300 and cue a voice before the frame's first probe. Seek back to 200, advance by 100 host ms, probe first, then cue a different voice. With no tape entries between the fork and either cue, both entries mint the same stamp from the same predecessor. Switch back to the old future and replay it. The old cue's entry applies its own operation but replay reads the new branch's stamp metadata, including its frame sequence and early flag. For example, a read ahead can handle the old cue as late even though it preceded the read on its own branch.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/tape.ts, src/engine/time/transport/stamps.ts
- size: design
- cause: stamp keys omit branch identity
- confidence: sure

## Replaying two sync frames at the same host time creates an extra frame
- where: src/engine/history/tape/tape.ts:290 (replay)
- scenario: With history enabled, sync at host time 100 and make a recorded call. Sync again at the same timestamp and make a second recorded call in the new frame. After seeking back before both, sync so the playback clock reaches their shared host time. Replay begins the first frame at 100, treats the second frame's equal timestamp as off the recorded run, and begins it at 100 plus a held step. Neither entry was a jump or rebase, so lag stays zero. The caller sees a last replay time greater than its target, begins another frame at 100, and leaves the public frame sequence and history with an extra frame compared with the recorded run.
- evidence: read
- severity: low
- fix: src/engine/history/tape/tape.ts, src/engine/time/transport/transport.ts
- size: function
- cause: a repeated recorded host timestamp adds an unaccounted held step
- confidence: sure

## Files read

src/engine/history/tape/onseek.ts
src/engine/history/tape/tape.ts
<!-- done: 7 findings, files read: 2 -->
