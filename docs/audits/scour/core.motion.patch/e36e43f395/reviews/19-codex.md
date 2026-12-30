## Two keyed channels can end up with the same interpolated vector
- where: src/values/motion/patch.ts:577 (readKeys)
- scenario: Give two vector channels the same lerp via lerpBy, as the option documents for channels of one type. Use a lerp that fills and returns a single reusable array, the pattern covered by the existing retarget and face tests. At phase 0.5, key the channels to interpolate to [5, 0] and [0, 10]. The first delta entry still points to the array when the second lerp overwrites it, so both channels read [0, 10]. Standalone sampling copies the values only after both reads.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: shared lerp result retained across track reads
- confidence: sure

## A partial patch kit treats an inherited property as a vector channel
- where: src/values/motion/patch.ts:305 (build)
- scenario: Key a vector channel named '__proto__' using computed properties on the stops, give keys a partial kit declaring only another channel, and use pace: 'path'. The patch kit has no own '__proto__' channel, but the lookup returns Object.prototype and plainPath throws when it calls its missing lerp. The omitted channel should be sampled as an untyped vector until a mix supplies its channel. The standalone '__proto__' keyframe test covers this supported channel name without a partial kit.
- evidence: read
- severity: low
- fix:
- size: line
- cause: inherited lookup into a partial channel map
- confidence: sure

## A repeated endpoint cancels easing overshoot on only one side of a paced path
- where: src/values/motion/key-segment.ts:168 (place)
- scenario: Use pace: 'path' and easeOutBack on a straight vector track from [0, 0] to [10, 0]. Appending another [10, 0] stop gives the same path and, with both versions ending at phase 1, the same outer timing. The original overshoots 10. In the repeated version spotAt selects the final zero-length span for distances past the end and returns fraction 0, pinning the track at 10. The same zero-length-span selection at the start clips undershoot if the first point is repeated.
- evidence: read
- severity: medium
- fix: src/values/motion/key-path.ts
- size: function
- cause: extrapolation selects a zero-length span
- confidence: sure

## Pacing bypasses a vector lerp that limits overshoot
- where: src/values/motion/patch.ts:381 (plainPath)
- scenario: Give a vector channel a custom lerp that clamps progress to [0, 1] so a bounded position stays between its stops, and key it from [0, 0] to [10, 0] with easeOutBack. With or without pace: 'stop', the channel should retain its clamp. Every plainPath probe is in [0, 1], so the clamp passes as an unrestricted straight lerp. With pacing, the path extrapolates past 10 instead of honoring the channel lerp.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: path eligibility inferred from finitely many lerp samples
- confidence: sure

## Whole-path retargeting can keep correcting position after the corner while face reports the uncorrected heading
- where: src/values/motion/patch.ts:578 (readKeys)
- scenario: Retarget a subject at [0, 0] moving east at 10 units per second onto a 1000 ms linear, path-paced track with [10, 0] at phase 0.5 and [10, 10] at phase 1, with face following the position. The path's starting speed is 20 units per second, so the retarget adds an x correction of -10*u*(1-u)^2 across the entire path. At phase 0.75, the point has passed the corner in path distance and is moving east as well as up because the correction is shrinking. Face reads the unbent path and reports 90 degrees. The documented exception before the first stop no longer applies.
- evidence: read
- severity: medium
- fix: src/values/motion/key-face.ts
- size: design
- cause: face receives placement but no velocity correction
- confidence: sure

## Reusing an options array changes which host fields an existing patch records
- where: src/values/motion/patch.ts:90 (patch)
- scenario: Construct a patch whose callback returns setting.host.gain with reads: ['gain'] supplied as a mutable string array. Reuse that array to declare reads: ['pan'] on a second patch, as the writes-array regression test does for writes. The original callback still reads gain, but a later cue rejects a host that supplies gain alone. If the original patch was already cued on a mix with history.inputs, subsequent frames record pan in place of gain.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: patch keeps the caller's read declaration by reference
- confidence: sure

## Files read
src/values/motion/key-segment.ts
src/values/motion/patch.ts

<!-- done: 6 findings, files read: 2 -->
