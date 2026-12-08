## Solo builds duplicate named announcements in the full mix's event panel
- where: apps/playground/src/blits/compile.ts:92 (compile)
- scenario: Add one announcement on a named score and enable solos for two voices → the full mix lists and books three announcements. Renaming the solo scores isolates anchor lookup, but the mix's marks and its unscoped booker still see every named announcement on the shared transport.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/events.ts, apps/playground/src/app/EventsPanel.tsx
- size: design
- cause: score renaming does not isolate announcement enumeration
- confidence: sure

## A generated solo score can collide with a user-defined score
- where: apps/playground/src/blits/compile.ts:136 (soloScoresOf)
- scenario: Give a voice score `main` and the soloed voice ID `v1`, and give another voice in the full mix score `main · solo v1` → queries in the solo's rewritten `main` can resolve a full-mix voice or announcement and place the solo at the wrong time.
- evidence: read
- severity: low
- fix:
- size: function
- cause: generated score names are not reserved against composition names
- confidence: sure

## Read-only builds briefly register with the debug panel
- where: apps/playground/src/blits/compile.ts:126 (compile)
- scenario: Open the debug panel and edit a composition → the score placement and flow outline builds publish mix-added notifications before publishing mix-removed notifications, even though both callers pass `listed: false`. Registry subscribers can observe and act on these temporary mixes during the compile.
- evidence: read
- severity: low
- fix: src/engine/mix/mixer.ts, src/types/mix.ts
- size: design
- cause: registration happens during mix creation and the option closes the mix afterward
- confidence: sure

## A group cut short during fade-in displays a fade that never completes
- where: apps/playground/src/blits/scoreHeaders.ts:40 (headerOf)
- scenario: Give an owner 400 ms fades in and out and anchor its fade-out to 100 ms after its start while it holds a long-running child → blits leaves the `in` mark unset and the owner's weight starts falling at 100 ms. The header substitutes the full 400 ms slope and draws the weight rising until 250 ms.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/geometry.ts
- size: design
- cause: an absent in mark is treated as a nominal fade endpoint
- confidence: sure

## An outer group's hard cut hides an inner group's fade at the same end time
- where: apps/playground/src/blits/scoreHeaders.ts:82 (cutUnder)
- scenario: Set an outer group to end abruptly at 1000 ms and an inner group to end at 1000 ms with a 300 ms fade-out, with a child that would otherwise play longer → the score draws the child's cut as abrupt because the outer header wins the tie. The inner envelope already fades the child from 700 ms.
- evidence: read
- severity: low
- fix:
- size: line
- cause: cutoff ties ignore which fade starts earlier
- confidence: sure

## Files read
apps/playground/src/blits/compile.ts
apps/playground/src/blits/events.ts
apps/playground/src/blits/outline.ts
apps/playground/src/blits/placed.ts
apps/playground/src/blits/scoreHeaders.ts
apps/playground/src/blits/stage.ts

<!-- done: 5 findings, files read: 6 -->
