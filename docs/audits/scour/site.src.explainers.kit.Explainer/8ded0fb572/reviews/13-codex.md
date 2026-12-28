## The Time explainer's twin is documented as sharing a clock it does not share
- where: site/src/explainers/kit/Explainer.tsx:50 (ExplainerProps)
- scenario: Use Time.tsx's HideTab twin to compare rebase with catch-up. The prop comment says the twin plays on the same clock, but the two Playheads sync distinct players and are meant to reach different times after the simulated gap. The owner decision explicitly requires those separate clocks. The prop should describe sharing host frame timestamps and seeking together where applicable.
- evidence: read
- severity: low
- size: line
- cause: shared timestamp described as shared clock
- confidence: sure

## Ledger toggle keys accept settings the toggle never writes as booleans
- where: site/src/explainers/kit/Explainer.tsx:70 (Toggle)
- scenario: Add a ledger checkbox to an explainer with a numeric setting, such as the Mix explainer’s pulse weight, and use that numeric setting as its key. The declared type accepts it despite the boolean-key contract. The panel treats that key as already covered by the ledger when deciding whether to render, and the ledger reads its truthiness and writes a separate switch value instead of editing the numeric setting. The declaration should refuse the binding.
- evidence: read
- severity: low
- size: design
- cause: toggle key is constrained by name alone
- confidence: sure

## Editing a panel setting can turn a voice back on while its checkbox remains off
- where: site/src/explainers/kit/Explainer.tsx:197 (ExplainerBody)
- scenario: Use the documented ledger toggles together with a separate scene control, for example Home's voice checkboxes plus a control for swatch spacing. Disable Pulse, then edit the spacing. The new player cues Pulse normally and the initialization effect only seeks it. The old switch map still drives the unchecked box and zero track, but no switch has been applied to the new player, so Pulse visibly contributes again.
- evidence: read
- severity: medium
- size: function
- cause: per-player switch state is not reapplied on replacement
- confidence: sure

## A config-dependent schema alone starts with empty config and has no control panel
- where: site/src/explainers/kit/Explainer.tsx:134 (ExplainerBody)
- scenario: Supply a schemaFor callback that returns slider definitions for the current config, with its declared defaults, and omit the optional schema prop. The scene receives an empty object typed as C, and the panel never renders because its keys are taken from the empty fallback. With a scene like Score's this also leaves ordinary settings such as tempo undefined. The props should either require a base schema for schemaFor or support the schemaFor-only initialization.
- evidence: read
- severity: low
- size: design
- cause: optional schema dependency is absent from the props type
- confidence: sure

## Releasing a press just outside a stage control can toggle playback
- where: site/src/explainers/kit/click.ts:32 (toggleOnClick)
- scenario: Press near the edge of an explainer's Play button and release on the surrounding stage a few pixels away. The browser dispatches click on the common ancestor of the press and release targets, which is the stage. The stage listener checks ownership only on that final target and accepts the short move, so playback toggles even though the press belonged to the button and was released outside it.
- evidence: read
- severity: low
- size: function
- cause: press target ownership is discarded
- confidence: sure

## Preference reads can stay stale across a gap in subscriptions
- where: site/src/explainers/kit/prefs.ts:8 (readPref)
- scenario: Read the tracks preference, release the last onPrefs subscription, and change Show tracks in another tab. A later mount in the original document reads the stale cached value. Reattaching a storage listener cannot recover the event that already passed, so the new explainer disagrees with stored preferences until another write.
- evidence: read
- severity: low
- size: function
- cause: cache outlives cross-tab invalidation listener
- confidence: sure

## Space can toggle a demo outside the pinch-zoomed view
- where: site/src/explainers/kit/space.ts:14 (shown)
- scenario: In a browser with a keyboard and pinch zoom, zoom into one demo on a multi-demo page such as Blending and pan until a neighboring figure is outside the visible region. Space can toggle the neighbor if more of its figure fits within the layout viewport. The visible demo stays in its prior state because the shortcut ranks figures against the layout viewport instead of the visual viewport.
- evidence: read
- severity: low
- size: function
- cause: viewport area ignores visual viewport bounds
- confidence: sure

## Seeking before a Home voice toggle keeps the later switch state
- where: site/src/explainers/kit/Explainer.tsx:399 (ExplainerBody)
- scenario: On Home, let Pulse play for a second, uncheck it, then scrub back to a frame where Pulse was playing. The checkbox and track still use the later React switch value, and Player.back reapplies the later weight over the restored tape state. The earlier display therefore has no Pulse, despite the root demo rule that seeking back restores what the mix showed and its controls read from that mix.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/player.ts, site/src/explainers/kit/voice-switches.ts
- size: design
- cause: voice switches are retained independently of mix history
- confidence: sure

## A drag back to its starting point toggles playback
- where: site/src/explainers/kit/click.ts:40 (toggleOnClick)
- scenario: On an explainer canvas with no picking, press, move the mouse tens of pixels with the button down, return to the original spot, then release. With both endpoints on the canvas the browser can dispatch a click. Its net displacement is zero, so the listener toggles playback even though its contract leaves drags alone.
- evidence: read
- severity: low
- size: function
- cause: drag slop measures only release displacement
- confidence: sure

## Files read

site/src/explainers/kit/Explainer.tsx
site/src/explainers/kit/click.ts
site/src/explainers/kit/frameStore.ts
site/src/explainers/kit/hooks.ts
site/src/explainers/kit/prefs.ts
site/src/explainers/kit/space.ts

<!-- done: 9 findings, files read: 6 -->
