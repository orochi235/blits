## Repeated projections leave an unbounded list of weak references between syncs
- where: src/engine/history/tape/outstanding.ts:26 (outstand)
- scenario: A paused editor repeatedly calls project while scrubbing and discards each old projection without syncing or cueing. The transport still retains a WeakRef object per call, even after the projections are collected. A later subject drop also walks the entire accumulated list. Discarded projections should stop costing the transport memory and drop work.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: append-only weak reference registry
- confidence: sure

## A subject drop changes outstanding projections of other mixes that use its positions
- where: src/engine/history/tape/project.ts:241 (projectAll, settle)
- scenario: On one transport, plot a subject at the center of a ball on mix A and use A's around signal to weigh a constant patch on mix B. Make a transport projection at the current time, then call A.drop(subject) before asking for B's projected pose. Settlement saves only A's answer. B's unread weight consults A's copied mix, whose places still alias A's live places, and loses the contribution when the drop removes the position. B's projection should keep its pre-drop weight until the next sync or cue.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/copy.ts
- size: design
- cause: drop settlement misses cross-mix spatial dependencies
- confidence: sure

## Historical assessment misses changes in aliasing between host fields
- where: src/engine/history/tape/doubt.ts:28 (assessHostChanges)
- scenario: Adapt the current/selected reference example in test/engine/history/tape/project.test.ts so that its identity check increments state in a fixed step. Start with both fields pointing to the same selected object, then replace current with an equal-looking object at 30 ms. With 200 ms snapshot spacing, project 40 ms from the initial snapshot after syncing past 40 ms. The reconstruction uses the split references for every step in the gap and gets a different total from live play. Assessment says exact because each field compares equal in isolation, although the recorded reference relationship changed and should make the assessment stepped.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: independent field comparisons discard shared identity
- confidence: sure

## A backward read without history accepts an around weight after the ball has moved
- where: src/engine/history/tape/standing.ts:19 (unfit)
- scenario: Cue a stateless constant patch on a sum channel with an around signal over a plotted subject. Probe with the ball centered on the subject at 50 ms, then move the ball in place outside the subject's range and sync to 100 ms. In-place ball edits are exercised by test/engine/mix/signals/around.test.ts. Project back to 50 ms without history. The around signal has no input flag, and no mix call recorded the ball edit, so the eligibility check accepts the read and applies today's ball to the earlier frame. It should refuse a backward read whose weight cannot be reconstructed.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: backward eligibility misses spatial inputs
- confidence: sure

## Files read

src/engine/history/tape/doubt.ts
src/engine/history/tape/outstanding.ts
src/engine/history/tape/project.ts
src/engine/history/tape/standing.ts

<!-- done: 4 findings, files read: 4 -->
