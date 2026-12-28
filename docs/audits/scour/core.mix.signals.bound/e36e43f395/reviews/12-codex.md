## The cutoff checker ignores reduced motion when it samples weights
- where: src/engine/mix/signals/bound-check.ts:38 (check)
- scenario: On a mix with reduce: true, cue a voice with an explicit within ball and a slew selector with from: 0, positive riseMs, and an input of 1. Leave a reached subject just beyond the ball in the sampled ring. In normal play the first selector read has infinite dt and snaps to 1, so the bound is cutting off positive weight. The checker reads with dt=0 and sees the initial 0, so it misses the clipping even if it samples the subject every time.
- evidence: read
- severity: low
- fix:
- size: line
- cause: diagnostic setting leaves dt at its default
- confidence: sure

## A blend can advance its selector twice when it falls off lanes
- where: src/engine/mix/signals/blend.ts:204 (blended)
- scenario: Warm a laned blend with multiple probed subjects and a selector that starts calling keep only on a later frame. Before that frame, set an unrelated level. The lane read consumes the global input change and stores a lane revision in the subject's shared read cell. The selector's new keep takes the members off lanes. In the general fold the first member can reuse its carried lane share, but the next member compares the same cell against the local revision, which ignored the unrelated level. It calls the selector again, so a selector that increments a kept counter gives the second member a different blend position in the same frame.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: lane and general revisions share one cache field
- confidence: likely

## The cutoff checker skips a placed unit subject
- where: src/engine/mix/signals/bound-check.ts:43 (check)
- scenario: Use a mix keyed by undefined, as in test/engine/lanes/pull/pull.test.ts, and plot its unit subject at a point just outside an explicit within ball. Cue a constant-positive signal and probe through the check interval. The cutoff checker treats the legal subject returned by subjectAt as an empty index and never checks its positive weight. The finder diagnostic has the same ambiguity when assembling its missed list.
- evidence: read
- severity: low
- fix: src/engine/mix/signals/bound.ts, src/engine/history/seek/places.ts
- size: function
- cause: undefined is both a legal subject and the missing-index sentinel
- confidence: sure

## Files read
src/engine/mix/signals/around.ts
src/engine/mix/signals/blend.ts
src/engine/mix/signals/bound-check.ts
src/engine/mix/signals/bound.ts
<!-- done: 3 findings, files read: 4 -->
