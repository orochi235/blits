## Restoring a collected object subject creates state for a primitive subject
- where: src/engine/history/paging.ts:83 (Keys.subject)
- scenario: Page a stateful object subject keyed by its string ID, release the object and let it be collected, then prepare and seek to a frame that held it. The dead WeakRef and the deleted registry entry both make the lookup return the string ID as a subject. Subject restore and voice revival install history under that string even though the object subject can never be probed again.
- evidence: read
- severity: medium
- fix: src/engine/history/unpage.ts, src/engine/voice/gone/revive.ts
- size: design
- cause: dead object keys are indistinguishable from primitive subjects
- confidence: sure

## Dropping subjects while paused keeps their records after the frames expire
- where: src/engine/history/history.ts:495 (leave)
- scenario: Hold a live voice at rate zero, keep syncing, and repeatedly probe and drop distinct subjects, as a changing collection can do. Each departure adds a subject and record to the voice's leavings. The expiry watermark stays at the same mix time even when Frames discards the corresponding numbered frames by host age. The retained records and subject references grow for the duration of the pause.
- evidence: read
- severity: medium
- fix: src/engine/history/leave-expiry.ts, src/engine/history/seek/leavings.ts
- size: design
- cause: leaving retention uses mix time alone
- confidence: sure

## Earlier frames in a completed pause stop aging by host time
- where: src/engine/history/frames.ts:37 (Frames.push)
- scenario: With 100 ms of history, pause for 80 host ms, record several numbered frames, then resume at rate 0.01. Hundreds of host ms later an early numbered frame inside the pause is still seekable because mix time barely moved. As soon as time changes, push stops applying the host-age cutoff to the previous held run. The latest frame at the paused mix time can remain a mix-time anchor, while earlier frames from that run should expire by host age.
- evidence: read
- severity: medium
- size: design
- cause: host-age pruning only visits the newest equal-time run
- confidence: sure

## A documented store load can omit the exact paused frame requested
- where: src/engine/history/paging.ts:228 (prepare)
- scenario: Record two frames at mix time 100 during a short pause, resume before either expires by host age, and let both page out. A store implementing the documented load contract returns the latest frame at or before 100 and every frame after 100. After prepare(100), project({ frame: earlierSeq }) still fails because the exact earlier frame was omitted. Its associated controls and input baselines can likewise be omitted by a load at the same time.
- evidence: read
- severity: medium
- fix: src/types/history.ts, src/engine/history/unpage.ts
- size: design
- cause: the store query is keyed by time while restore can address an earlier sequence at that time
- confidence: sure

## Host recording breaks reference identity between declared fields
- where: src/engine/history/history.ts:290 (recordHost)
- scenario: A patch declares reads of current and selected, and branches on setting.host.current === setting.host.selected. Give both host fields the same object for a frame. The live condition is true, but projecting that frame evaluates it as false because the fields were cloned independently. Replacing selected with a separate but equal object on the next frame also looks unchanged to the history comparison.
- evidence: read
- severity: medium
- size: function
- cause: cloning fields separately flattens cross-field aliases
- confidence: sure

## A store write failure discards input, band and host history before it can be retried
- where: src/engine/history/history.ts:115 (older)
- scenario: Use a history store backed by synchronous storage that temporarily throws on page, for example when a browser write hits its quota. When a host, input or band record ages out during a probe, older splices it from memory before pageOut calls the store. After storage is freed, later probes cannot retry that batch and past reads lose its values. Controls and subject snapshots already remove entries only after paging succeeds.
- evidence: read
- severity: medium
- size: design
- cause: aging logs are truncated before successful persistence
- confidence: sure

## A later tween change makes past projections recalculate an already-recorded duration
- where: src/engine/history/then.ts:19 (sampleThen)
- scenario: Use the supported per-subject tween duration callback with a duration that can change between retargets. Commit a retarget at elapsed 20 with a 200 ms duration and probe at elapsed 70. Change the callback's answer to 400 ms, commit a second retarget at elapsed 100, then project the frame at 70. Filtering out the second retarget also rebuilds the first from scratch, asks the callback again, and uses 400 ms for the stretch that originally took 200 ms.
- evidence: read
- severity: medium
- fix: src/values/motion/laws/chain.ts, src/values/motion/laws/changes.ts
- size: design
- cause: rebuilding surviving stretches resamples their release-time configuration
- confidence: sure

## Paging two departures of one subject in the same frame loses the original life
- where: src/engine/history/paging.ts:91 (pageOut)
- scenario: Probe a subject with a stateful patch, drop it, probe it again to create a fresh state, and drop it again without a sync. In memory a projection to before the drops uses the first departure's state. When both departures expire, leave-expiry pages them separately under the same mix, voice, subject and seq. A conforming store keeps only the second payload, so a prepared projection to before the drops starts from the wrong life.
- evidence: read
- severity: medium
- fix: src/engine/history/leave-expiry.ts, src/engine/history/seek/leavings.ts, src/engine/history/unpage.ts
- size: design
- cause: one store key is used for distinct same-frame departure events
- confidence: sure

## A seek during an asynchronous prepare makes it resolve without preparing the requested time
- where: src/engine/history/paging.ts:229 (prepare)
- scenario: Start prepare for an archived time using an asynchronous store, then seek back to a newer time still in memory before the load resolves. The seek invalidates pending loads when it cuts the store. The pending prepare then resolves normally without installing any records, so the caller can immediately get HistoryMiss when projecting the time it just awaited. A retry against the new branch or an explicit rejection would let the caller distinguish the cancellation from success.
- evidence: read
- severity: medium
- fix: src/engine/history/unpage.ts
- size: function
- cause: an invalidated pending load exits through the success path
- confidence: sure

## Driver replay comparisons accept a change in the sign of zero
- where: src/engine/history/history.ts:55 (equal)
- scenario: A driver tested with checkDriver outputs plain numeric velocity components or samples. If original playback emits -0 for a component and replay emits +0 for it, the equality check treats the outputs as identical. That can hide a replay difference a consumer observes when deriving a heading with Math.atan2 or inspecting the sign with Object.is.
- evidence: read
- severity: low
- size: line
- cause: strict equality folds signed zero
- confidence: sure

## Files read

src/engine/history/frames.ts
src/engine/history/history.ts
src/engine/history/paging.ts
src/engine/history/sorted.ts
src/engine/history/then.ts

<!-- done: 10 findings, files read: 5 -->
