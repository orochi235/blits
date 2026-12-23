## A whole-color blend leaves false nonzero and nonfull channels for the next blend to amplify
- where: src/values/color/stack-blends.ts:81 (put)
- scenario: In `layHex`, start with `0x0000ff` and apply an opaque blue `color(colorMode())` pose. The layer and base have the same OKLab coordinates, so this should leave pure blue. The inverse conversion instead leaves small positive red and green values and a blue value just below 1. Those errors are invisible if rounded to bytes there, but `layHex` rounds only at the end. An opaque black `color(colorBurn())` pose next turns the result black because blue fails the full-base check. With an opaque white `color(colorDodge())` pose next, the result instead turns white because red and green pass the positive-base check. Both sequences should leave pure blue.
- evidence: read
- severity: medium
- fix: src/values/color/oklab.ts, src/gpu/wgsl/over.ts
- size: function
- cause: whole-color gamut mapping clips excursions but leaves conversion residue inside the channel endpoints
- confidence: sure

## Files read

src/values/color/oklab.ts
src/values/color/stack-blends.ts

<!-- done: 1 findings, files read: 2 -->
