## Preferences miss cross-tab changes made between explainer mounts
- where: site/src/explainers/kit/prefs.ts:9 (readPref)
- scenario: Mount and unmount all preference consumers, as the root lifecycle in site/src/explainers/kit/prefs.test.ts does. Change Repeat from another tab before mounting again in the same document. The storage listeners were removed on unmount, but the old value stayed cached. The remounted consumer displays that old value instead of the persisted choice.
- evidence: read
- severity: low
- size: function
- cause: cache outlives cross-tab invalidation subscription
- confidence: sure

## The timeline can keep scrubbing after the primary mouse button is released
- where: site/src/explainers/kit/Timeline.tsx:108 (Timeline)
- scenario: Start a timeline drag with the left button, hold down the right button too, then release the left button and move the mouse. Mouse pointer events emit pointerup on release of the last held button. The timeline keeps capture and seeks on those moves because it checks only the pointer ID. Scrubbing should end when the primary button is released.
- evidence: read
- severity: low
- size: function
- cause: active drag ignores the primary-button bit
- confidence: sure

## Files read

site/src/explainers/kit/Ledger.tsx
site/src/explainers/kit/Timeline.tsx
site/src/explainers/kit/courses.ts
site/src/explainers/kit/draw.ts
site/src/explainers/kit/ink.ts
site/src/explainers/kit/ledger-rows.ts
site/src/explainers/kit/prefs.ts
site/src/explainers/kit/scene.ts

<!-- done: 2 findings, files read: 8 -->
