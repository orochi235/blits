## A click that leaves a stage control can toggle the whole demo
- where: site/src/explainers/kit/click.ts:35 (toggleOnClick)
- scenario: Press on the edge of an explainer's Play button and release a few pixels outside it over the stage. The browser can target the resulting click at the common ancestor, the stage. The recorded press has coordinates only, the movement fits within the slop, and the resulting target passes the ownership check. The stage toggles even though the press belonged to the button and the release canceled its activation.
- evidence: read
- severity: low
- fix:
- size: function
- cause: click ownership ignores the pointer-down target
- confidence: sure

## Returning a drag to its starting point can toggle playback
- where: site/src/explainers/kit/click.ts:40 (toggleOnClick)
- scenario: Press on a plain explainer canvas, move well across it with the mouse held down, then release on the same spot. When the browser delivers a click to the canvas, the two sampled positions match and playback toggles. The documented drag guard should leave playback alone after the pointer has crossed the slop.
- evidence: read
- severity: low
- fix:
- size: function
- cause: drag detection checks endpoint displacement only
- confidence: sure

## A muted Home voice can contribute again while its checkbox stays off
- where: site/src/explainers/kit/Explainer.tsx:396 (ExplainerBody)
- scenario: While Home plays forward in the default Boomerang mode, uncheck Wave. Its weight write is recorded on the mix tape. Once playback reverses past that write, the tape restores the earlier weight and the swatches can wave again, while the checkbox and tracks still use the last React switch value. The controls and animation should agree on whether Wave is contributing.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/player.ts
- size: design
- cause: ledger and tracks read untimed switch state while reverse playback reads recorded weights
- confidence: sure

## Clicking the selected ledger subject rebuilds the Mix explainer
- where: site/src/explainers/kit/Explainer.tsx:344 (ExplainerBody)
- scenario: With the debug panel open on Mix, set the explainer's rate and click the already highlighted lamp. The pick returns the existing focus index, but the handler always makes a new config. The players effect closes the current mixes and creates replacements at the shown time, discarding the panel rate and the live tape even though the selection did not change.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: identical stage picks replace the config object
- confidence: sure

## A manually paused explainer skips the blur settle
- where: site/src/explainers/kit/Explainer.tsx:185 (ExplainerBody)
- scenario: Pause Home on a frame with its swatches lifted and switch focus to another window while the stage remains visible. The settle mix stays at full visibility because playing is already false. The held frame stays lifted instead of fading toward rest on blur as specified in docs/decisions.md.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the blur settle depends on playback being requested
- confidence: sure

## Space can toggle a demo outside the pinch-zoom viewport
- where: site/src/explainers/kit/space.ts:14 (shown)
- scenario: On a page with multiple demos such as Time, pinch-zoom and pan so that the demo with the largest layout-viewport intersection is outside the visible zoomed area. Press Space with a hardware keyboard. The shortcut consumes the key and toggles the demo selected by the layout viewport instead of selecting by the area actually on screen.
- evidence: read
- severity: low
- fix:
- size: function
- cause: viewport intersection ignores visual viewport bounds and offset
- confidence: sure

## Files read

site/src/explainers/kit/Explainer.tsx
site/src/explainers/kit/click.ts
site/src/explainers/kit/frameStore.ts
site/src/explainers/kit/hooks.ts
site/src/explainers/kit/prefs.ts
site/src/explainers/kit/space.ts

<!-- done: 6 findings, files read: 6 -->
