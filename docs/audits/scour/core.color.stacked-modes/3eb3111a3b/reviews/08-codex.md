## Reusing a folded ink color in a blend loses its displayed chroma
- where: src/values/color/blend-modes.ts:191 (inkColor)
- scenario: Fold equal weights of red and blue in ink(), then use the resulting tint as a contribution to color(screen()) over black. The source ink displays at its average chroma in the blended hue, but the new layer uses the shorter averaged hue vector as its chroma and displays a duller color. The same conversion affects ordered blend channels through freeColor.
- evidence: read
- severity: medium
- fix: src/values/color/color.ts
- size: function
- cause: ink conversion drops the stored chroma instead of reconstructing the displayed OKLab axes
- confidence: sure

## Additive travel turns a partially covered endpoint into an opaque color
- where: src/values/color/blend-modes.ts:251 (blending)
- scenario: On color(add()), interpolate from two merged opaque whites to a half-covered white at u = 1. The returned tagged value looks right when immediately added, but reusing it as the starting value of another lerp toward opaque white gives about 0.722 linear intensity at halfway. Starting that same lerp from the authored endpoint gives 0.75. Merely sampling the prior travel at its endpoint should preserve the endpoint's behavior in the next travel.
- evidence: read
- severity: medium
- fix: src/gpu/wgsl/channels.ts
- size: function
- cause: an unused endpoint's headroom forces repacking that discards the selected endpoint's coverage
- confidence: sure

## Ordered blend rules typecheck as scalar mix channels
- where: src/values/color/stacked-modes.ts:278 (rule)
- scenario: Declare a numeric tint with kit({ tint: overlay() }), cue two ordinary patches that write numeric tint, then probe their shared subject. The kit type accepts Channel<number> and folding calls its throwing merge. The type should require wrapping the ordered rule with color() or ink() before using it as a kit channel.
- evidence: read
- severity: medium
- fix: src/values/color/stack-rules.ts, src/values/color/color.ts
- size: design
- cause: a color-only mode selector exposes the same type as a working number channel
- confidence: sure

## Files read
src/values/color/blend-modes.ts
src/values/color/extremes.ts
src/values/color/stack-rules.ts
src/values/color/stacked-modes.ts
<!-- done: 3 findings, files read: 4 -->
