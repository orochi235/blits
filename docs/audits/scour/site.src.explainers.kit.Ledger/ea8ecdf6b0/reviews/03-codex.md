## The Hide the Tab sweep trace stops before the tab returns
- where: site/src/explainers/kit/draw.ts:236 (trace)
- scenario: Use Hide the Tab with its default 2 s start and 2.5 s hidden interval, then scrub past 4.5 s on the run without rebase(). The 4 s sweep has ended by the first visible probe, so the caller's sweep series omits that probe and the dotted hold ends at the last hidden sample. The sweep was held all the way to the return and should be drawn through that boundary, then disappear.
- evidence: read
- severity: low
- fix: site/src/explainers/Time.tsx
- size: function
- cause: missing-value return sample discarded
- confidence: sure

## A debugger speed change can spend the settle mix's idle time in one frame
- where: site/src/explainers/kit/settle.ts:122 (useSettle)
- scenario: Open the panel on the settle mix during a focus fade, Hold it midway, wait longer than the remaining fade, and set the hold rate to 1. The hook stops syncing at rate 0. The rate-change wake restarts its RAF, but only seeks set the rebase flag. The held clock applies the new rate to the whole gap since its last host sync and the fade jumps to the endpoint instead of playing from the held value.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/hold.ts
- size: function
- cause: stale host timestamp on debugger wake
- confidence: sure

## Adding Shift during a captured Space press scrolls the page
- where: site/src/explainers/kit/space.ts:40 (onKey)
- scenario: On the Time page with a demo visible, hold Space on the document body so the demo toggles once, then press Shift while Space is still repeating. Shift+Space repeats bypass the ownership check and can scroll the document up. The repeat still belongs to the press that toggled the demo and should stay suppressed.
- evidence: read
- severity: low
- size: line
- cause: modifier guard precedes repeat ownership
- confidence: likely

## A switch stamps its own swatch onto every live voice it names
- where: site/src/explainers/kit/ledger-rows.ts:31 (rows)
- scenario: In the existing ledger row test, both Accent voices declare v1 and their switch declares v2. Both live rows show v2 even though the scene defines v1 for those voices. A live row should show the voice's color, matching its track. The switch color is available for the placeholder when there is no live row.
- evidence: read
- severity: low
- size: line
- cause: switch metadata replaces voice color
- confidence: sure

## A queued storage event can erase a newer in-memory preference
- where: site/src/explainers/kit/prefs.ts:19 (listenForStorage)
- scenario: One tab changes the repeat setting, queuing a storage event in another tab. Before that event runs, the second tab changes the same setting while storage writes fail, as simulated in the preference test. The second tab displays its new selection from memory. The earlier event then evicts it and the tab rereads the other tab's older selection. The fallback should keep the choice made after the storage change.
- evidence: read
- severity: low
- size: function
- cause: persistent cache and failed-write fallback share invalidation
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

<!-- done: 5 findings, files read: 10 -->
