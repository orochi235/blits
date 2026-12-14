## The side-by-side tab demo drives its two scenes on separate mix clocks
- where: site/src/explainers/kit/Explainer.tsx:147 (ExplainerBody)
- scenario: Run Time's HideTab comparison. The main and twin are constructed as independent Players, and tick calls sync on each independently. Their clocks can be controlled separately in the debugger despite the comparison promising one clock and the repository requiring a shared transport for a multi-mix demo.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/players.ts, site/src/explainers/kit/player.ts
- size: design
- cause: one transport per player
- confidence: sure

## Boomerang playback keeps requesting reverse seeks while the debugger holds the mix
- where: site/src/explainers/kit/Explainer.tsx:198 (ExplainerBody)
- scenario: Let a default boomerang explainer turn around, then hold its main mix in the panel. The reverse path in Playhead.sync still computes a backward step from successive requestAnimationFrame timestamps and asks the Player to seek. The hold defers those host seeks, so the paused demo can queue them on successive frames and replay stale seeks when freed. Reverse playback should follow the mix clock and leave the held position alone.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/playhead.ts, site/src/explainers/kit/player.ts
- size: design
- cause: independent reverse clock
- confidence: sure

## A debugger seek on the main side can move the twin too
- where: site/src/explainers/kit/Explainer.tsx:221 (ExplainerBody)
- scenario: Pause HideTab and seek only its main mix in the panel. If the twin was stationary, twin.moved() returns null, so show seeks the twin as a fallback. Seeking only the twin in the same UI instead preserves the main frame and updates just the twin. An external seek should preserve the frame of the untouched mix.
- evidence: read
- severity: medium
- size: function
- cause: debugger updates reuse the scrub fallback
- confidence: sure

## Home's timeline still draws a switched-off voice as contributing
- where: site/src/explainers/kit/Explainer.tsx:154 (ExplainerBody)
- scenario: On Home, turn off Wave in the voice ledger and let the playhead move. The player sets its weight to zero and the stage stops lifting, but the played area and lift curve in Wave's track continue to represent the enabled run. Track sampling never uses the toggle choices.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/courses.ts
- size: function
- cause: the track sampler ignores voice switches
- confidence: sure

## A two-finger zoom can scrub the timeline before the browser takes over
- where: site/src/explainers/kit/Timeline.tsx:94 (Timeline)
- scenario: Put two fingers on a timeline to pinch-zoom, then move the first finger horizontally more than 8 px before the browser delivers pointercancel. The second press was ignored, so the first finger is promoted to a scrub and pauses playback at a different time. The timeline explicitly allows pinch-zoom, and the multi-finger gesture should leave playback alone.
- evidence: read
- severity: low
- size: function
- cause: no cancellation of pending scrubs on a second touch
- confidence: likely

## Space on a debugger button toggles the page demo instead
- where: site/src/explainers/kit/space.ts:24 (onKey)
- scenario: Open the site's debug panel with a demo visible, focus its Hold or Step button, and press Space. The keyboard event reaching window is retargeted to the shadow host, whose closest ancestors do not match OWNS_SPACE. The shortcut prevents the native button activation and toggles the demo.
- evidence: read
- severity: medium
- size: function
- cause: the shortcut uses the retargeted event target
- confidence: sure

## A batched visibility update can leave playback in the previous intersection state
- where: site/src/explainers/kit/hooks.ts:86 (useVisible)
- scenario: Scroll the stage into and back out of the viewport while both intersection transitions are queued for one observer callback. The hook consumes the earlier entry and keeps playback going offscreen. With the reverse sequence it leaves a visible stage stopped until the next intersection change.
- evidence: read
- severity: low
- size: line
- cause: the observer takes the first entry instead of the latest
- confidence: sure

## Files read

site/src/explainers/kit/Explainer.tsx
site/src/explainers/kit/Timeline.tsx
site/src/explainers/kit/draw.ts
site/src/explainers/kit/hooks.ts
site/src/explainers/kit/ink.ts
site/src/explainers/kit/space.ts

<!-- done: 7 findings, files read: 6 -->
