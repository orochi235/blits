## An empty placement makes a start-only cue appear anchored
- where: src/engine/mix/describe.ts:39 (placementOf)
- scenario: Cue a patch with `start: 200` and build its optional placement by spreading conditional sides into `anchor: {}` when no sides are selected. The engine places it exactly like a cue with `start: 200` alone, but `describe()` reports `anchor: { start: 200 }` for the first and `anchor: undefined` for the second. The outline promises `undefined` for a voice placed by `start` alone. With neither a start nor a side, the empty object similarly produces an empty placement in the outline.
- evidence: read
- severity: low
- fix:
- size: line
- cause: placement presence checked by object existence instead of populated sides
- confidence: sure

## Files read

src/engine/mix/describe.ts

<!-- done: 1 findings, files read: 1 -->
