## Same-time pulls retain every distinct batch even after its subjects are dropped
- where: src/engine/lanes/pull/trail.ts:105 (Trail.record)
- scenario: Pause an already sampled mix at rate 0, with no retarget from current yet, and repeatedly pull a newly mounted object into a one-row column and then drop that object. Every invocation adds a pull to the same frame. Forgetting the object only changes the lookup, leaving the batch's buffers and its strong list reference behind. Memory grows with the number of mounts even though no subjects from those pulls remain live. Reordering the same live subjects in different batches also grows the frame.
- evidence: read
- severity: medium
- fix: src/engine/lanes/pull/pull.ts
- size: design
- cause: history accumulates by batch identity instead of the latest values per subject and channel
- confidence: sure

## An outer pull reads back overwritten output as its retarget sample
- where: src/engine/lanes/pull/pull.ts:249 (pullBatch)
- scenario: Pull [a, b] into one numeric column x. While evaluating b, have its patch pull unrelated c into x.subarray(0, 1) as reusable scratch. If a wrote 10 and c wrote 80, the outer trail keeps 80 for a. A subsequent retarget from current can therefore start a at c's pose. A watched pull likewise attributes 80 to a even though its row wrote 10.
- evidence: read
- severity: medium
- fix: src/engine/lanes/pull/trail.ts
- size: design
- cause: staging detects overlap between this call's columns only
- confidence: sure

## An earlier outer row can supersede a later nested sample
- where: src/engine/lanes/pull/pull.ts:249 (pullBatch)
- scenario: With lanes off, pull [a, b] and let a's externally supplied weight first be 0.25. In b's patch change that weight to 0.75 and pull just a into a separate buffer. The nested read of a is a full read because b is the active subject. The nested buffer contains the later value, but the outer pull records its earlier a row after the nested pull and gives it a later sample order. A retarget from current then starts from the earlier value.
- evidence: read
- severity: medium
- fix: src/engine/lanes/pull/trail.ts
- size: design
- cause: sample order is assigned to the completing batch rather than its rows
- confidence: sure

## A later row's exception erases the completed prefix from retarget history
- where: src/engine/lanes/pull/pull.ts:249 (pullBatch)
- scenario: Pull a moving subject a at one time, advance the mix, then pull [a, b] with a patch that throws only on b. The host's first row now contains a's new x and the engine keeps the motion work it did for a. With default retarget options, the exception skips recording a's completed row and a later cue from current uses the older x. With retargets enabled and lanes off, the same completed row already went through mix.keep and can supply its new x.
- evidence: read
- severity: medium
- fix: src/engine/lanes/pull/trail.ts
- size: function
- cause: trail publication requires the entire batch to succeed
- confidence: sure

## A general-path pull can publish channels it never wrote
- where: src/engine/lanes/pull/pull.ts:414 (readAll)
- scenario: Enable retargets and pull only x from a pose with x and y. Then cut the old y voice and cue a y voice from current. With lanes off, mix.keep recorded a whole pose, so the new voice takes the old y that the pull never wrote. For the warmed lane copy path the trail has only x, and the new voice correctly falls back to a fresh fold for y. A pull with no columns likewise publishes the entire general-path pose with retargets enabled.
- evidence: read
- severity: medium
- fix: src/engine/lanes/pull/trail.ts, src/engine/lanes/pull/probes.ts
- size: design
- cause: the general path uses the full-pose probe cache for a partial read
- confidence: sure

## A later row's duration callback can throw before the pull writes its first row
- where: src/engine/lanes/pull/pull.ts:211 (pullBatch)
- scenario: Warm repeated pulls of [a, b] on a laned tween with a per-subject ms callback. Queue an explicitly timed retarget for b and have the duration callback throw for that release. On the next pull, markRead authorizes the fill to sample b's pending change before readAll writes a. The fill throws and leaves a's output untouched. With lanes off, a's row is written before b's duration callback throws. If an earlier row instead has its own throwing patch, the fill can call b's callback even though the pull would never reach b. Rolling back the motion cannot undo the callback.
- evidence: read
- severity: medium
- fix: src/engine/lanes/crowd/sample.ts, src/values/motion/motions.ts
- size: design
- cause: speculative sampling treats explicitly timed releases as safe even when they run user callbacks
- confidence: sure

## An earlier patch can observe a motion started for a row the pull has yet to read
- where: src/engine/lanes/pull/early.ts:58 (Early.started)
- scenario: Warm repeated pulls of [a, b] with a spring at weight zero, so b has a lane position but no started spring. Add an off-lane patch on a that uses spring.read(b, 0) to choose one of two numeric outputs. Before the next pull, turn the spring's weight up. The fill starts b before invoking a's patch, so a sees a defined value. With lanes off, a sees undefined because b has not been read yet. If a's patch then throws, undo removes b's run but cannot change what a's patch already observed.
- evidence: read
- severity: medium
- fix: src/engine/lanes/crowd/sample.ts, src/values/motion/motions.ts
- size: design
- cause: a speculative start is published to the motion's public lookup before its row is read
- confidence: sure

## Files read

src/engine/lanes/pull/early.ts
src/engine/lanes/pull/pull.ts
src/engine/lanes/pull/trail.ts

<!-- done: 7 findings, files read: 3 -->
