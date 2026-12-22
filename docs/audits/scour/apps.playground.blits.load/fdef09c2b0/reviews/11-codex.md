## An unrelated key edit removes the offset path's Bézier handles
- where: apps/playground/src/blits/keys.ts:120 (stopsOf)
- scenario: Import a keys voice with two offset stops carrying the documented Keyframe offset handles and a scale lane. Edit a scale key in the timeline. The timeline rebuilds every stop and drops the offset handles, so the unchanged offset lane plays a straight line where it previously played a cubic.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: reconstructed stops preserve ease but omit per-channel handles
- confidence: sure

## The loader accepts a linear ease with three inputs on one point
- where: apps/playground/src/blits/easing.ts:24 (inputsOf)
- scenario: Import a JSON composition with a keys patch eased by {"linear":[0,[0.5,0.2,0.5,0.8],1]}. The playground opens it successfully, then blits refuses the curve when compiling the voice because a single point can have at most two input positions. The loader should reject the unsupported easing.
- evidence: read
- severity: low
- fix: 
- size: line
- cause: missing upper bound on point tuple length
- confidence: sure

## A channel delay as long as the patch makes the timeline show a ramp during a hold
- where: apps/playground/src/blits/keys.ts:26 (timeOf)
- scenario: Give a 1000 ms keys patch scale stops of 1 at phase 0 and 2 at phase 1, and set the scale wait to 1000 ms in Channel Timing. The sampled timeline places keys at 0 and 1000 ms with regular linear interpolation, so it shows 1.5 at 500 ms. The engine's shift holds phase 0 until the end and shows 1 at 500 ms.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: collapsed delayed phase represented as an interpolated segment
- confidence: sure

## Files read

apps/playground/src/blits/color.ts
apps/playground/src/blits/course.ts
apps/playground/src/blits/easing.ts
apps/playground/src/blits/file.ts
apps/playground/src/blits/keys.ts
apps/playground/src/blits/load.ts
apps/playground/src/blits/weight.ts

<!-- done: 3 findings, files read: 7 -->
