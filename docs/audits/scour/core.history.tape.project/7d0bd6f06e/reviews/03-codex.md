## A reentrant projection can hang while a recorded call is replaying
- where: src/engine/history/tape/ahead.ts:155 (playTo)
- scenario: Record a Mix.call callback that projects its own mix ahead, then record another call at a later frame. Seek back before both and sync forward so live replay reruns the callback. During that callback, its nested projection sees a due tape entry, but replay returns immediately because the tape is already being walked. playTo reports that it stopped short without consuming the entry, and playAhead retries the same entry forever. The nested projection should either complete without walking that tape or fail explicitly.
- evidence: read
- severity: high
- fix:
- size: function
- cause: replay guard leaves a due entry pending with no progress
- confidence: sure

## Projection merges distinct recorded frames at the same mix time
- where: src/engine/history/tape/ahead.ts:155 (playTo)
- scenario: While the mix rate is zero, sync at distinct host times and make a recorded call before probing in each frame. Use a weight signal whose kept state advances on each read. Seek to before the paused interval and project past it. Replay consumes both frames in one playTo call because both stamps have the same mix time, and the stage is warmed only once. Live playback reads the signal once per frame, so its state and the eventual pose can differ.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/tape.ts
- size: function
- cause: tape batches are bounded by mix time instead of frame sequence
- confidence: likely

## A backward projection without history accepts patches that read mutable host fields
- where: src/engine/history/tape/standing.ts:17 (unfit)
- scenario: Cue a stateless patch declaring reads: ['pointer'] whose output uses setting.host.pointer. Probe at time 100 with pointer = 1, change pointer to 2, and sync to 200 without changing the mix. project(100) accepts the mix and computes with 2. The gate promises an exact reconstruction and should reject the read because the old host value was never recorded.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: exactness gate overlooks declared host inputs
- confidence: sure

## A replayed anchor cannot find a target that had already finished
- where: src/engine/history/tape/copy.ts:32 (copyAhead)
- scenario: With history and a tape, let a named voice finish, then cue a second voice anchored after it. Seek to a frame between the finish and the second cue and project past that cue. Live replay can place the second voice using the target in the mix's gone list. The projection starts with only cued voices and an empty gone list, so the replayed cue has no target and can stay pending.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: projection drops the finished voices used for anchor lookup
- confidence: sure

## An immediate subject fade after a frame's probe rewrites that numbered frame
- where: src/engine/history/tape/project.ts:210 (copyBack)
- scenario: With history, probe a contributing subject at time 100 and save the frame number. In the same frame, fade only that subject with over: 0, then sync to 200. Reading the saved frame should show the contribution from the probe. The strict projection passes only the sequence to fadesThen, which retains the same-frame parted entry and makes the copied voice exclude the subject.
- evidence: read
- severity: medium
- fix: src/engine/voice/fade.ts, src/engine/subject/subject.ts
- size: design
- cause: subject fade records lack before-read timing
- confidence: sure

## Numbered projections can replay an input value from a later paused frame
- where: src/engine/history/tape/project.ts:270 (recall)
- scenario: Enable history.inputs, hold the mix rate at zero, and probe a voice with an input weight in two distinct frames at the same mix time, changing the input between probes. Resume, then project the first numbered frame. recall gives the copy the whole inputs log, whose same-time entry has been replaced with the later value. The fold uses that value and assess treats it as exact. The first frame should retain and replay its own input.
- evidence: read
- severity: medium
- fix: src/engine/history/history.ts, src/engine/fold/weigh.ts, src/engine/history/tape/doubt.ts
- size: design
- cause: input history coalesces distinct frames by mix time and ignores the frame cut
- confidence: sure

## A backward projection uses the last synced reduction setting
- where: src/engine/history/tape/copy.ts:88 (mirror)
- scenario: Use a reduce callback, sync with it returning false, and leave a voice partway through a fade-in at a historical frame. Change the callback's result to true and project that earlier frame before another sync. The copied fold uses the old reducedNow and still applies the fade-in, although project documents that reduced motion reads the callback's current result.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: historical fold inherits the cached reduction flag
- confidence: sure

## A projection's weight followers ignore the mix's last wake time
- where: src/engine/history/tape/project.ts:164 (projectAll)
- scenario: Use a slew or lag weight that has read a subject before the mix sleeps. Change its input to wake the mix, then compare a projection and the next live probe at the same later time. The follower normally limits its advance using the mix's wokeAt note. Projection probes and stage warming call fold directly, so reading.mix is never set to the copy and the follower counts the sleeping gap, or uses an unrelated mix's note in a nested read.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/copy.ts, src/engine/mix/signals/signals.ts
- size: function
- cause: projection folds omit the current-mix signal context
- confidence: sure

## Assess reports exact after a capped gap changes a stateful weight
- where: src/engine/history/tape/doubt.ts:69 (doubtOf)
- scenario: Use a stateless patch with a slew weight wrapping a plain constant function, starting at zero, and maxDt set to 20 ms. Probe while the weight is still rising and project 100 ms ahead inside a stretch with no events. The projected slew advances by only 20 ms, while live probes every 20 ms would advance by 100 ms. assess reports exact because it only considers kept signal state in backward projections.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: forward signal exactness assumes uncapped elapsed time
- confidence: sure

## Read-ahead stages lose the live pose history used by from-current cues
- where: src/engine/history/tape/copy.ts:87 (mirror)
- scenario: Probe an animating subject on a live mix, so its pose is kept on its chain head. After seeking back, project across a known event that creates a stage and then across a taped from: 'current' cue for that subject. The first copy can look up the live probe samples, but the following copy points poseHost at the preceding copy, which holds neither those samples nor the original pull trail. The new cue can take its base from a fold at the projected time instead of the earlier pose.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: successive copies replace the original pose host
- confidence: sure

## Files read

src/engine/history/tape/ahead.ts
src/engine/history/tape/copy.ts
src/engine/history/tape/doubt.ts
src/engine/history/tape/project.ts
src/engine/history/tape/standing.ts

<!-- done: 10 findings, files read: 5 -->
