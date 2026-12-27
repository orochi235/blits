## Path pacing disappears when a keys voice starts from current
- where: src/values/motion/patch.ts:328 (read)
- scenario: Cue a path-paced track with stops at 0, 0.9 and 1 and positions [0, 0], [10, 0] and [10, 10], using `from: 'current'` with the subject already at [0, 0]. At phase 0.6 the positional read is still on the first leg because the presence of the captured base switches the entire track to stop timing. The authored path pace puts it two units up the second leg, and a face track already points along that second leg.
- evidence: read
- severity: medium
- fix: src/values/motion/key-face.ts
- size: design
- cause: base disables whole-path traversal
- confidence: sure

## Face follows the authored chord when a custom lerp moves the subject another way
- where: src/values/motion/key-face.ts:74 (faceTrack)
- scenario: Use a 2D position track from [0, 0] to [10, 10] with a `lerpBy` that goes horizontally for the first half and vertically for the second. At phase 0.25 the position is moving right but face outputs 45 degrees throughout, since it builds a chord independently of the interpolator. The options type accepts the combination even though a custom-lerped channel is documented as traveling no path.
- evidence: read
- severity: medium
- fix: src/values/motion/patch.ts
- size: design
- cause: independently synthesized path ignores custom interpolation
- confidence: sure

## Face accepts an output channel that cannot hold an angle
- where: src/values/motion/key-face.ts:29 (KeyFace)
- scenario: With pose type `{ p: number[]; label: string }`, typechecked keys can set `face: { along: 'p', channel: 'label' }` with an ordinary two-point position track. The returned patch advertises a string for `at(...).label` but supplies a number, so a caller that uses `at(...).label?.toUpperCase()` throws.
- evidence: read
- severity: medium
- size: design
- cause: unrestricted angle output channel name
- confidence: sure

## Retarget bending can return a non-unit quaternion
- where: src/values/motion/key-bend.ts:75 (bendKey)
- scenario: On a `quat()` channel, retarget a subject moving about the X axis to a rotation about the Y axis, using a keys patch cued `from: 'current'` at full weight. The first segment starts with unit slerp samples, but the bend adds the incoming X correction and subtracts the outgoing Y correction as component offsets. Intermediate values generally have length other than one. The stock quaternion fold at full weight uses that sample as supplied, violating the unit rotation contract.
- evidence: read
- severity: medium
- fix: src/values/motion/patch.ts, src/values/geometry/rotation.ts
- size: design
- cause: componentwise Hermite correction applied to spherical interpolation
- confidence: sure

## Editing an exposed matrix stop changes a copied patch's playback only
- where: src/values/motion/patch.ts:515 (keys)
- scenario: Build the two-row matrix track from the nested keyframe test, then assign to an element of a row obtained through `p.keys[0].delta.a` after narrowing the optional accesses. The declared `number[][]` lets that assignment typecheck. Sampling the original uses the separate built copy, while sampling `{ ...p }` rebuilds from the changed matrix. The exposed stops are documented as read-only specifically to prevent this split.
- evidence: read
- severity: medium
- fix: src/types/patch.ts
- size: design
- cause: readonly mapping leaves nested stop data writable
- confidence: sure

## Path pacing applies easing during the hold before the first key
- where: src/values/motion/patch.ts:328 (read)
- scenario: Make a path-paced position track from [0, 0] at phase 0.25 to [100, 0] at phase 0.75 with `ease: { steps: 4, jump: 'start' }`. Sampling phase 0.1 yields [25, 0], because the reader passes the pre-roll phase to whole-path easing, which sees clamped progress zero and jumps. The track should hold its first value until the first stop; ordinary stop-paced keys do.
- evidence: read
- severity: medium
- fix: src/values/motion/key-path.ts, src/values/motion/key-face.ts
- size: function
- cause: clamped pre-roll progress still goes through easing
- confidence: sure

## Incompatible vector stops silently discard authored handles
- where: src/values/motion/patch.ts:251 (build)
- scenario: On a `number[]` track, supply [0, 0] with an outgoing handle and [10, 10] as its next stop, followed by a three-component stop. The two-point segment with the handle plays straight because `pathOf` returns null for the whole track when it sees the third stop. The keyed handle promises a cubic segment, so incompatible geometry should be refused or the valid handled segment preserved.
- evidence: read
- severity: low
- fix: src/values/motion/key-path.ts
- size: function
- cause: track-wide path rejection silently falls back to ordinary interpolation
- confidence: sure

## Files read
src/values/motion/key-bend.ts
src/values/motion/key-face.ts
src/values/motion/key-segment.ts
src/values/motion/patch.ts
<!-- done: 7 findings, files read: 4 -->
