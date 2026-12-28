## A drag that returns to where it began toggles playback
- where: site/src/explainers/kit/click.ts:40 (toggleOnClick)
- scenario: Hold the mouse button down over the Home canvas, drag across the swatches, return to the press point, and release → the browser can deliver a click to the same canvas, and playback toggles even though the gesture traveled well beyond the five-pixel drag threshold.
- evidence: read
- severity: low
- fix: site/src/explainers/kit/click.ts
- size: function
- cause: drag detection uses only the distance between press and release
- confidence: sure

## A press that starts on a stage control can toggle playback after release elsewhere
- where: site/src/explainers/kit/click.ts:44 (toggleOnClick)
- scenario: Press at the bottom edge of the Home play button and release a few pixels away on its stage background → the native click targets the stage, the shared ancestor of the press and release targets. The stage toggles playback even though the button press was abandoned and it owned the original press.
- evidence: read
- severity: low
- fix: site/src/explainers/kit/click.ts
- size: function
- cause: control ownership is checked only on the synthesized click target
- confidence: sure

## Debugger seeks leave the visible timeline and ledger stale once the canvas scrolls out of view
- where: site/src/explainers/kit/Explainer.tsx:233 (ExplainerBody)
- scenario: On the Home page with the debug panel, scroll until the canvas is above the viewport and the timeline or ledger is still visible, then seek the Home mix from the panel → the published frame, time readout, and ledger stay at the old position until the canvas reenters the viewport. The seek should update those visible readers while playback stays suspended.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/Explainer.tsx
- size: function
- cause: canvas visibility gates the debugger seek subscription for every frame consumer
- confidence: sure

## A focus change before the subscription attaches can leave playback in the wrong state
- where: site/src/explainers/kit/hooks.ts:67 (useFocused)
- scenario: Start loading an explainer in a background tab and activate it after React has read the initial focus state, before its passive effect registers the window listeners → the hook keeps reporting false after the tab is focused, and the explainer can stay paused until another focus event. The hook should reconcile the focus state when it subscribes.
- evidence: read
- severity: low
- fix: site/src/explainers/kit/hooks.ts
- size: line
- cause: the initial focus snapshot is read before subscription and never checked again
- confidence: likely

## Remounting a preference can reuse a value superseded in another tab
- where: site/src/explainers/kit/prefs.ts:9 (readPref)
- scenario: Mount and unmount the last component reading the repeat preference, change the repeat in a second tab, then mount the component again in the original document → the documented usePref hook returns its previous cached repeat even though localStorage holds the newer choice. The remount should pick up the current saved choice.
- evidence: read
- severity: low
- fix: site/src/explainers/kit/prefs.ts
- size: function
- cause: the cache outlives the storage subscription that invalidates it
- confidence: sure

## Files read
site/src/explainers/kit/Explainer.tsx
site/src/explainers/kit/click.ts
site/src/explainers/kit/frameStore.ts
site/src/explainers/kit/hooks.ts
site/src/explainers/kit/prefs.ts
site/src/explainers/kit/space.ts

<!-- done: 5 findings, files read: 6 -->
