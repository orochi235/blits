## Lane refills call the same finder again within one frame
- where: src/engine/mix/signals/bound.ts:328 (runBounded)
- scenario: Cue a lane-eligible signal with a finder, probe to fill its lane, then invalidate the fill with a level change and probe again before syncing. The second fill calls findAll and invokes the finder a second time, although Finder.find is documented to run once a frame. A finder that takes the current selection from its host can therefore make the second fill use a different membership in the same frame. Role fills do the same through meetBound.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: lane fills bypass cached finder membership
- confidence: sure

## A negative ball radius admits subjects on the general path
- where: src/engine/mix/signals/bound.ts:295 (inBound)
- scenario: Resize an explicit within ball from radius 1 to -1 while a subject is half a unit from its center. The lane query returns no subjects because Grid.query rejects negative radii, but inBound squares the radius and still reads the signal for that subject with lanes disabled or during projection.
- evidence: read
- severity: low
- fix:
- size: function
- cause: membership squares the radius without checking its sign
- confidence: sure

## An around signal can be clipped against the wrong mix's positions
- where: src/engine/mix/signals/bound.ts:101 (confine)
- scenario: Plot a shared subject at the center in mix A and outside the radius in mix B. Cue a voice in B with weight A.around(ball). The signal itself returns 1 because it reads A's positions, but confine automatically installs its ball as a bound over B's positions and suppresses the contribution.
- evidence: read
- severity: medium
- fix: src/engine/mix/signals/around.ts
- size: function
- cause: carried ball metadata omits the position source
- confidence: sure

## A nested probe can overwrite the indices a bounded lane still needs
- where: src/engine/mix/signals/bound.ts:339 (runBounded)
- scenario: An active bounded lane finds [0, 1]. While filling subject 0, its patch probes a third subject whose general-path voice runs a previously unread finder that writes [2, 3]. The nested probe goes through the general path while lanes are filling. The finder writes into the same places.found array, so the outer fill resumes at index 3 and never fills subject 1.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: shared query buffer is held across patch callbacks
- confidence: sure

## Bound diagnostics call signals on subjects their target excludes
- where: src/engine/mix/signals/bound.ts:231 (check)
- scenario: A mix plots sprites and labels. A bounded voice targets only sprites and its signal reads sprite-only data. If a label is sampled just outside the ball in a development build, check calls the signal with that label and can throw from the probe. Normal contribution reads skip excluded subjects, and the diagnostic already applies that rule for a subjects list.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: diagnostic applies named membership and omits target reach
- confidence: sure

## Bound diagnostics use the last subject's pass for a new read
- where: src/engine/mix/signals/bound.ts:218 (check)
- scenario: A looping signal returns positive for a subject outside the bound only on pass 0. Advance from pass 0 into pass 1 on the eighth frame the bound is read. The check runs before the normal signal read primes the current pass, so it passes the cached pass 0 and warns even though the signal returns 0 there on pass 1.
- evidence: read
- severity: low
- fix:
- size: function
- cause: diagnostic combines current elapsed time with stale pass
- confidence: sure

## A finder can mark an index that has never been handed out
- where: src/engine/mix/signals/bound.ts:272 (mark)
- scenario: With lanes disabled, grow a finder's hitAt from 64 to 128 elements when the mix has 65 indices. If the finder returns index 65, the development warning says it is skipped but mark stamps it because it fits the backing array. Place another subject at index 65 before the frame changes and probe it. inBound uses the existing stamp and admits that subject using the invalid answer.
- evidence: read
- severity: low
- fix:
- size: line
- cause: membership validates against buffer capacity instead of index count
- confidence: sure

## Bound diagnostics reinitialize kept state on every access
- where: src/engine/mix/signals/bound.ts:222 (check)
- scenario: A signal uses two helpers with the same keep owner. One stores a value in the owner's state and the other reads it to compute the weight. A normal first read shares that state for both accesses. The diagnostic creates a fresh state for the second access, so it can warn about a positive weight that the signal would never return on a normal first read.
- evidence: read
- severity: low
- fix:
- size: function
- cause: diagnostic keep ignores owner identity
- confidence: sure

## Files read

src/engine/mix/signals/around.ts
src/engine/mix/signals/bound.ts

<!-- done: 8 findings, files read: 2 -->
