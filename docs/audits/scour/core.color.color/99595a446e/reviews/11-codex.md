## Packed ink motion loses the chroma of a folded color for the duration of travel
- where: src/values/color/lch.ts:70 (lchPair)
- scenario: Fold equal weights of red and blue through ink(), then use that packed color as the starting member of a linear tween on vec([sum(), ink()]). The stored chroma is the average of the two chromas and is greater than the magnitude of the averaged hue vector. The tween shows the smaller magnitude as soon as it samples the start, then interpolates from that smaller value. The member's own lerp starts from the stored chroma and interpolates it. A folded target likewise approaches the wrong chroma before snapping to the stored target.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: hue and motion decoding discard the stored chroma axis
- confidence: sure

## An easing undershoot gives averaging and replacing ink opposite hues
- where: src/values/color/color.ts:151 (lerpInk)
- scenario: Use opaque gray as the first key and red as the next, with a back easing that takes progress below zero. The interpolated chroma goes negative. ink().lerp writes the negative chroma into its stored magnitude and also uses it to reverse the hue vector. toHex reverses the vector a second time when it restores the stored chroma, showing the red-side hue. With ink(last()) the same interpolation reverses the vector only once, showing the opposite-side hue. The choice of fold rule should not change which color a single interpolated contribution shows.
- evidence: read
- severity: medium
- fix: src/values/color/lch.ts, src/gpu/wgsl/lch.ts
- size: function
- cause: polar extrapolation stores signed chroma in a magnitude field
- confidence: sure

## Files read

src/values/color/color.ts
src/values/color/lch.ts

<!-- done: 2 findings, files read: 2 -->
