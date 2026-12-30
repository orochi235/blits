## Discarded projections accumulate on a transport between frames
- where: src/engine/history/tape/outstanding.ts:26 (outstand)
- scenario: An editor pauses a mix and repeatedly calls `mix.project(t).probe(subject)` as the user moves a preview slider, discarding each projection. With no sync or cue, every call adds a strongly retained WeakRef wrapper to the same array even after GC clears its target. Memory and the work of the next subject drop grow with the number of previews instead of the number of retained projections.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: dead weak entries are never pruned
- confidence: sure

## A subject drop changes a sibling mix's retained spatial projection
- where: src/engine/history/tape/project.ts:244 (projectAll)
- scenario: Put two mixes on a transport without history and plot a subject at the center of a ball in the first mix. Cue a constant patch in the second mix with a weight composed from the first mix's `around(ball)` using `peak(around, level(0))`. Sync, retain `transport.project(now)`, and drop the subject from the first mix before probing the second mix's projection. Settlement only saves the first mix's answer. The second mix's signal reads the first copy's shared position index after the drop and gets zero instead of the original full weight, despite no sync or cue ending the projection.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/outstanding.ts
- size: function
- cause: settlement ignores projections of sibling mixes that read the dropped subject's places
- confidence: sure

## Read-ahead assessment marks subjects that already rested as uncertain
- where: src/engine/history/tape/doubt.ts:71 (doubts)
- scenario: Cue a patch for two named subjects and fade it at rest. In a live frame, probe both and let the first reach rest while the second still contributes, as in the two-subject resting fade in the projection tests. Read ahead before the second subject rests. The first subject's copied record already records its rest and the fold omits the voice, but assessment returns `held` for its channel because the voice still names the subject. The channel should remain `exact` when only rest or exact voices fill it.
- evidence: read
- severity: low
- fix:
- size: function
- cause: skipped-frame assessment ignores recorded subject rest
- confidence: sure

## Fixed-step assessment misses host fields that stop sharing a reference
- where: src/engine/history/tape/doubt.ts:28 (assessHostChanges)
- scenario: Use the host alias pattern from the projection tests, with `host.current` and `host.selected` initially pointing at the same plain object. A patch declares both fields and increments its state each fixed step when they are identical. Probe every 10 ms, save snapshots every 200 ms, and replace `host.selected` with an equal shallow copy at 30 ms. Project back to 40 ms from a later frame. The projection reconstructs from the earlier snapshot using the split fields for the whole gap. History records the alias change, but the assessor compares the fields separately, calls them unchanged, and reports `exact` where reconstruction lost the steps taken with the shared reference.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: per-field comparisons discard reference relationships between declared fields
- confidence: sure

## Files read

src/engine/history/tape/doubt.ts
src/engine/history/tape/outstanding.ts
src/engine/history/tape/project.ts
src/engine/history/tape/standing.ts

<!-- done: 4 findings, files read: 4 -->
