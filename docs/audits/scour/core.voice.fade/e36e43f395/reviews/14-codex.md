## A subject fade leaves a no-history voice eligible for reads that require an untouched handle
- where: src/engine/voice/fade.ts:45 (fadeVoice)
- scenario: Cue a stateless voice on a sum channel without history, sync and probe it, then fade just that subject and advance the mix. A project back to the fade's call time passes the no-history standing check because it is at the transport's settled boundary and the subject branch never marks the handle as written. The same whole-voice handle write fails the check. The standing check's requirement that the handle remain unwritten should apply to both.
- evidence: read
- severity: low
- fix: src/engine/voice/fade.ts
- size: line
- cause: subject branch returns before recording the handle write
- confidence: sure

## A pending voice can start at partial weight after its pre-start fade is canceled
- where: src/engine/voice/fade.ts:456 (beginRise)
- scenario: With a linear fade and no freeze before start, cue a voice to start at mix time 500. At 100, start fading it over 1000 ms with an authored start of 100. At 400, call rise with over 1000. It returns to pending but keeps a rise from weight 0.7, so its first frame at 500 has weight 0.8. The voice had yet to contribute, so it should start with its ordinary envelope as if that fade had been canceled before it showed.
- evidence: read
- severity: medium
- fix: src/engine/voice/fade.ts
- size: function
- cause: pending voices retain a recovery ramp for a fade they never showed
- confidence: sure

## Fading a subject out of an earlier voice leaves its shared motion run behind
- where: src/engine/voice/fade.ts:134 (part)
- scenario: Cue one tween on a named subject A and probe A to create its run. Cue the same tween on a disjoint named subject B on the same mix. The second voice becomes the patch's clock owner. Fade A out of the first voice with over 0. The earlier voice stops contributing, but an explicit-time tween.read(A, elapsed) can still return A's old run because only the current clock-owner voice can release it. A's run should be released when the sole voice reaching A parts it, while B's run stays intact.
- evidence: read
- severity: medium
- fix: src/engine/voice/fade.ts
- size: function
- cause: patch clock ownership is used as subject run ownership
- confidence: sure

## Fading a target-rejected subject can erase another voice's active motion run
- where: src/engine/voice/fade.ts:67 (fadeSubject)
- scenario: Cue a spring on a named subject A and let it move. Cue the same spring again with a target predicate that accepts B and rejects A. On the newer handle, call fade with subject A and over 0 as part of removing A from the scene's effects. The fixed-list guard does not cover target predicates, and part releases A's run because the newer voice owns the patch's clock. The earlier voice still reaches A but loses its ongoing spring stretch. A fade on a voice that excludes A should leave the earlier voice's run intact.
- evidence: read
- severity: medium
- fix: src/engine/voice/fade.ts
- size: function
- cause: reach guard covers fixed lists only, and release follows the patch clock owner
- confidence: sure

## Spreading a selector setting drops its typed keep method
- where: src/engine/voice/sample-setting.ts:132 (SelectorSetting.keep)
- scenario: Extend the selector in test/engine/mix/signals/blend.test.ts that already makes a spread copy of its setting. Pass that copy to another stateful Signal during the same selector call. The copy type includes keep, so the call typechecks, but at runtime object spread skips the prototype getter and the nested signal throws when calling keep. The copy should be usable as the Setting its inferred type promises.
- evidence: read
- severity: low
- fix: src/engine/voice/sample-setting.ts
- size: function
- cause: a public setting member lives on a non-enumerable prototype accessor
- confidence: sure

## Dropping the last stray subject can erase another subject's retained motion at retirement
- where: src/engine/voice/drop.ts:88 (drop)
- scenario: Without history, play the same tween on two disjoint named voices for A and B. Probe both, retire A's voice and sync so its named subject enters the stray index, then drop A. Dropping A releases its run but leaves an empty reverse-index entry for the tween. When B's voice later retires, unplay sees that empty entry as evidence of outstanding stray runs and releases every run, including B's. An explicit-time read on B's retired handle then loses the run it would retain if B had played alone.
- evidence: read
- severity: medium
- fix: src/engine/voice/drop.ts, src/engine/voice/stagger/stray-subjects.ts
- size: function
- cause: an empty reverse stray index still triggers bulk release
- confidence: sure

## Files read

src/engine/voice/drop.ts
src/engine/voice/fade-options.ts
src/engine/voice/fade.ts
src/engine/voice/sample-setting.ts

<!-- done: 6 findings, files read: 4 -->

