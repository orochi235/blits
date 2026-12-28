## Scrubbing during a boomerang's return can jump to the start on resume
- where: site/src/explainers/kit/Explainer.tsx:358 (ExplainerBody)
- scenario: While an explainer is playing backward in Boomerang, scrub the timeline well back into the original forward pass and press Play. The timeline seek restores the positive rate recorded there but leaves the playhead in its return state. Its next sync takes the reverse branch, sees the restored positive rate, and seeks to zero instead of continuing from the scrubbed position.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/playhead.ts
- size: function
- cause: scrub restores rate without reconciling direction
- confidence: sure

## Blurring while the canvas is out of view skips settling
- where: site/src/explainers/kit/Explainer.tsx:185 (ExplainerBody)
- scenario: Scroll a playing explainer out of sight and switch windows. Its stage never settles while it is out of view. On returning to it in the focused window it resumes at full strength. The same gate also sends a partially settled frame back toward full strength when an unfocused window moves the canvas out of sight. The recorded blur behavior calls for settling the held frame on focus loss.
- evidence: read
- severity: low
- fix:
- size: line
- cause: visibility is part of the settle target
- confidence: sure

## A drag that returns close to its origin toggles playback
- where: site/src/explainers/kit/click.ts:40 (toggleOnClick)
- scenario: On a plain explainer canvas, hold the primary button, drag well away, then return to the original point and release over the canvas. A browser can deliver a click because the press and release hit the same element. Only the two endpoints are compared, so the gesture can pause or resume the demo even though it crossed the drag threshold.
- evidence: read
- severity: low
- fix:
- size: function
- cause: drag slop checked only at release
- confidence: sure

## Editing a control reverses a returning boomerang
- where: site/src/explainers/kit/Explainer.tsx:197 (ExplainerBody)
- scenario: On Mix, wait for Boomerang to turn back, then click a lamp column to change the ledger subject. The replacement players seek to the previous time but start in their default forward direction. A ledger selection turns the playhead around even though the viewer made no playback change.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/playhead.ts
- size: design
- cause: player replacement carries time but loses direction
- confidence: sure

## A schema supplied through schemaFor alone cannot show its controls
- where: site/src/explainers/kit/Explainer.tsx:323 (ExplainerBody)
- scenario: A typed explainer with optional config fields supplies its controls through the optional schemaFor callback without supplying schema. The resolver accepts the returned schema, but the panel gate checks keys from the empty fallback defaults, so even an ordinary untoggled slider is hidden.
- evidence: read
- severity: low
- fix:
- size: design
- cause: schema resolution and panel visibility use different sources
- confidence: sure

## A preference change between the first read and subscription stays stale
- where: site/src/explainers/kit/prefs.ts:29 (onPrefs)
- scenario: Open an explainer in a second tab while changing the repeat mode in the first. If the storage event is delivered in the second tab after its initial snapshot read but before its effect subscribes, the event is missed. The snapshot check after subscription still returns the cached previous setting, so the second tab can keep playing with that setting until a later write.
- evidence: read
- severity: low
- fix:
- size: function
- cause: snapshot cache survives the unsubscribed interval
- confidence: likely

## The space shortcut can pick an offscreen demo after pinch zoom
- where: site/src/explainers/kit/space.ts:14 (shown)
- scenario: Pinch zoom on the Examples page and pan to a smaller demo, then press Space on a connected keyboard. The area comparison still uses the full layout viewport from zero, so a larger demo visible only outside the zoomed view can take Space instead of the one on screen.
- evidence: read
- severity: low
- fix:
- size: function
- cause: visibility measured against the layout viewport
- confidence: sure

## A focus change during mount can leave an explainer in the wrong playback state
- where: site/src/explainers/kit/hooks.ts:68 (useFocused)
- scenario: Switch tabs after an explainer reads document.hasFocus() during its initial render and before the effect registers the window listeners. The hook can retain the initial focus value until the next focus event, so the background explainer can skip blur settling or the foreground explainer can stay paused.
- evidence: read
- severity: low
- fix:
- size: function
- cause: focus is not sampled again after subscribing
- confidence: likely

## A voice configured off by default still plays
- where: site/src/explainers/kit/Explainer.tsx:197 (ExplainerBody)
- scenario: Use a boolean config default of false for an initially muted voice, with its ordinary cue still present so the ledger checkbox can turn it on. The checkbox starts unchecked and the track is muted, but the new player cues the voice at full weight. Initial player setup never applies the checkbox's default to the live voice.
- evidence: read
- severity: low
- fix:
- size: function
- cause: initial toggle values affect the interface but are never applied to the player
- confidence: sure

## Dragging across the Mix canvas changes the ledger selection
- where: site/src/explainers/kit/Explainer.tsx:343 (ExplainerBody)
- scenario: Press on one Mix lamp column, drag to a different column, and release while still over the same canvas. A mouse click can follow because the press and release targeted the canvas. The picker uses the release coordinates and changes the ledger subject, bypassing the stage's drag check.
- evidence: read
- severity: low
- fix: site/src/explainers/kit/click.ts
- size: function
- cause: picking accepts clicks without checking the preceding gesture
- confidence: sure

## Files read

site/src/explainers/kit/Explainer.tsx
site/src/explainers/kit/click.ts
site/src/explainers/kit/frameStore.ts
site/src/explainers/kit/hooks.ts
site/src/explainers/kit/prefs.ts
site/src/explainers/kit/space.ts

<!-- done: 10 findings, files read: 6 -->
