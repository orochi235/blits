## A horizontal overflow region loses its Space key to demo playback
- where: site/src/explainers/kit/space.ts:31 (ownsSpace)
- scenario: On a narrow screen, Tab into the focusable voice ledger after its columns overflow. The shortcut checks only vertical overflow, so it captures Space, toggles playback, and cancels the browser's scroll action instead of leaving the key to the focused overflow region.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: horizontal overflow omitted
- confidence: sure

## Releasing one frame subscription removes another subscription of the same callback
- where: site/src/explainers/kit/frameStore.ts:27 (createFrameStore.subscribe)
- scenario: Two mounted consumers register the same redraw callback with the store and the first unmounts. Its unsubscribe deletes the callback from the set, so the remaining consumer never receives the next frame despite still holding an active subscription.
- evidence: read
- severity: low
- fix:
- size: line
- cause: subscriptions keyed by callback identity
- confidence: sure

## A scene voice can have conflicting names in the ledger and the engine
- where: site/src/explainers/kit/scene.ts:10 (VoiceDef)
- scenario: An explainer author declares a voice with `name: 'Lead'` and reuses a named spec with `spec.name: 'Melody'`. The ledger and solo mix label it Lead, but the player spreads the spec after the declared name when cueing, so an anchor targeting Lead cannot find the voice by the name the explainer shows.
- evidence: read
- severity: low
- fix: site/src/explainers/kit/player.ts
- size: design
- cause: two writable names for one voice
- confidence: sure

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

<!-- done: 3 findings, files read: 10 -->
