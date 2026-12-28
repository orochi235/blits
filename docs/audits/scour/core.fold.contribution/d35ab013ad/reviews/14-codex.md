## A partially successful capped batch replays ticks that never ran
- where: src/engine/fold/step-batches.ts:22 (noteBatch)
- scenario: With stepMs 10 and maxDt 20, keep a snapshot at 0 and next probe at 100. Tick 9 succeeds and tick 10 throws once, as in the retry pattern in test/frame.test.ts. Skip the retry and probe at 120, then seek to 120 with the original snapshot still the most recent. The logged end at 100 is 9, so reconstruction runs ticks 8 and 9 before ticks 11 and 12. Live play ran 9, 11 and 12. A state counter therefore comes back as 4 instead of 3.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts
- size: design
- cause: the log loses the first successful tick of a partial batch
- confidence: sure

## A handle rebuild erases capped batches that an in-memory seek can still need
- where: src/engine/fold/contribution.ts:53 (rebuild)
- scenario: With stepMs 10, maxDt 20 and sparse subject probes, keep a snapshot at 0, sync every 10 ms and probe at 100. Live play steps at 90 and 100. Set history.every above 100 ms, play beyond 100, rebuild the handle and probe to apply the rebuild. Now seek the mix back to 100. The snapshot at 0 survives, but its subject's batch log was deleted. Reconstruction falls back to every transport frame and runs ticks at 10 through 100. It should still have the in-memory record of the two steps actually taken.
- evidence: read
- severity: medium
- fix: src/engine/fold/step-batches.ts, src/engine/history/seek/seek.ts
- size: design
- cause: batch history stores only the current rebuild generation
- confidence: likely

## Capped reconstruction loses a reduced-motion step between fixed batches
- where: src/engine/fold/contribution.ts:246 (contribution)
- scenario: Use stepMs 10, maxDt 20, and a patch that counts calls to step. Keep a snapshot at 0 and set history.every above 100. Probe at 40 normally, at 60 with reduced motion on, and at 100 with it off. Live play makes two fixed steps, one reduced-motion step, then two more fixed steps. After advancing and seeking back to 100, the retained batch history supplies only the two fixed batches. The count comes back as 4 instead of 5.
- evidence: read
- severity: medium
- fix: src/engine/fold/step-batches.ts
- size: design
- cause: the variable-step path advances state and ticks outside the batch log
- confidence: sure

## A remapped retarget jumps on its first frame
- where: src/engine/fold/contribution.ts:265 (contribution)
- scenario: Show x = 0, then replace that voice with linear keys targeting x = 100 at the end of a 100 ms patch. Cue the keys with from: 'current' and a remap window of [50, 100]. At the new voice's start, the fold passes source phase 0.5 to the keys reader, so it shows x = 50. The retarget must leave from x = 0 under the rule in docs/decisions.md.
- evidence: read
- severity: medium
- fix: src/values/motion/patch.ts
- size: design
- cause: a captured base only replaces the stop at source phase zero
- confidence: sure

## Pulls can supply retarget speed from frames older than the latest pull
- where: src/engine/fold/contribution.ts:737 (slopeFor)
- scenario: Cue a silent from: 'current' voice first to enable per-subject pull recording, as in test/engine/lanes/pull/history.test.ts. Pull A at 10 and 20 while its x is rising, then pull only B at 30. Retarget A to a lower x. A's per-subject probe rows still supply x from 10 and 20, so the retarget initially keeps rising. CueSpec.from promises no speed from pull when the subject did not appear in both of the latest pull frames.
- evidence: read
- severity: medium
- fix: src/engine/lanes/pull/pull.ts, src/engine/lanes/pull/probes.ts
- size: design
- cause: slope selection loses global pull frame membership
- confidence: sure

## A delayed retarget leaves at the wrong speed after a rate change
- where: src/engine/fold/contribution.ts:724 (slopeFor)
- scenario: Read a subject advancing at 1 unit per mix ms, then retarget it with a 40 ms channel delay at rate 1. After the base has been captured, double the voice's rate while the channel still waits. The stored derivative is 1 unit per voice ms, so the first segment starts at 2 units per mix ms when the delay expires. CueSpec.from says the channel leaves at the subject's captured speed in mix time.
- evidence: read
- severity: medium
- fix: src/values/motion/patch.ts
- size: design
- cause: the derivative uses the clock speed at capture instead of departure
- confidence: sure

## A cached rest read can leave a stateful signal classified as stateless
- where: src/engine/fold/contribution.ts:856 (read)
- scenario: With lanes off, call atRest for a voice whose weight signal initially returns 1 directly. At the same mix time, enable a branch of the signal that calls setting.keep to initialize a per-subject filter and still returns 1. Call atRest again. The same-time dry fold initializes the filter without marking the voice as keeping state. Later reads reuse that entry and never notice its initialization, so the mix can still classify the voice as exact when projecting its stateful weight.
- evidence: read
- severity: low
- fix: src/engine/fold/contribution.ts
- size: function
- cause: the dry fold misses keep calls made during weight evaluation
- confidence: likely

## Files read

src/engine/fold/contribution.ts
src/engine/fold/step-batches.ts

<!-- done: 7 findings, files read: 2 -->
