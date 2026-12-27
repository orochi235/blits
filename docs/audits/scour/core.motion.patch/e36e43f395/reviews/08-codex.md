## A face track gives the wrong heading through a custom path interpolator
- where: src/values/motion/key-face.ts:73 (faceTrack)
- scenario: Key position from [0, 0] to [10, 0] with a lerpBy that adds a vertical arc, such as y = 40*u*(1-u), and set face.along to that channel. Near the start the subject moves diagonally upward while face points due east. The tangent is taken from a synthetic straight path. The combination should follow the interpolated path or be refused explicitly.
- evidence: read
- severity: medium
- fix: src/values/motion/patch.ts
- size: function
- cause: face constructs geometry independently of the followed track's lerp
- confidence: sure

## An interior stop can select an incoming heading the subject never traveled
- where: src/values/motion/key-face.ts:133 (directionAt)
- scenario: Follow a quarter-circle cubic into a stop at phase 0.5, with a stop easing of { linear: [0, 0.5] } as in the interior-key test in test/values/motion/keys.test.ts. Just before the stop the incoming tangent is about 135 degrees. At the stop the angle is 180 degrees because the heading samples parameter 1, even though the incoming samples only reached parameter 0.5. The documented incoming heading should be preserved at the stop.
- evidence: read
- severity: low
- fix:
- size: function
- cause: the exact-stop heading ignores the arriving segment's easing
- confidence: sure

## Prototype methods are mistaken for handles on otherwise straight tracks
- where: src/values/motion/patch.ts:227 (build)
- scenario: Extend the toString channel case in test/values/motion/keys.test.ts to a vector and give the same stops a handles map for a separate vector channel. Supply lerpBy for toString. The builder finds Object.prototype.toString in the other channel's handles map and throws that toString has handles, although none were authored for it.
- evidence: read
- severity: low
- fix:
- size: line
- cause: reading a sparse handles map without checking ownership
- confidence: sure

## A retarget turns off whole-path pacing for the entire position track
- where: src/values/motion/patch.ts:329 (read)
- scenario: Cue a pace: 'path' track from the current position [0, 0] with stops [0, 0], [10, 0], [10, 10] at phases 0, 0.9, 1, as in the late-corner face test. At phase 0.6 it is still on the horizontal segment, while face has already turned 90 degrees for the vertical segment. Even with a base equal to the first stop, the base disables distance-based pacing and the position and heading disagree.
- evidence: read
- severity: medium
- fix: src/values/motion/key-face.ts
- size: design
- cause: the presence of a base bypasses the whole-path placement used by face
- confidence: sure

## Copying a faced patch to follow a different channel can crash at sample time
- where: src/values/motion/patch.ts:456 (builtOf)
- scenario: Spread a keys patch and change face.along to another validly named vector channel that has no stops, as the Patch metadata docs allow changing options through a copy. The factory would reject the missing track, but the copy leaves an undefined entry in built.tracks, and at() throws a TypeError in shifted instead of identifying the bad face.
- evidence: read
- severity: low
- fix:
- size: function
- cause: rebuilding a copy skips the factory's face validation
- confidence: sure

## A face can use a heading from an instantaneous keyframe jump
- where: src/values/motion/key-face.ts:159 (around)
- scenario: Key positions [0, 0], [10, 0], [10, 10], [10, 10] at phases 0, 0.5, 0.5, 1. The equal-time keys represent a jump, following the duplicate-phase behavior tested in test/values/motion/keys.test.ts. After 0.5 the subject is stationary, so it should keep its last traveled heading, east. The backward scan instead uses the vertical segment between the two equal-time keys and returns north.
- evidence: read
- severity: low
- fix:
- size: function
- cause: the heading scan treats zero-duration jumps as traveled segments
- confidence: sure

## Whole-path pacing can skip both endpoint key values
- where: src/values/motion/patch.ts:329 (read)
- scenario: Give a vector track first and last stops [0, 0] and [100, 0] at phases 0.2 and 0.8, with pace: 'path' and ease: { linear: [0.2, 0.8] }. At and before the first stop the value is [20, 0], and at and after the last it is [80, 0]. The ordinary segment path holds the authored endpoints at those phases. Ignoring intermediate stop phases for whole-path pacing should still preserve the endpoint keys.
- evidence: read
- severity: medium
- fix: src/values/motion/key-face.ts
- size: function
- cause: the whole-path branch eases clamped phase before honoring the endpoint holds
- confidence: sure

## A face can write a number into a nonnumeric pose field
- where: src/values/motion/key-face.ts:27 (KeyFace)
- scenario: In a pose with position: number[] and label: string, set face to { along: 'position', channel: 'label' } and key only position. This typechecks and keys().at() returns a number as label. A consumer calling the declared label's toUpperCase() throws. The face target type should require a channel that accepts arbitrary numbers.
- evidence: read
- severity: low
- fix:
- size: design
- cause: the face target accepts any pose key
- confidence: sure

## A typed edit to a published keyframe matrix makes patch copies play differently
- where: src/values/motion/patch.ts:526 (keys)
- scenario: Use the number[][] stop from the nested-array snapshot test. After construction call p.keys?.[0]?.delta.a?.[0]?.push(9). The row is mutable through the declared type. The original patch still reads the original row from its separate build, but a freshly spread copy builds from the edited row. The published stop and both patch samples should agree.
- evidence: read
- severity: medium
- fix: src/types/patch.ts
- size: design
- cause: the exposed keyframe delta leaves nested rows writable
- confidence: sure

## Keyframe deltas drop non-enumerable own channels before building tracks
- where: src/values/motion/patch.ts:519 (keys)
- scenario: Use the non-enumerable opacity pattern from test/engine/fold/channels.test.ts on an ordinary stop delta. The mix accepts the opacity channel and patch() can write it, but keys() drops its stop from the snapshot and omits opacity from writes. build() already recognizes authored stops by ownership when it receives the delta directly.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the snapshot enumerates only enumerable entries
- confidence: sure

## An explicit delay for a face channel is silently discarded
- where: src/values/motion/key-face.ts:86 (faceTrack)
- scenario: Add delayBy: c => c === 'r' ? 800 : 0 to the position-and-heading corner example. The callback supports 'r' and the generated track joins writes, but the angle turns after phase 0.5 using the position's zero delay. Since facing is synchronized to the followed track, an independent face delay should be rejected or explicitly excluded from the option contract.
- evidence: read
- severity: low
- fix: src/values/motion/patch.ts
- size: design
- cause: channel delay options include a derived channel whose delay is inherited
- confidence: sure

## Files read
src/values/motion/key-bend.ts
src/values/motion/key-face.ts
src/values/motion/key-segment.ts
src/values/motion/patch.ts
<!-- done: 11 findings, files read: 4 -->
