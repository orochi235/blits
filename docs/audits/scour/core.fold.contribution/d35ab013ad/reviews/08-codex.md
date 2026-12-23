## Seeking invents capped fixed steps for frames where the subject was never probed
- where: src/engine/fold/contribution.ts:514 (tick)
- scenario: Use a taped mix with lanes disabled, stepMs 10, maxDt 20, snapshots 200 ms apart, and a patch that increments a counter each step. Probe at 0, sync every 10 ms through 100, and probe the subject again only at 100. Live play takes two steps. Advance beyond 100, seek back to 100, and probe. Reconstruction treats each intervening transport frame as a subject sample and takes ten steps, so the patch returns a different counter.
- evidence: read
- severity: medium
- size: design
- cause: cap reconstruction treats sync frames as per-subject sample history
- confidence: likely

## A nested probe can suppress the outer fixed step's new events
- where: src/engine/fold/contribution.ts:556 (tick)
- scenario: Seek back on a taped mix to 100 ms. Cue a fresh fixed-step voice with an explicit start before 100 and probe its subject so it catches up. In a step stamped at or before 100, send an event, probe a different subject whose stepped voice advances in that probe, then send another event. The first send is accepted because the outer step is fresh. The nested tick restores the mix-wide seek horizon of 100 on exit, so the second send is discarded even though it belongs to the same fresh step.
- evidence: read
- severity: medium
- size: function
- cause: nested steps restore the global send horizon instead of the caller's horizon
- confidence: sure

## A dry rest fold reuses a delta calculated at a different weight
- where: src/engine/fold/contribution.ts:829 (read)
- scenario: With lanes disabled and numeric rest 0, cue a patch whose at returns x: 1 at setting.weight 1 and x: 0 at setting.weight 0.5. Probe at weight 1. Change the handle's weight to 0.5 and call atRest before probing again at the same mix time. On the dry path the voice weighs 0.5 but still contributes the cached x: 1, so atRest returns false. An ordinary probe recalculates x: 0 because deltaWeight changed.
- evidence: read
- severity: medium
- size: function
- cause: dry cache reuse omits the delta weight check
- confidence: likely

## A nested rest query overwrites the calling patch's setting
- where: src/engine/fold/contribution.ts:819 (read)
- scenario: On a general-path mix, probe subject B, then probe subject A using the same voice. In A's at callback, read setting.state, call mix.atRest(B) before any rest stamp exists, and read setting.state again. The dry fold of B writes B's state and zero weight into the shared setting. The outer callback resumes with B's state and zero weight in place of its own values.
- evidence: read
- severity: medium
- fix: src/engine/mix/signals/rests.ts
- size: function
- cause: nested rest queries lack the setting save and restore used by nested probes
- confidence: sure

## A failed state initializer marks the record rebuilt before it has fresh state
- where: src/engine/fold/contribution.ts:41 (rebuild)
- scenario: Seek a playing stateful voice and probe successfully to rebuild it. Seek the handle again without advancing the mix clock, then probe while a transient error makes its state initializer throw. The second seek starts the rebuild at the same mix time as the first. Catch the exception and retry the probe. The failed probe already set held.rebuilt to the voice's counter, so with the same origin the retry skips initialization and uses the state from the first seek.
- evidence: read
- severity: medium
- size: line
- cause: rebuild generation committed before invoking a fallible initializer
- confidence: likely

## Files read

src/engine/fold/contribution.ts
src/engine/fold/step-sends.ts

<!-- done: 5 findings, files read: 2 -->
