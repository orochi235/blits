## Hard Mix drops saturated green and blue over black
- where: src/values/color/stack-blends.ts:139 (STACKED.hardMix)
- scenario: Cue oklab(0x00ff00) at full opacity on color(hardMix()) and render over 0x000000. The OKLab round trip gives linear green about 0.999999971, which misses the binary threshold. The output is black where full green should pass. The same happens with 0x0000ff.
- evidence: read
- severity: medium
- fix: src/values/color/oklab.ts, src/gpu/wgsl/over.ts
- size: function
- cause: exact threshold on approximate linear RGB
- confidence: sure

## Screen can darken a scene when it reuses additive poses
- where: src/values/color/blend-modes.ts:149 (foldInto)
- scenario: Merge two opaque oklab(0xffffff) values with color(add()) to obtain a pose with linear axes of 2. Use that pose as a held value on color(screen()) at full weight over 0x808080. The same-encoding branch passes 2 through, so screen gives 2 minus the backdrop and renders white. Add a second identical held voice and the screen fold becomes screen(2, 2) = 0, restoring 0x808080. Both one and two full white layers should render white.
- evidence: read
- severity: medium
- fix: src/gpu/wgsl/channels.ts
- size: function
- cause: additive headroom bypasses clipping across blend modes
- confidence: sure

## Luminosity desaturates saturated blue more than the gamut requires
- where: src/values/color/stack-blends.ts:81 (put)
- scenario: Lay opaque oklab(0x505050) on color(luminosity()) over 0x0000ff. The gamut search returns roughly 0x002dd7. At the same OKLab lightness and hue, a higher-chroma in-gamut result is near 0x0000f0. Along this hue ray the red component goes negative and then becomes nonnegative again before green goes negative. The search discards the second in-gamut interval.
- evidence: read
- severity: low
- fix: src/gpu/wgsl/over.ts
- size: function
- cause: binary search assumes gamut membership is monotonic in chroma
- confidence: sure

## Reusing a folded color across blend families misreads its pose as OKLab
- where: src/values/color/stacked-modes.ts:83 (layOn)
- scenario: Reuse the result of folding opaque red on color(screen()) as a held value on color(difference()) over black. The ordered fold reads the screen tag -2 as coverage and drops the layer, leaving black instead of red. In the reverse direction, reusing a one-layer white difference pose on color(screen()) treats its stack header as OKLab coordinates and the first layer's green axis as coverage, yielding no screen light instead of white. Both poses are number[] values produced by the color channels.
- evidence: read
- severity: medium
- fix: src/values/color/blend-modes.ts, src/gpu/wgsl/channels.ts
- size: function
- cause: each fold recognizes only its own family's packed format
- confidence: sure

## Files read

src/values/color/blend-modes.ts
src/values/color/extremes.ts
src/values/color/oklab.ts
src/values/color/stack-blends.ts
src/values/color/stacked-modes.ts

<!-- done: 4 findings, files read: 5 -->
