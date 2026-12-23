## Reusing an ink pose in a blend mode loses its displayed chroma
- where: src/values/color/blend-modes.ts:191 (inkColor)
- scenario: Merge opaque red and cyan in ink(), then feed the five-number result into color(add()) at full weight over black, or color(difference()) at full weight over black. The new layer uses the shortened average chroma vector and looks washed out relative to toHex of the original ink pose. The conversion should use the stored chroma with the averaged hue, matching how the original pose displays.
- evidence: read
- severity: medium
- fix: src/values/color/color.ts
- size: function
- cause: Ink conversion drops stored chroma instead of restoring it along the resultant hue
- confidence: sure

## Changing a reused bounds tuple splits an extreme channel's bounds from its arithmetic
- where: src/values/color/extremes.ts:48 (min), src/values/color/extremes.ts:95 (norm)
- scenario: Build min({ bounds }) from a mutable tuple [0, 100] for a reveal radius, then reuse that tuple to configure a second channel with a top of 50. The first channel now exposes bounds [0, 50] while still fading toward 100 and carrying the original kind. A half-weight contribution of 0 saturates that first channel at 50, and a quarter-weight one also reads 50 instead of 75. The original channel should keep the bounds it was constructed with, as the stock number constructors do. A norm channel likewise acquires the changed clamp while keeping its old kind.
- evidence: read
- severity: low
- fix: src/engine/fold/channels.ts
- size: function
- cause: extreme constructors retain the caller's bounds tuple while computing kind and rest once
- confidence: sure

## Interpolating an ordered stack at its exact endpoint discards layers
- where: src/values/color/stacked-modes.ts:172 (stacking)
- scenario: Merge two full-opacity white values in color(difference()) and call the channel's lerp from that stack to any other color at u = 0. The original stack inverts the base twice, but lerp returns one white layer that inverts it once. For a black backdrop this changes black to white before the travel starts. The endpoint should retain its layers, with the documented collapse taking effect once it moves.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: travel collapses both arguments before checking for an exact endpoint
- confidence: sure

## A one-member role can consume multiple ordered layer slots
- where: src/values/color/stacked-modes.ts:92 (layOn)
- scenario: Set color(difference({ layers: 2 })), cue a single role member holding a two-layer difference pose, then cue a separate voice with a bright color. The role's first value goes straight through, so layOn expands it into both slots and drops the separate voice. The documented one-layer allocation for the whole role should leave a slot for that voice, as it does when the role interpolates two ordinary color contributions.
- evidence: read
- severity: medium
- fix: src/engine/fold/roles/role.ts, src/engine/fold/roles/rolefold.ts, src/engine/lanes/pull/gather.ts
- size: function
- cause: role color conversion runs only when interpolating another member
- confidence: likely

## Files read

src/values/color/blend-modes.ts
src/values/color/extremes.ts
src/values/color/stack-rules.ts
src/values/color/stacked-modes.ts

<!-- done: 4 findings, files read: 4 -->

