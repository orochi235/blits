## Two subscriptions using the same callback share one lifetime
- where: site/src/explainers/kit/frameStore.ts:27 (createFrameStore)
- scenario: Two consumers register the same refresh function with a frame store and each keeps its unsubscribe function. When the first consumer unmounts, its unsubscribe deletes the shared Set entry, so a subsequent frame change does not notify the remaining consumer. The second registration should survive until its own unsubscribe.
- evidence: read
- severity: low
- fix:
- size: function
- cause: subscriptions keyed by callback identity
- confidence: sure

## A narrow number line can display no scale labels for an ordinary interval
- where: site/src/explainers/kit/draw.ts:39 (ticksFor)
- scenario: A 170 px number line with a scale from 1 through 9 asks for two ticks, chooses a step of 10, and rounds its first tick to 10, outside the scale. It should show at least one in-range label, such as 5, so readers can locate bars against the axis.
- evidence: read
- severity: low
- fix:
- size: function
- cause: no fallback when neither aligned tick fits the interval
- confidence: sure

## Grouped ledger rows show the switch color for every voice
- where: site/src/explainers/kit/ledger-rows.ts:31 (rows)
- scenario: Two voices named Accent use different voice slots and share one enabled Accent switch, as the row builder supports. Both rows take the switch color, so the second swatch cannot identify its voice on the stage. Each populated row should use its own voice color.
- evidence: read
- severity: low
- fix:
- size: line
- cause: switch metadata used for populated voice rows
- confidence: sure

## Adding Shift to a held Space shortcut lets repeats scroll the page
- where: site/src/explainers/kit/space.ts:40 (onKey)
- scenario: With focus on the page and a demo in view, hold Space to pause the demo, then press Shift without releasing Space. The initial keydown was consumed, but subsequent Shift+Space keydowns bypass the repeat handler and can scroll the page upward. The consumed press should stay consumed through its repeats.
- evidence: read
- severity: low
- fix:
- size: line
- cause: modifier check runs before owned-repeat handling
- confidence: likely

## Files read

site/src/explainers/kit/Ledger.tsx
site/src/explainers/kit/draw.ts
site/src/explainers/kit/frameStore.ts
site/src/explainers/kit/ink.ts
site/src/explainers/kit/ledger-rows.ts
site/src/explainers/kit/prefs.ts
site/src/explainers/kit/scene.ts
site/src/explainers/kit/settle-ms.ts
site/src/explainers/kit/settle.ts
site/src/explainers/kit/space.ts

<!-- done: 4 findings, files read: 10 -->
