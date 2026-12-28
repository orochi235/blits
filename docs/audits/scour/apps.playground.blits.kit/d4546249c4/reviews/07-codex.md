## Trace ahead loses the exact step boundaries of the default mix
- where: apps/playground/src/blits/readBack.ts:35 (traceAhead)
- scenario: Preview a changing numeric channel with the default frame-sized mix step and the default 1000 ms lookahead → the helper asks for an explicit grid about 5 ms apart, which disables the engine's exact stepped trace. The plotted points can straddle a real change and show a sloped transition where the mix holds and then jumps. The trace should preserve the engine's actual step boundaries for this ordinary case.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/readBack.ts
- size: function
- cause: explicit sampling grid bypasses exact stepped traces
- confidence: sure

## Rule types allow configurations the editor and loader disallow
- where: apps/playground/src/blits/kit.ts:85 (NumberRuleSpec, Rules)
- scenario: Author a typed Composition with `rules: { scale: { rule: 'angle' }, turn: { rule: 'last', bounds: [0, 1] } }` → compile applies degree wrapping to scale and discards the bounds on turn, while the rule editor never offers these combinations and the saved composition cannot be loaded with them. The types should exclude angle from non-rotation channels and exclude bounds from rules that ignore them.
- evidence: read
- severity: low
- fix: apps/playground/src/app/RulesPanel.tsx, apps/playground/src/blits/load.ts
- size: design
- cause: shared rule type does not encode channel and bounds constraints
- confidence: sure

## Blend members inherit the first member's track
- where: apps/playground/src/blits/cueBlend.ts:35 (cueBlend)
- scenario: Call the helper with two typed member specs on tracks `foreground` and `background` → the first track goes into the shared spec and the second is discarded, so marks from both members are labeled `foreground`. The helper should forward each track through the engine's per-member `track` field, along with name, tags, and hits.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/cueBlend.ts
- size: line
- cause: per-member track omitted from the adapter
- confidence: sure

## Overlapping scratch columns can silently corrupt a successful pull
- where: apps/playground/src/blits/playerColumns.ts:67 (tryPull)
- scenario: Supply separate output columns and reuse one scratch view for turn and scale while pulling a subject with turn 30 and scale 2 → the engine's pull preserves only the last column written to that view, and the helper copies 2 to both outputs and returns success. It should stage into independent views when the scratch columns overlap.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/playerColumns.ts
- size: function
- cause: scratch alias check only compares scratch against output
- confidence: sure

## A silent non-blend sibling can miss its rest-triggered end in a solo
- where: apps/playground/src/blits/cueGroups.ts:294 (cueAll)
- scenario: Give a looping function voice weight 1 and an `at` expression returning `{ glow: phase < 0.5 ? 1 : 1 - set.weight }`. Anchor another voice after its end, then use the live panel's fade at rest with no deadline. The function reaches glow 0 and ends in the full mix. In the follower's solo the sibling sees `set.weight === 0`, keeps returning glow 1 and never reaches rest, so the follower remains pending. Silencing the sibling should suppress its contribution while preserving the weight the patch reads for timing.
- evidence: read
- severity: medium
- fix: src/types/voice.ts, src/engine/fold/fold.ts, src/engine/fold/roles/roles.ts, src/engine/lanes/qualify.ts
- size: design
- cause: zero cue weight changes the patch input as well as its contribution
- confidence: sure

## Files read

apps/playground/src/blits/cueBlend.ts
apps/playground/src/blits/cueGroups.ts
apps/playground/src/blits/fit.ts
apps/playground/src/blits/kit.ts
apps/playground/src/blits/playerColumns.ts
apps/playground/src/blits/readBack.ts
apps/playground/src/blits/writes.ts

<!-- done: 5 findings, files read: 7 -->
