## Symbol-keyed channels are silently discarded from keyframes
- where: src/values/motion/patch.ts:537 (keys)
- scenario: Declare a pose with a unique-symbol numeric key and use that key in a typed stop delta. Building the patch drops the key from its snapshot and writes, so calling its standalone at returns an empty delta. Since Kit already excludes symbol channels, keys should also exclude them at its input boundary.
- evidence: read
- severity: low
- fix:
- size: design
- cause: string-only enumeration of a typed property-key domain
- confidence: sure

## A finite channel delay makes an infinite keyframe patch sample NaN
- where: src/values/motion/patch.ts:223 (shift)
- scenario: Cue keys with duration Infinity, linear x stops 0 and 10, and delayBy returning 100. The voice supplies phase 0, so shift computes 0 times Infinity and sends NaN into interpolation. The same infinite-duration patch without the delay holds x at 0. A finite wait on a pass whose phase stays at 0 should also hold x at 0.
- evidence: read
- severity: low
- fix:
- size: line
- cause: converting phase to elapsed time via an infinite duration
- confidence: sure

## A keyframe patch exposes mutable easing data that can disagree with its playback
- where: src/values/motion/patch.ts:565 (given)
- scenario: Build a keys patch with x stops 0 and 100 and a caller-owned default ease object containing linear points [0, 1]. Then edit the same array to [0, 0.5] while preparing another animation. The first patch still reads x = 50 at phase 0.5 from its compiled curve, but its public ease now describes x = 25. A consumer reconstructing a patch from independently copied metadata sees the edited curve, although the source patch never changed. The exposed data and compiled curve should use the same snapshot.
- evidence: read
- severity: low
- fix:
- size: function
- cause: default easing metadata aliases the author’s object
- confidence: sure

## A standalone keyframe sample can change a plain-object stop
- where: src/values/motion/patch.ts:505 (keyCopy)
- scenario: Use keys to switch a discrete plain-object channel, for example a style value { visible: true }. Take a standalone sample at the stop and assign sample.style.visible = false. The next sample at the same stop returns false because both the build and the returned delta copy arrays and views but share this object. The standalone sample should leave the built stop intact, as it does for an array-valued stop.
- evidence: read
- severity: low
- fix:
- size: function
- cause: stop copying leaves plain-object values aliased
- confidence: sure

<!-- Review note: A broad contract search incidentally surfaced prior audit excerpts. No audit files were opened, and the reported behavior was traced in the frozen source. -->

## Files read

src/values/motion/motion.ts
src/values/motion/patch.ts

<!-- done: 4 findings, files read: 2 -->
