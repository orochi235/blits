## Restoring a nested keep can give the next owner the inner owner's state
- where: src/engine/voice/setting.ts:40 (keeping)
- scenario: In a patch, initialize owner A with an initializer that calls keep for owner B, then call keep for owner C in the patch body. Give B a numeric state and C an object with a counter. After paging the subject through a history store, A consumes the first saved value and skips its initializer, so B consumes nothing. C receives B's number and its counter access fails or gives the wrong result. Each owner should recover its own value.
- evidence: read
- severity: medium
- fix: src/engine/voice/setting.ts, src/engine/history/pack.ts
- size: design
- cause: flat restoration queue omits nesting boundaries
- confidence: sure

## A nested probe of another subject overwrites the outer patch's setting
- where: src/engine/voice/voice.ts:352 (Voice.setting)
- scenario: With lanes disabled, cue one patch for subjects A and B with delays 0 and 20 ms. In A's at callback at mix time 50, probe B, then use setting.elapsed and setting.keep. B's probe primes the same VoiceSetting and leaves keepOn pointing at B. A reads B's elapsed of 30 and uses B's kept state. A should still read 50 and use its own kept state.
- evidence: read
- severity: medium
- fix: src/engine/mix/probe.ts, src/engine/fold/contribution.ts, src/engine/fold/weigh.ts, src/engine/voice/voice.ts
- size: design
- cause: callback settings and keep context have no reentrant scope
- confidence: sure

## Fixed-step elapsed disagrees with the public Setting contract
- where: src/engine/voice/setting.ts:139 (VoiceSetting.settle)
- scenario: Use a forward stateful patch with stepMs 10 and probe it for the first time at mix time 30 after cueing it at 0. Each fixed step's setting.elapsed reads its own tick position, yielding 10, 20 and 30. The public Setting.elapsed documentation promises the sampling frame's elapsed for all three callbacks. Code following that contract can choose a different branch on the earlier ticks.
- evidence: read
- severity: low
- fix: src/types/patch.ts
- size: line
- cause: elapsed documentation predates per-tick clock sampling
- confidence: sure

## A cue's explicit seek is ignored while the voice freezes before its start
- where: src/engine/voice/voice.ts:710 (Voice constructor)
- scenario: Cue a linear 100 ms patch at a future start with freeze: 'before' and seek: 40. A probe before that start shows the frame at 0 because the constructor sets anchorElapsed but leaves pendingSeek false, so shownTime returns 0. Cueing it with the same start and freeze and immediately calling handle.seek(40) shows 40. The schema promises the chosen frame while waiting in both cases.
- evidence: read
- severity: medium
- size: line
- cause: cue seek never marks the held clock as selected
- confidence: sure

## A fixed step before a rate change is sampled on the replacement clock
- where: src/engine/voice/setting.ts:141 (VoiceSetting.settle)
- scenario: Cue a forward stateful patch with stepMs 10 and a 100 ms pass. Sync at 0 and 25 without probing the subject, set the handle rate to 2 at 25, then sync and probe at 35. The tick with timestamp 20 reads elapsed 15 from the new clock extrapolated backward from 25. If the subject was probed at 20, that same tick read 20. Per-tick sampling should use the clock that actually covered 20, so ordinary rate changes do not change what an earlier tick saw based on when the subject was probed.
- evidence: read
- severity: medium
- fix: src/engine/voice/setting.ts, src/engine/time/origin.ts
- size: function
- cause: deferred sampling looks only at the current clock
- confidence: sure

## History reclassifies a paused backward freeze as live
- where: src/engine/voice/voice.ts:776 (Voice.stateAt)
- scenario: With history, cue a finite voice backward with freeze: 'before', let it reach elapsed 0 and freeze, then pause it with handle.rate = 0. Live advancement preserves the frozen state at the start when the clock is standing still. Seek back to a recorded paused frame after advancing past it. stateAt sees zero heading and applies only the forward-end freeze check, so the handle reports live at the historical frame where it originally reported frozen.
- evidence: read
- severity: low
- fix: src/engine/voice/voice.ts, src/engine/history/seek/seek.ts
- size: design
- cause: controls omit the frozen edge when heading is zero
- confidence: sure

## Files read

src/engine/voice/setting.ts
src/engine/voice/voice.ts
<!-- done: 6 findings, files read: 2 -->
