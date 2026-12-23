## A saturated blue color blend loses its full blue channel before hard mix
- where: src/values/color/stack-blends.ts:81 (put)
- scenario: Use `layHex` over `0x0000ff` with two opaque poses, a blue `color(colorMode())` pose followed by a black `color(hardMix())` pose. The first pose combines blue's lightness with its own chroma and hue, so the base should still be pure blue. The OKLab round trip gives a linear blue axis of about 0.99999992, which `put` leaves below 1. The second pose then switches blue off and returns black. Rendering the first pose to bytes before applying hard mix gives blue, exposing the lost endpoint.
- evidence: read
- severity: medium
- fix: src/gpu/wgsl/over.ts
- size: function
- cause: whole-color conversion leaves saturated axes below their exact endpoints
- confidence: sure

## Color mode puts nonzero light onto black that color dodge can blow out
- where: src/values/color/stack-blends.ts:97 (mostChroma)
- scenario: Use `layHex` over black with an opaque red `color(colorMode())` pose followed by an opaque white `color(colorDodge())` pose. At the base's OKLab lightness of zero, black is the only in-gamut result. The gamut search accepts a nonzero fraction of red's chroma because its negative linear RGB axes fit within the edge tolerance. Clipping those axes to zero leaves the positive red axis intact. White dodge maps that positive red axis to 1, so the result has a full red channel where it should stay black.
- evidence: read
- severity: medium
- fix: src/gpu/wgsl/over.ts
- size: line
- cause: gamut tolerance admits chroma at the black lightness endpoint
- confidence: sure

## Files read

src/values/color/oklab.ts
src/values/color/stack-blends.ts

<!-- done: 2 findings, files read: 2 -->
