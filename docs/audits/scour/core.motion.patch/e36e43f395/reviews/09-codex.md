## Facing silently follows a different curve when the position track has a custom lerp
- where: src/values/motion/key-face.ts:73 (faceTrack)
- scenario: Key p from [0, 0] to [10, 0] and give p a lerpBy callback returning [10*u, 20*u*(1-u)]. At phase 0.25 the position moves diagonally up while face reports 0 degrees from the straight stop-to-stop segment. The combination needs to follow the actual curve or be rejected.
- evidence: read
- severity: medium
- fix: src/values/motion/patch.ts
- size: design
- cause: face builds a geometric path independently of the followed track's interpolator
- confidence: sure

## A facing track silently ignores its own delayBy entry
- where: src/values/motion/key-face.ts:86 (faceTrack)
- scenario: On the standard east-then-north corner, give delayBy a 200 ms delay for r and no delay for p in a 1000 ms patch. At 550 ms r has already turned north, although its delayed phase would be 0.4375. The options accept r as a channel and promise a per-channel delay. If facing must always share p's delay, that combination needs to be rejected or excluded.
- evidence: read
- severity: low
- fix: src/values/motion/patch.ts
- size: design
- cause: the built face track always inherits the position delay
- confidence: sure

## A retarget can depart along an axis that was stationary
- where: src/values/motion/key-bend.ts:80 (bendKey)
- scenario: Probe a 2D subject at [0, 0] and then [10, 0], and retarget from current to [20, 20] through a linear vector channel. The velocity record has an undefined y entry, so y keeps its ordinary nonzero starting derivative while x is corrected. The subject should leave horizontally at the previous velocity. The corresponding whole-channel case also skips the correction when the sampled scalar pose was stationary.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts, src/values/motion/patch.ts
- size: function
- cause: measured zero velocity is represented as missing velocity
- confidence: sure

## A retarget drops the incoming handle on its first positive stop
- where: src/values/motion/patch.ts:351 (read)
- scenario: Key p from [0, 0] to [10, 0] with an incoming handle [0, 10] at the second stop and cue from current with a stationary base at [0, 0]. The first segment stays on y=0 because it always uses the channel lerp. The incoming handle should still shape arrival at its own stop, even when the departure point is replaced.
- evidence: read
- severity: medium
- fix: src/values/motion/key-path.ts
- size: design
- cause: the synthetic first segment bypasses path interpolation
- confidence: sure

## A current-value start disables whole-path pacing even on untouched later segments
- where: src/values/motion/patch.ts:328 (read)
- scenario: Use pace 'path' with p stops [0,0], [10,0], [10,10] at phases 0, 0.9, 1. Cue from current with the same [0,0] base and no prior velocity sample. At phase 0.75 the position is still on the first leg, while the identically shaped paced path is halfway up the second leg and its face track already points north.
- evidence: read
- severity: medium
- fix: src/values/motion/key-path.ts, src/values/motion/key-face.ts
- size: design
- cause: any base switches the entire track back to authored segment times
- confidence: sure

## Whole-path easing can keep a finished keyframe patch from reaching its final stop
- where: src/values/motion/patch.ts:332 (read)
- scenario: Key [0, 0] to [10, 0] with pace 'path' and the valid easing { linear: [0, 0.5] }. The patch samples [5, 0] at phase 1 and holds it thereafter. Ordinary track reads at and beyond the final stop return its authored [10, 0]. A whole-path read should also land on its final stop.
- evidence: read
- severity: medium
- fix: src/values/motion/key-path.ts, src/values/motion/key-face.ts
- size: function
- cause: the whole-path fast path applies easing after clamping to an endpoint
- confidence: sure

## Changing a copied patch's face to an unkeyed channel leaves a hole in its tracks
- where: src/values/motion/patch.ts:210 (build)
- scenario: Copy a patch that faces r along p, changing face.along to q, another vector in the pose type that the stops do not key. Calling the copied patch's at method throws when readKeys dereferences the undefined track. The same face given to keys is rejected with a specific error before building. A copy should get the same validation before it is read or installed.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: only the factory validates the followed track
- confidence: sure

## A copied patch silently drops a face option added to it
- where: src/values/motion/patch.ts:205 (build)
- scenario: Make a patch whose only keyed channel is p, then use the documented spread-copy pattern to add face: { channel: 'r', along: 'p' } for another channel of the pose. The copied patch keeps writes: ['p'], so build never reaches the face channel and the copy produces no r. Copied keys options are documented to take effect. The copy contract needs to account for face changing writes.
- evidence: read
- severity: medium
- fix: src/types/patch.ts, src/engine/voice/voice.ts
- size: design
- cause: face options can change independently of the cached list of writable names
- confidence: sure

## Standalone samples expose and can mutate plain-object stop values
- where: src/values/motion/patch.ts:482 (keyCopy)
- scenario: Key a plain object such as { fill: 'red' } on a replacement channel and take a standalone sample at the stop. Change the returned object's fill to 'blue', then sample the same stop again. It returns blue because the stop and both samples share the same object. The same leak lets edits to the original authored object change an already built patch.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the stop snapshot and sample copy only copy arrays and views
- confidence: sure

## A remapped retarget can jump away from the current value on its first frame
- where: src/values/motion/key-segment.ts:101 (segment)
- scenario: Retarget a subject at x=0 to a stop x=100 at phase 1 under a linear remap window from halfway through the patch to the end. The first frame reads source phase 0.5 and interpolates to x=50. It should still show x=0 at the start of playback, as specified in docs/decisions.md.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts, src/values/motion/patch.ts
- size: design
- cause: the synthetic base is anchored to source phase zero regardless of the remap
- confidence: sure

## Prototype-defined channel option methods disappear from the original keys patch
- where: src/values/motion/patch.ts:532 (keys)
- scenario: Pass a KeysOptions implementation with a class method delayBy that returns 200 for x. The original patch starts x immediately because spreading opts leaves the method behind. A spread copy of the patch applies the delay because given stored the method as an own field. Both should honor the same supplied option.
- evidence: read
- severity: low
- fix:
- size: function
- cause: building from an option spread drops prototype methods
- confidence: sure

## A facing option can write a number into a declared vector channel
- where: src/values/motion/key-face.ts:29 (KeyFace)
- scenario: In a pose with two number[] channels p and scale, set face to { along: 'p', channel: 'scale' } while keying only p. The option typechecks and passes checkFace. A standalone sample returns a scalar angle in scale even though its declared result allows only a vector there. The type should reject the mismatched output channel.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: the output name is drawn from all pose keys without checking their value type
- confidence: sure

## Files read
src/values/motion/key-bend.ts
src/values/motion/key-face.ts
src/values/motion/key-segment.ts
src/values/motion/patch.ts

<!-- done: 12 findings, files read: 4 -->
