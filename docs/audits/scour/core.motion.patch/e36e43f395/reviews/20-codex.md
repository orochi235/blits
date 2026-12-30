## A stationary end segment absorbs the overshoot of a whole-path easing
- where: src/values/motion/key-segment.ts:168 (place)
- scenario: Give a path-paced position track stops [0,0], [100,0], and [100,0] (a final hold), with an ease-out-back curve. At an interior phase where the ease gives 1.05, the target distance is 105. The distance lookup selects the final zero-length span, gives it a fraction of 0, and renders x=100. The path should extend five units along its outgoing tangent to x=105. A repeated first stop similarly swallows an undershoot.
- evidence: read
- severity: medium
- fix: src/values/motion/key-path.ts
- size: function
- cause: extrapolation selects a zero-length edge span
- confidence: sure

## Path pacing silently replaces a custom lerp that agrees at quarter points
- where: src/values/motion/patch.ts:381 (plainPath)
- scenario: Use a vector channel whose lerp eases each of the four quarters independently, preserving the quarter boundaries. For example, on each coordinate interpolate using the progress (i + t*t*(3-2*t))/4, where i is the quarter index and t the local progress. With stops [0,0] and [100,0], the lerp gives x=3.90625 at phase 0.0625. Setting pace to 'path' passes every probe and substitutes straight interpolation, yielding x=6.25, even though pace is documented to skip channels whose lerps do not interpolate along plain axes.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: five samples treated as proof of a straight lerp
- confidence: sure

## Mutating a Date inside a stop changes a built keys patch
- where: src/values/motion/patch.ts:682 (deepCopy)
- scenario: Author a stop value { expires: new Date(0) } for a replacement channel. Change the authored Date with setTime(1000) after calling keys, or change the Date returned by a standalone sample. Later reads of the original patch and a spread copy now return the edited date. Keyframe promises to play values captured at construction, and the copy guide explicitly includes Date inside plain objects.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: mutable built-ins returned by reference inside copied records
- confidence: sure

## A partial kit supplies a phantom channel for a path named __proto__
- where: src/values/motion/patch.ts:305 (build)
- scenario: Author two 2D stops with own computed ['__proto__'] properties, pace: 'path', and a partial patch kit supplying only opacity. The partial kit should leave that track's channel unspecified. The kept kit inherits Object.prototype, so the lookup yields Object.prototype itself and plainPath calls its missing lerp, throwing during keys construction.
- evidence: read
- severity: low
- fix:
- size: line
- cause: channel lookup includes inherited properties
- confidence: sure

## Files read

src/values/motion/key-segment.ts
src/values/motion/patch.ts
<!-- done: 4 findings, files read: 2 -->
