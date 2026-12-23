## Reusing a folded ink pose loses the chroma that ink displays
- where: src/values/color/blend-modes.ts:191 (inkColor)
- scenario: Fold equal contributions of opaque red and gray through ink(), then feed that five-number pose at full weight to color(difference()) over black or color(add()) over black. Direct toHex of the ink pose restores chroma from the fourth slot, while the receiving blend mode uses the shorter averaged hue vector verbatim and renders a more muted color.
- evidence: read
- severity: medium
- fix: src/values/color/color.ts, src/gpu/wgsl/channels.ts
- size: function
- cause: folded ink conversion discards stored chroma
- confidence: sure

## A role with one stacked input can consume several layer slots
- where: src/values/color/stacked-modes.ts:92 (layOn)
- scenario: On color(difference({ layers: 2 })), cue a single held contribution in a role using a probed two-layer difference pose, then cue an ordinary color above that role. The role starts with its first member unchanged and layOn copies both layers, so the next voice overflows and is omitted. StackOptions reserves one slot for all members of a role.
- evidence: read
- severity: medium
- fix: src/engine/fold/roles/role.ts, src/engine/fold/roles/rolefold.ts, src/engine/lanes/pull/gather.ts
- size: function
- cause: first role member bypasses conversion to a single color
- confidence: sure

## Additive interpolation loses coverage between members of a role
- where: src/values/color/blend-modes.ts:220 (additiveLayer)
- scenario: On color(add()), blend three equally weighted contributions in one role, in order: a double-white pose from merging two white layers, a transparent contribution, and opaque black. The first handoff repacks the half-covered double white as an opaque layer with linear intensity 1. The next handoff therefore travels from opaque white to black and yields linear intensity 8/27 at full role weight. Keeping the actual coverage through both handoffs gives coverage 2/3 and intensity 1/4 before applying coverage, or 1/6 over black.
- evidence: read
- severity: medium
- fix: src/engine/fold/roles/role.ts, src/engine/fold/roles/rolefold.ts, src/engine/lanes/pull/gather.ts, src/gpu/wgsl/channels.ts
- size: design
- cause: intermediate additive layer conflates opacity and light intensity
- confidence: sure

## Files read

src/values/color/blend-modes.ts
src/values/color/extremes.ts
src/values/color/stack-rules.ts
src/values/color/stacked-modes.ts

<!-- done: 3 findings, files read: 4 -->
