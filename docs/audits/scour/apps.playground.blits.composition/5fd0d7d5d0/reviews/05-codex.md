## A reverse stagger with no matching subjects falls back to an unstaggered clip
- where: apps/playground/src/blits/clip.ts:152 (clipOf), apps/playground/src/blits/clip.ts:227 (passesLeft)
- scenario: In the backward preset, change the backward voice's target to `() => false` and clear its freeze. Every delay is NaN because no subject matches. The score still draws two passes and offers loop stops as though the voice reached subjects at delay zero.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: empty window and absent stagger share the same fallback
- confidence: sure

## A reverse-owned clip ignores its own anchored cut
- where: apps/playground/src/blits/clip.ts:334 (placeFrom)
- scenario: With an owner at rate −1 seeking from 1000 ms, cue a 400 ms child at owner time 500 with seek 200 and end anchored to owner time 400. The score calculates a pass window from score time 300 to 700 and returns before applying the child's resolved end at 600.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: reverse placement exits before applying placed end
- confidence: sure

## Initial placement cuts a backward clip before its negatively staggered subjects finish
- where: apps/playground/src/blits/clip.ts:351 (placeFrom)
- scenario: Use the 400 ms reverse voice with seek 100 and stagger `() => -200` from the score-placement tests. The score computes 300 ms of visible play. The placement build has synced at zero without pulling the subjects, so the engine's `soonest` delay is still zero and its initial end mark is at 100 ms. Treating that provisional end as an anchored cut makes the rendered bar stop at 100 ms.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: provisional natural end treated as an explicit cut
- confidence: sure

## A paused clip uses the cue seek for all subjects regardless of stagger
- where: apps/playground/src/blits/clip.ts:160 (clipOf)
- scenario: Set a 400 ms voice's rate to zero and its stagger to `() => 100`, with no seek or freeze. Every subject has local time −100 indefinitely and shows nothing. The clip still draws an indefinite hold because `playOf` checks the unshifted local time zero. Conversely, seek −100 with stagger `() => -200` holds every subject inside the pass, while the clip shows zero passes.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: paused extent computed before applying subject delays
- confidence: sure

## A paused durationless function with a negative seek draws an indefinite hold
- where: apps/playground/src/blits/clip.ts:82 (playOf)
- scenario: Take the durationless function patch with seek −300 from the score-placement tests, set rate to zero, and leave freeze unset. The engine never reaches local time zero and contributes nothing. The period-zero branch always returns infinite passes, so the score fills the lane from the cue onward.
- evidence: read
- severity: low
- fix:
- size: line
- cause: durationless early return bypasses the stationary clock check
- confidence: sure

## Changing a span into an owner can save a composition the loader rejects
- where: apps/playground/src/blits/composition.ts:133 (Group), apps/playground/src/blits/composition.ts:148 (Group.span)
- scenario: Open the span-fit preset and change its group kind to owner. The editor spreads the old group into the new one, keeping its span settings, which the shared interface permits. The composition plays as an owner with those settings ignored, but reloading the saved composition rejects it because the loader forbids a span field on an owner.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/GroupPanel.tsx
- size: design
- cause: group variants share a span-only field
- confidence: sure

## Group weight tracks retain a subject's strength after its last contributing child leaves
- where: apps/playground/src/blits/course.ts:105 (weighing)
- scenario: Give an owner weight `s => s.col === 0 ? 1 : 0.25`. Give it a short child targeting column zero and a long child targeting column one. After the short child ends, the group stays live but the engine no longer updates its column-zero weight record. The track still takes the stale 1 from that record as its maximum instead of showing the remaining contribution of 0.25.
- evidence: read
- severity: medium
- fix: src/engine/mix/hosts.ts, src/engine/fold/weigh.ts
- size: function
- cause: max includes owner records from earlier pulls
- confidence: sure

## A forward stagger can keep playing after the score's pass bar ends
- where: apps/playground/src/blits/clip.ts:152 (clipOf), apps/playground/src/blits/clip.ts:160 (clipOf)
- scenario: In a two-column stage, use a single 400 ms forward pass with seek 200 and stagger `s => s.col * 500`. The first column plays until 200 ms after cue and the second plays from 300 to 700 ms after cue. The score draws the pass body only through 200 ms. The separate spread marker shows when the second column starts but the bar has already ended and shows none of that column's play.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: only reverse stagger participates in pass extent calculation
- confidence: sure

## A durationless child under a backward owner draws its body on the wrong side of the cue
- where: apps/playground/src/blits/clip.ts:244 (entryOf), apps/playground/src/blits/clip.ts:336 (placeFrom)
- scenario: Start an owner at zero, rate −1, seek 1000. Give it a durationless function child with rate 1, start 500, no fade or freeze, and a constant glow. The child runs while the owner reads from 1000 down to 500, and ends at score time 500. The score skips window calculation for period zero and draws an open bar starting at 500 instead.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: reverse-owner placement requires a fixed pass period
- confidence: sure

## The course erases a pending owner's weight even when a frozen child uses it
- where: apps/playground/src/blits/course.ts:105 (weighing)
- scenario: Start an owner at 500 ms with weight 0.5, no fades and freeze before, and give it a child holding a visible first key. Before the cue, the child inherits the freeze and its fold uses the owner's 0.5 weight. The voice track records that weight but the group track forces it to zero because the owner is pending.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: pending state used as a proxy for zero contribution
- confidence: sure

## Files read

apps/playground/src/blits/clip.ts
apps/playground/src/blits/color.ts
apps/playground/src/blits/composition.ts
apps/playground/src/blits/course.ts
apps/playground/src/blits/pointer.ts
apps/playground/src/blits/stagger.ts
apps/playground/src/blits/stamps.ts
apps/playground/src/blits/weight.ts

<!-- done: 10 findings, files read: 8 -->
