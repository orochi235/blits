## Facing uses degrees when the playing mix supplies a radian angle
- where: src/values/motion/key-face.ts:143 (faceTrack)
- scenario: Cue a keys patch with facing enabled and no patch kit into a mix whose heading channel is angle({ turn: 2 * Math.PI }). A northbound span produces 90 in that channel, which should receive Math.PI / 2. builtFor resolves the mix's channels, but faceTrack receives only the patch kit and defaults to 360.
- evidence: read
- severity: medium
- fix: src/values/motion/patch.ts
- size: function
- cause: face resolves units from the patch options only
- confidence: sure

## Facing loses a custom lerp's last direction during a hold within a segment
- where: src/values/motion/key-face.ts:200 (directionAt)
- scenario: Use one segment from [0, 0] to [0, 10] with a lerp that reaches the target at u = .5 and holds it through u = 1. At .75 and at the final stop all local samples coincide, so facing falls back to 0 degrees. It should keep the last heading of 90 degrees.
- evidence: read
- severity: medium
- size: function
- cause: direction search skips the rest of the current segment
- confidence: sure

## A path-paced overshoot sticks when the endpoint has a duplicate stop
- where: src/values/motion/key-path.ts:401 (spotAt)
- scenario: Path-pace [0, 0], [10, 0], [10, 0] under an ease-out-back curve. At eased progress 1.1 the selected span is the trailing zero-length span and the subject stays at [10, 0], though the documented endpoint extension should take it to [11, 0]. The same search absorbs undershoot in a duplicate leading stop.
- evidence: read
- severity: medium
- size: function
- cause: extrapolation selects a zero-length edge span
- confidence: sure

## A continuous lerp that settles early can lose retarget velocity
- where: src/values/motion/key-bend.ts:69 (startDerivative)
- scenario: Retarget a moving scalar through a lerp that holds the base until u = .1, then blends continuously and reaches the target at .2. The first samples all equal the base and the three middle samples equal the target, so the continuous lerp is classified as an endpoint switch. The new voice leaves at rest although a finite derivative of zero could be bent to preserve the captured speed.
- evidence: read
- severity: medium
- size: function
- cause: fixed sample grid conflates holds with discrete interpolation
- confidence: sure

## A diving easing bends a clamped lerp using the wrong side of its starting derivative
- where: src/values/motion/key-bend.ts:44 (startDerivative)
- scenario: Use the diving key easing pattern from test/values/motion/keys.test.ts with a finite initial slope, for example ease(u) = 2*u*u - u. Retarget a moving scalar through a linear lerp that clamps its fraction to [0, 1]. The eased phase first goes negative, so the unbent position is stationary. The bend subtracts the derivative sampled at positive fractions multiplied by the negative ease slope, adding launch speed beyond the captured speed it was meant to preserve.
- evidence: read
- severity: medium
- fix: src/values/motion/patch.ts
- size: function
- cause: derivative samples always use positive fractions
- confidence: sure

## An unpaced cubic can face backward during an easing overshoot
- where: src/values/motion/key-path.ts:360 (tangentAt)
- scenario: Give a northbound cubic explicit zero handles at both endpoints and apply an ease-out-back easing with facing enabled. Its tangent at parameter 1 points north by the incoming limit, but evaluating the derivative at parameter 1.1 makes the north component negative and turns the subject south during the overshoot. The face rule says easing overshoot leaves the heading alone.
- evidence: read
- severity: medium
- fix: src/values/motion/key-face.ts
- size: line
- cause: heading samples the extrapolated Bézier parameter
- confidence: sure

## Retargeting a long sampled path can throw while copying its spans
- where: src/values/motion/key-path.ts:111 (pathFrom)
- scenario: Import a 45-minute motion capture as a vector path sampled at 60 Hz, then cue those keys from the current pose. Building the original path appends spans individually, but the retarget passes roughly 162,000 remaining spans as arguments to one push call. Engines with lower argument limits can throw a RangeError on the retarget read.
- evidence: read
- severity: low
- size: line
- cause: unbounded spread into a function call
- confidence: likely

## A path-paced face defaults east when its easing starts at the final stop
- where: src/values/motion/key-face.ts:213 (firstWay)
- scenario: Take a northbound path-paced segment with ease { linear: [1, 0.5, 1] }. When queried at phase 0 the eased starting fraction is 1, so firstWay advances beyond the last span and returns 0 degrees. Just after phase 0 the same path faces north. There is no outgoing span at the end, so facing should take the endpoint tangent, as it does at the held final phase.
- evidence: read
- severity: low
- size: line
- cause: endpoint join logic assumes a following span
- confidence: sure

## Files read

src/values/motion/key-bend.ts
src/values/motion/key-face.ts
src/values/motion/key-path.ts
src/values/motion/key-sample.ts
<!-- done: 8 findings, files read: 4 -->
