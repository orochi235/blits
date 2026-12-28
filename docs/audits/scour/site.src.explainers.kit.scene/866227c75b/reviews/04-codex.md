## The scene recorder is documented as probe-driven but also runs on hidden frames
- where: site/src/explainers/kit/scene.ts:47 (Scene.record)
- scenario: Hide Tab's `syncing` returns false during the configured hidden interval. The player calls `record` on those sample frames with the previous poses and an unchanged mix clock, even though it skips both sync and probes. A recorder following the declared after-probe contract can count those stale samples as new observations. Document that hidden frames also record held values.
- evidence: read
- severity: low
- fix: site/src/explainers/kit/scene.ts
- size: line
- cause: the hook documentation omits hidden-frame recording
- confidence: sure

## An explainer can lose a preference when a frame clears session storage
- where: site/src/explainers/kit/prefs.ts:30 (onPrefs)
- scenario: Open the same site in another same-origin frame within the tab and clear that tab's session storage there. Its storage event has a null key, so the explainer clears the entire preference cache even though the handler reads and writes local storage. If local storage writes were unavailable and the viewer's Tracks or Repeat selection was being held in memory, the explainer falls back to the default. Session storage events should leave local storage preferences alone.
- evidence: read
- severity: low
- fix: site/src/explainers/kit/prefs.ts
- size: line
- cause: storage events are handled without checking the storage area
- confidence: likely

## Remounting an explainer can restore a stale cross-tab preference
- where: site/src/explainers/kit/prefs.ts:37 (onPrefs)
- scenario: In one document, mount and unmount the last explainer, then change Repeat in an explainer in another tab. The first document receives the storage event with no listener installed. Mount an explainer again in the first document and `readPref` returns the old cached Repeat setting. It should load the setting the viewer last chose.
- evidence: read
- severity: low
- fix: site/src/explainers/kit/prefs.ts
- size: function
- cause: the preference cache outlives its invalidation listener
- confidence: sure

## Releasing the primary mouse button can leave the timeline scrubbing
- where: site/src/explainers/kit/Timeline.tsx:108 (Timeline)
- scenario: Start a scrub with the primary mouse button, hold the secondary button too, then release the primary button and move while still holding the secondary. A chorded mouse release does not dispatch pointerup while another button remains down. The captured pointer continues seeking, and releasing the secondary can seek again. Scrubbing should stop when the primary button is released.
- evidence: read
- severity: low
- fix: site/src/explainers/kit/Timeline.tsx
- size: function
- cause: the drag follows the pointer ID without checking its primary-button state
- confidence: sure

## The attachment hook promises setup on mixes that skip it
- where: site/src/explainers/kit/scene.ts:55 (Scene.attach)
- scenario: Use the declared hook to install a weight-driving clock subscription when building a scene, just as Home attaches a clock subscriber. The live player calls the hook, but the unlisted player that builds timeline courses skips it entirely. The timeline can then sample a different run from the stage. The hook documentation should state that attachments are live-only so state that must also drive the preview is set up through the scene's sampling hooks.
- evidence: read
- severity: low
- fix: site/src/explainers/kit/scene.ts
- size: line
- cause: the documented lifecycle omits the preview exception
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

<!-- done: 5 findings, files read: 8 -->
