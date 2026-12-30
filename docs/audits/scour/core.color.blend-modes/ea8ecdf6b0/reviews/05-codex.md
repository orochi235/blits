## Ordered roles keep using the stock interpolation after a custom lerp is installed
- where: src/values/color/stacked-modes.ts:197 (orderedRole)
- scenario: Make a lanes-disabled mix with color(difference()), then wrap the channel's lerp so it uses u * u, as the ordered-role customization test does before creating its mix. Cue equally weighted black and white in one role. The mix captured the stock travel callback in its constructor, so it interpolates at 0.5 instead of the custom 0.25. The same stale choice can be captured when putting the channel in a vec before installing the wrapper, even if the mix is created afterward.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the lerp identity is checked when the role callback is captured
- confidence: sure

## A custom ordered-role lerp can restore multiple layers to a single role
- where: src/values/color/stacked-modes.ts:198 (orderedRole)
- scenario: Give color(difference({ layers: 2 })) a step lerp that returns a below 0.5 and b otherwise, then create a mix. In one role, cue a black member followed by a member writing a stack of two opaque whites. With equal weights the custom lerp returns the second member's stack. Only the first member passes through oneColor, so the role gives both whites to layOn and they invert the backdrop twice. A role budgets one layer and should give one white layer, which inverts the backdrop once.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: only the initial role value is collapsed
- confidence: sure

## Files read

src/values/color/blend-modes.ts
src/values/color/extremes.ts
src/values/color/stacked-modes.ts

<!-- done: 2 findings, files read: 3 -->
