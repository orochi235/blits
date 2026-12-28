## Bound diagnostics give a sampled subject the wrong host
- where: src/engine/mix/signals/bound-check.ts:37 (check)
- scenario: A mix uses `hostFor` to supply each subject's weight callback with its own host. A nearby subject omitted by a bound has host weight 1, while the subject last sampled by the voice has host weight 0. The checker reads the omitted subject with the other subject's host and misses the clipping. With the weights reversed it can warn about a correctly bounded signal. Normal general reads resolve the host for the subject they pass to the signal.
- evidence: read
- severity: low
- fix: src/engine/mix/signals/bound-check.ts
- size: line
- cause: diagnostic reuses the mutable voice setting's host
- confidence: sure

## Bound diagnostics omit the patch state available to a weight signal
- where: src/engine/mix/signals/bound-check.ts:37 (check)
- scenario: A patch initializes a subject record with state containing a weight, and the weight signal returns that field after narrowing `setting.state`. A subject just outside a too-small bound has positive weight according to its initialized state. The diagnostic leaves state undefined even if it already has that subject's record, so a signal that uses 0 when state is absent hides the clipping. Normal reads pass the record's state.
- evidence: read
- severity: low
- fix: src/engine/mix/signals/bound-check.ts
- size: function
- cause: diagnostic never populates setting.state
- confidence: sure

## An around selector clips the blend member that should play outside the ball
- where: src/engine/mix/signals/bound.ts:102 (confine)
- scenario: Plot a subject outside a ball and cue `mix.blend([first, second], mix.around(ball))`. The selector is 0 outside, so a two-member blend should give the first patch full weight there. Both voices keep the selector as their spec weight, so confine installs the ball on both and the fold skips both before the selector's zero can become the first member's full share. With only one blend member the same bound clips a patch that should have weight 1 everywhere it reaches.
- evidence: read
- severity: medium
- fix: src/engine/mix/signals/bound.ts
- size: line
- cause: infers a member's support from the unsplit selector
- confidence: sure

## A nested general probe can use a different selector reading from the lane fill
- where: src/engine/mix/signals/blend.ts:206 (blended)
- scenario: Use two laned blend patches and a selector that counts calls per subject. After lanes qualify, the first patch's read for subject A probes subject B, which has already been linked from an earlier frame. The nested probe uses the general fold while lanes are filling. If B has not been filled yet, the nested probe caches B's selector result in the subject store but the subsequent lane miss reads it again. A callback can observe different weights from the outer fill in the same frame with no input change. The two directions of fallback also use separate revision counters.
- evidence: read
- severity: medium
- fix: src/engine/mix/signals/blend.ts
- size: function
- cause: lane cache misses ignore the same-frame subject cache
- confidence: sure

## Shrinking an around ball to a point removes its center weight
- where: src/engine/mix/signals/around.ts:143 (around)
- scenario: Plot a subject at the center of a ball, then animate the radius down to exactly 0. The bound still includes the coincident subject because the squared distance and radius are both 0. The weight returns 0 before checking the center, although the documented center weight with default easing is 1 and a coincident subject is still at the center.
- evidence: read
- severity: low
- fix: src/engine/mix/signals/around.ts
- size: function
- cause: treats zero radius as an empty support before testing coincidence
- confidence: sure

## Files read

src/engine/mix/signals/around.ts
src/engine/mix/signals/blend.ts
src/engine/mix/signals/bound-check.ts
src/engine/mix/signals/bound.ts

<!-- done: 5 findings, files read: 4 -->
