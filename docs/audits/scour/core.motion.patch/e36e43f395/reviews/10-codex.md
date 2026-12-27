## A straight track's facing can disagree with its custom interpolator
- where: src/values/motion/key-face.ts:73 (faceTrack)
- scenario: Key pos from [0, 0] to [10, 0] with a lerpBy that takes an arc through [5, 5], and set face to follow pos. On the rising side of the arc the subject travels diagonally, but face points horizontally throughout because it uses a straight path between the keyed values. Facing should follow the actual interpolator or the unsupported combination should be refused.
- evidence: read
- severity: medium
- fix: src/values/motion/patch.ts
- size: design
- cause: facing builds separate geometry from stops without the interpolator
- confidence: sure

## Starting from current disables whole-path pacing after the initial segment
- where: src/values/motion/patch.ts:328 (read)
- scenario: On a 1000 ms path-paced track with equally spaced positions [0, 0], [10, 0], and [20, 0] keyed at phases 0, 0.2, and 1, cue from current when the subject is already at [0, 0]. The position reaches [10, 0] at 200 ms and moves four times slower thereafter. The same path without that cue option reaches [10, 0] at 500 ms. A current value equal to the authored start should preserve the requested whole-path pacing.
- evidence: read
- severity: medium
- fix: src/values/motion/key-segment.ts, src/values/motion/key-path.ts
- size: design
- cause: the presence of a base bypasses the whole-path sampler for every segment
- confidence: sure

## A paced path can finish short of its last authored key
- where: src/values/motion/patch.ts:328 (read)
- scenario: Key pos from [0, 0] at phase 0 to [10, 0] at phase 1 with ease { linear: [0, 0.5] }. The ordinary keyframe read gives [10, 0] at phase 1, whereas adding pace: 'path' gives [5, 0] at phase 1 and keeps that value afterward. Whole-path easing should shape travel between the outer keys while honoring their authored values when reached.
- evidence: read
- severity: medium
- fix: src/values/motion/key-path.ts, src/values/motion/key-face.ts
- size: function
- cause: whole-path sampling applies easing after clamping time to the endpoints
- confidence: sure

## A copied face option can leave a missing track that throws on sampling
- where: src/values/motion/patch.ts:272 (build)
- scenario: For a pose with pos and aim vector channels and a heading number, make keys that key only pos and face heading along pos. Copy the patch with face: { channel: 'heading', along: 'aim' }, as the Patch metadata API permits. Sampling the copy throws while accessing track.channel because the heading slot is undefined. Calling keys directly with those same stops and face options instead rejects the missing aim track with a useful error when the patch is built.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: face validation runs only in the constructor and the builder leaves an unresolved placeholder
- confidence: sure

## A stationary vector axis acquires speed immediately on retarget
- where: src/values/motion/key-bend.ts:81 (bendKey)
- scenario: Probe a subject moving at 10 units per second in x and holding y at 0, then cue a linear keys voice from current to a point 100 units higher in y over one second. The recorded vector slope carries the x speed and leaves the known stationary y entry undefined. The bend matches x but starts y at 100 units per second instead of preserving its zero incoming speed.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts
- size: line
- cause: known zero axis speed is encoded as an absent slope
- confidence: sure

## Editing a standalone object-valued sample changes subsequent playback
- where: src/values/motion/patch.ts:482 (keyCopy)
- scenario: Key a discrete channel holding a plain object such as { visible: true }. Read the first stop with patch.at, then change the returned object's visible field. The original stop and later samples now report the edited value, although built keyframes are meant to play the authored stop and standalone outputs are isolated. Changing the original object after construction has the same effect.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: the stop copy and standalone result copy both pass plain objects through by reference
- confidence: sure

## A retarget drops the destination's incoming path handle on its first segment
- where: src/values/motion/patch.ts:351 (read)
- scenario: Key a position at [0, 0] and then at [10, 0] with the destination's incoming handle [0, 10]. Cue from current while the subject is at [0, 0]. The midpoint is [5, 0] because the first segment goes through the ordinary vector lerp. Without from current the midpoint is [5, 3.75]. Replacing the start with the same position should still honor the destination's incoming handle.
- evidence: read
- severity: medium
- fix: src/values/motion/key-path.ts
- size: function
- cause: base interpolation bypasses the cubic altogether
- confidence: sure

## Files read

src/values/motion/key-bend.ts
src/values/motion/key-face.ts
src/values/motion/key-segment.ts
src/values/motion/patch.ts

<!-- done: 7 findings, files read: 4 -->
