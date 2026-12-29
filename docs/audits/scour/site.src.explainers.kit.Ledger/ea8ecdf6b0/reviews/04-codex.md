## An unread trace can draw a solid jump inside a second unread window
- where: site/src/explainers/kit/draw.ts:236 (trace)
- scenario: Draw two consecutive retained samples at 0 and 100 ms with unread windows [20, 40) and [80, 120). The sample at 100 changes the value. The horizontal leg should be dotted from 20 through the sample and the jump at 100 should also be dotted because the second window is still open. The first matching window alone controls both legs, so the jump is solid. Reversing the window array also moves the start of the dotted horizontal leg to 80.
- evidence: read
- severity: low
- fix: site/src/explainers/kit/draw.ts
- size: function
- cause: first-match window selection
- confidence: sure

## A switched group gives every member the switch's color
- where: site/src/explainers/kit/ledger-rows.ts:31 (rows)
- scenario: Give two voices named Accent colors v2 and v3, and turn on their shared Accent switch with color v2. Both voices get separate rows and values, as supported by the duplicate-name case in ledger-rows.test.ts, but both swatches are v2. The v3 voice should retain the color its VoiceDef uses on stage.
- evidence: read
- severity: low
- fix: site/src/explainers/kit/ledger-rows.ts
- size: line
- cause: switch color overrides voice color
- confidence: sure

## Releasing one frame subscription removes another registration of the same listener
- where: site/src/explainers/kit/frameStore.ts:27 (createFrameStore)
- scenario: Subscribe the same repaint callback twice, retain both cleanup functions, and call the first cleanup before setting the next frame. The remaining subscription receives no update because the first cleanup removes the callback both registrations share in the set.
- evidence: read
- severity: low
- fix: site/src/explainers/kit/frameStore.ts
- size: line
- cause: subscriptions keyed by callback identity
- confidence: sure

## A queued storage event can erase a newer in-memory preference
- where: site/src/explainers/kit/prefs.ts:19 (listenForStorage)
- scenario: A second tab writes the repeat preference and queues a storage event. Before the event is delivered, the viewer selects a different repeat mode in this tab and its storage write fails, for example with a full storage quota. The viewer's choice initially shows from the in-memory fallback in writePref, then the older event deletes that fallback and readPref returns the older persisted choice. A notification for an earlier write should preserve the newer local choice.
- evidence: read
- severity: low
- fix: site/src/explainers/kit/prefs.ts
- size: function
- cause: cache invalidation also discards failed-write overrides
- confidence: sure

## Adding Shift to a held playback shortcut lets repeats scroll the page
- where: site/src/explainers/kit/space.ts:40 (onKey)
- scenario: With a demo visible and page focus on the body, press and hold Space to toggle playback, then press Shift while keeping Space down. The subsequent Space repeat takes the modifier return before checking ownsPress, so it can scroll the page upward even though the shortcut consumed the original press. Repeats of the consumed press should stay suppressed until Space is released.
- evidence: read
- severity: low
- fix: site/src/explainers/kit/space.ts
- size: line
- cause: modifier filtering precedes repeat ownership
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
