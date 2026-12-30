## Long-delay tracks show the final value before the patch ends when the last key is interior
- where: apps/playground/src/blits/keys.ts:94 (tracksOf)
- scenario: In a 1000 ms scale patch, place keys at 0 and 750 ms with values 1 and 2 and set the scale delay to 1000 ms in Channel Timing. The timeline has no key after 750 ms and shows 2 at 900 ms. Blits holds phase 0 until 1000 ms, so the timeline should still show 1 at 900 ms.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: playback sampling uses authored key endpoints for a held lane
- confidence: sure

## The scale, opacity, and glow timelines interpolate through the Last rule's midpoint jump
- where: apps/playground/src/blits/keys.ts:12 (interpolateOf)
- scenario: Set the scale rule to Last in the fold rules panel and use linear keys of 1 and 2. At a quarter of the segment, the timeline's default numeric interpolation gives 1.25, while the mix's Last channel holds 1 until the eased midpoint. Opacity and glow have the same mismatch.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: numeric tracks other than turn skip the kit's interpolator
- confidence: sure

## A held segment between equal interior values cannot graph the value held by the engine
- where: apps/playground/src/blits/keys.ts:43 (holdAt)
- scenario: Place scale keys of 1, 2, 2, and 3 along a 1000 ms patch, then set the channel wait to 1000 ms. A graph using the two middle key values and the generated easing plots 2 throughout that segment, while the engine still holds 1. The equal endpoints make every easing output interpolate to 2.
- evidence: read
- severity: low
- fix:
- size: design
- cause: held values encoded as easing between authored endpoints
- confidence: sure

## The README's announced-mark example produces a score the loader rejects
- where: apps/playground/src/blits/load.ts:152 (voice)
- scenario: Save a score with an announced mark named beat and follow the README's example by writing `"start": {"with": "beat"}` on a voice. Open rejects the score because start must be numeric. The example needs to put the mark reference under `anchor.start` while retaining the voice's numeric start field.
- evidence: read
- severity: low
- fix: apps/playground/README.md
- size: line
- cause: example puts an anchor reference in the numeric start field
- confidence: sure

## The README says named bounce and elastic are refused, but the easing adapter saves them
- where: apps/playground/src/blits/easing.ts:75 (toBlits)
- scenario: Pick the named easeOutBounce curve on a key with an existing ease. The README says this choice leaves the old ease in place, but the adapter returns easeOutBounce as a serializable Penner name and the editor saves it. The picker documentation needs to distinguish named curves from unrecognized function values.
- evidence: read
- severity: low
- fix: apps/playground/README.md
- size: line
- cause: documentation predates support for named Penner curves
- confidence: sure

## Files read

apps/playground/src/blits/easing.ts
apps/playground/src/blits/file.ts
apps/playground/src/blits/keys.ts
apps/playground/src/blits/load.ts

<!-- done: 5 findings, files read: 4 -->
