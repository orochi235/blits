## Changing the large blend preview leaves every previous preview running
- where: site/src/live/examples/blend-modes.ts:330 (choose)
- scenario: Click different thumbnails repeatedly → each click adds another 16,128-cell mix with a looping sweep to the running transport. The previous display grid is destroyed, but its mix is still advanced and can still fold on the GPU. Only the current preview should keep running.
- evidence: read
- severity: high
- fix: site/src/live/examples/blend-modes.ts
- size: function
- cause: Mix.close only unregisters the debug entry and does not detach the transport member
- confidence: sure

## Subtract is presented as order-independent even where the two crossings differ
- where: site/src/live/examples/blend-modes.ts:86 (ORDERED)
- scenario: Select subtract and scrub the disc center to x≈0.617 → at thumbnail column 29 and symmetric rows y=0.35 and y=0.65, the orange bands have partial coverage and the disc has full coverage. The orange subtraction clips its red target to zero and the blue subtraction consumes the remainder if it comes last. Putting the orange band last leaves a nonzero red remainder. The preview omits the ordered label even though layer order changes the result.
- evidence: read
- severity: medium
- fix: site/src/live/examples/blend-modes.ts
- size: line
- cause: order classification ignores partial coverage combined with clipping
- confidence: sure

## The blend sweep slider jumps to the left when moved to its right endpoint
- where: site/src/live/examples/blend-modes.ts:352 (frame callback)
- scenario: Press End on the sweep slider or drag it to 5000 ms → the disc seeks there, but the next frame writes zero back to the slider because the displayed position is taken modulo 5000. The slider should retain its selected endpoint while paused.
- evidence: read
- severity: low
- fix: site/src/live/play.ts
- size: function
- cause: inclusive slider endpoint with a half-open phase calculation
- confidence: sure

## Changing the large number preview leaves every previous preview running
- where: site/src/live/examples/number-rules.ts:327 (choose)
- scenario: Click different rule thumbnails repeatedly → each selection adds another 16,128-cell mix with a looping sweep to the transport. The previous display grid is destroyed, but its mix is still advanced and can still fold on the GPU. Only the current preview should keep running.
- evidence: read
- severity: high
- fix: site/src/live/examples/number-rules.ts
- size: function
- cause: Mix.close only unregisters the debug entry and does not detach the transport member
- confidence: sure

## The number sweep slider jumps to the left when moved to its right endpoint
- where: site/src/live/examples/number-rules.ts:349 (frame callback)
- scenario: Press End on the sweep slider or drag it to 5000 ms → the disc seeks there, but the next frame writes zero back to the slider because the displayed position is taken modulo 5000. The slider should retain its selected endpoint while paused.
- evidence: read
- severity: low
- fix: site/src/live/play.ts
- size: function
- cause: inclusive slider endpoint with a half-open phase calculation
- confidence: sure

## Full white-balance correction introduces a tint when the cast is turned down
- where: site/src/live/examples/white-balance.ts:167 (weigh)
- scenario: Set Cast weight to 0 and Correction weight to 1 → the left gray card is already neutral, but the right card is divided by the full warm or cool light color and acquires a tint. Full correction should undo the cast actually applied, including leaving the original scene alone at zero cast.
- evidence: read
- severity: medium
- fix: site/src/live/examples/white-balance.ts
- size: design
- cause: the divisor uses the raw light color while multiply fades its factor toward one
- confidence: sure

## CPU white-balance correction divides a quantized image while WebGPU divides the linear result
- where: site/src/live/examples/white-balance.ts:229 (draw), site/src/live/examples/white-balance.ts:185 (readouts), site/src/live/examples/white-balance.ts:212 (GPU draw body)
- scenario: Pause at the warm end with both weights at 1 and look at the apple. Its source RGB is #c8302a. The CPU path rounds the green channel to byte 30 after multiply and then divides it back to byte 47 instead of 48. WebGPU divides before rounding and restores 48. The CPU rendering and the readouts should use the same compositing precision as the GPU rendering.
- evidence: read
- severity: low
- fix: site/src/live/examples/white-balance.ts
- size: design
- cause: intermediate conversion to 8-bit sRGB only in the CPU composition
- confidence: sure

## White-balance sliders keep future values after a panel seek
- where: site/src/live/examples/white-balance.ts:167 (weigh), site/src/live/examples/white-balance.ts:242 (frame callback)
- scenario: Change Cast weight from 1 to 0, then use the debug panel to rewind to before the change → the cast returns, but the slider still shows 0. Moving only Correction weight then also writes the stale zero into the cast and removes it again. The controls should reflect the restored weights, and editing one slider should leave the other weight alone.
- evidence: read
- severity: medium
- fix: site/src/live/examples/white-balance.ts
- size: function
- cause: input elements never read the restored handle weights and either input writes both weights
- confidence: sure

## Files read
site/src/live/examples/blend-modes.ts
site/src/live/examples/number-rules.ts
site/src/live/examples/white-balance.ts

<!-- done: 8 findings, files read: 3 -->
