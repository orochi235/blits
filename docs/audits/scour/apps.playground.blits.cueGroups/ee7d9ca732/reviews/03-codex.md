## A nested span uses one priority for two independent controls
- where: apps/playground/src/blits/cueGroups.ts:199 (cueAll)
- scenario: In the Group panel, set a nested span's budget priority to `required` and its placement hint priority to `weak`. Give it a 300 ms budget and a 500 ms non-ballast child with no retiming and weak priority. The placement hint overwrites the budget priority before `m.span` sees it. The inner span now lets its child overrun as a weak span, although its required budget should skip the child under the default `instant` spill rule. Leaving the hint unset also makes the outer span see the inner budget priority as its child priority, despite the placement control showing default (weak).
- evidence: read
- severity: medium
- fix: src/types/voice.ts, src/engine/time/spans.ts, src/engine/time/span-plan.ts
- size: design
- cause: budget priority and child priority share one spec field
- confidence: sure

## A silent blend sibling can finish a live rest fade early
- where: apps/playground/src/blits/cueBlend.ts:46 (silent)
- scenario: Blend two looping keys voices, select the first stop, and give its voice a constant non-rest scale such as 2. Anchor a third voice after that member's end. In Live mode, fade the first member at rest with the deadline left on auto. The full mix keeps it playing because its scale never reaches rest. The third voice's solo sees the silent sibling's empty delta as already at rest, so it retires the sibling on the next advance and releases the anchor early. The silent copy should preserve the full mix's end timing.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/cueGroups.ts, apps/playground/src/blits/player.ts
- size: design
- cause: empty delta also replaces the input to rest detection
- confidence: sure

## Files read

apps/playground/src/blits/cueBlend.ts
apps/playground/src/blits/cueGroups.ts
apps/playground/src/blits/fit.ts

<!-- done: 2 findings, files read: 3 -->
