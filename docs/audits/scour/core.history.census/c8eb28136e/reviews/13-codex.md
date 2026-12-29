## The census leaves a late keep decision in force before the patch made it

- where: src/engine/history/census.ts:111 (voiceFields)
- scenario: A fading patch first calls `setting.keep` after 250 ms. Seek the handle during its fade, play until the patch keeps state, then seek the mix back into the fade. The restored sample bases the fade on the rebuilding seek instead of reproducing the earlier weight.
- evidence: read
- severity: medium
- fix: src/engine/voice/voice.ts, src/engine/history/seek/seek.ts
- size: design
- cause: the census classifies a frame-dependent keep decision as host state
- confidence: sure

## The census allows a frame-pruning marker to hold state between calls while classifying it as scratch

- where: src/engine/history/census.ts:465 (transportFields)
- scenario: A transport with history prunes after a middle frame cut and later prunes again while it still has dropped mixes. The second call uses the previous call's `dropCuts` to decide whether an unstamped, ungrouped drop gets the fast path or needs a scan for surviving frames. The census should classify this field as a retained pruning marker so a reset between calls cannot be treated as permitted scratch behavior.
- evidence: read
- severity: low
- fix:
- size: line
- cause: retained frame cut revision classified as scratch
- confidence: sure

## Comparing a checker output can call its application serializer and throw

- where: src/engine/history/host-equal.ts:81 (equal)
- scenario: A typed `checkDriver` scene returns a plain log row with a `toJSON` method. The output snapshot falls back to the loose clone because the row contains a function. Comparing two snapshots executes the serializer, which can throw, require an argument, or omit fields that differ. Even a row whose method simply returns a stable public summary can hide changing numeric fields from the checker.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: platform geometry comparison dispatches on any callable toJSON
- confidence: sure

## Checker equality ignores symbol fields retained by the output fallback

- where: src/engine/history/host-equal.ts:100 (equal)
- scenario: A typed driver returns a log row containing a function and an enumerable symbol-keyed status. The function forces the output fallback, which retains the symbol-keyed field. When the status changes during pause, `sameOutput` compares only string keys and accepts the changed row. The two snapshots carry different status values.
- evidence: read
- severity: low
- fix: src/engine/mix/debug/baseline.ts
- size: function
- cause: enumerable-key comparison omits symbols
- confidence: sure

## A historical motion read can keep the effect of a retarget it has cut out

- where: src/engine/history/then.ts:33 (sampleThen)
- scenario: Play the same linear tween from 0 to 100 over 1000 ms on two independent mixes. On the historical mix, keep a frame at 250 ms, then at 300 ms call `set(subject, 80, 100)` and probe to commit it. Next cue the tween on the second mix, let its voice meet the subject, and call `to(subject, 0, 200)` there and probe past 200 ms. Now project the first mix at 250 ms. The cut excludes the first mix's late set and includes the second mix's retarget by voice time. The surviving retarget still starts from the trajectory altered by the set. It should start from 20, the original tween's value at 200 ms.
- evidence: read
- severity: medium
- fix: src/values/motion/laws/chain.ts, src/values/motion/laws/changes.ts
- size: design
- cause: historical cuts filter changes without rebuilding retained stretches whose predecessors were removed
- confidence: likely

## Files read

src/engine/history/census.ts
src/engine/history/host-equal.ts
src/engine/history/then.ts

<!-- done: 5 findings, files read: 3 -->
