## Persian titles lose their half-space in exported filenames
- where: apps/playground/src/blits/file.ts:11 (fileName)
- scenario: Save a score titled `می‌روم`. The Persian zero-width non-joiner becomes a visible hyphen, yielding `می-روم.blits.json` instead of retaining the word's spelling. Segmenting after replacement cannot preserve the original orthography.
- evidence: read
- severity: low
- fix:
- size: function
- cause: join controls treated as separators
- confidence: sure

## A fully delayed lane can show its final value before the patch ends
- where: apps/playground/src/blits/keys.ts:101 (tracksOf)
- scenario: In a 1000 ms patch, put scale 1 at phase 0 and scale 3 at phase 0.5, then set the scale delay to 1000 ms in Channel Timing. The timeline puts the last key at 500 ms and samples its value through the remaining 500 ms. The engine's `shift` samples phase 0 until 1000 ms, so the lane should still show scale 1 at 750 ms.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: authored key times used as playback endpoints
- confidence: sure

## A fully delayed lane can hold the wrong starting value for shuffled stops
- where: apps/playground/src/blits/keys.ts:88 (tracksOf)
- scenario: Open a score whose scale stops are listed at phases 0.5, 0, and 1 with respective values 3, 1, and 5. Set the channel delay to the full period. Between the first two displayed keys the timeline's held interpolator returns 3, whereas the engine sorts stops by phase and holds 1.
- evidence: read
- severity: low
- fix:
- size: function
- cause: hold value chosen in array order
- confidence: sure

## The type for saved offset keys permits values the loader cannot reopen
- where: apps/playground/src/blits/load.ts:49 (pair)
- scenario: Author a preset via the README's `Composition` convention and accidentally leave out the y coordinate in a stop such as `{ at: 0, delta: { offset: [12] } }`. This typechecks because `Stop` uses `Pose.offset: number[]` and saves through `toFile`, but reopening rejects the entire score. The authored offset type should require both coordinates.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/composition.ts, apps/playground/src/blits/keys.ts
- size: design
- cause: unconstrained array type for a coordinate pair
- confidence: sure

## The rule types permit bounds that disappear in playback and prevent reopening
- where: apps/playground/src/blits/load.ts:242 (numberRule)
- scenario: Author a preset with `rules: { turn: { rule: 'angle', bounds: [0, 180] } }` and save it. The `Composition` type accepts it, `numberChannel` silently ignores the bounds when constructing the angle channel, and opening the saved preset returns null. The rule type should prevent specifying bounds on a rule that takes none.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/kit.ts, apps/playground/src/app/RulesPanel.tsx
- size: design
- cause: shared optional bounds on bounded and unbounded rules
- confidence: sure

## Files read

apps/playground/src/blits/easing.ts
apps/playground/src/blits/file.ts
apps/playground/src/blits/keys.ts
apps/playground/src/blits/load.ts

<!-- done: 5 findings, files read: 4 -->
