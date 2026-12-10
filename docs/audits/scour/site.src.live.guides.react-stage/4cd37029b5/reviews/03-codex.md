## A panel seek leaves the frame-loop bar at its old pose while paused
- where: site/src/live/guides/frame-loop.ts:99 (ticker target onWake)
- scenario: Pause the live stage partway through a trip and seek backward in the debug panel. The mix rewinds, but the wake guard prevents the ticker's after callback from updating the bar, so it displays the old pose until playback resumes. The guide should redraw without advancing time or restarting its ticker.
- evidence: read
- severity: medium
- fix: site/src/live/guides/redraw.ts
- size: function
- cause: pose drawing is tied to ticker playback
- confidence: sure

## Losing focus after a rewind can erase recorded trips
- where: site/src/live/guides/frame-loop.ts:187 (blur)
- scenario: Play a trip, rewind to partway through it with the panel, and resume from there. Switch windows before reaching a later recorded trip. The live voice makes blur start a settle, whose fade writes to the rewound mix and cuts off the later cue. Returning to the demo should still allow the recorded cue to replay.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: focus settling writes into rewound history
- confidence: sure

## A second pointer can hold the in-order clock after the scrubber has been released
- where: site/src/live/guides/in-order.ts:196 (scrub pointerdown handler)
- scenario: Drag the range thumb by touch, then touch the slider with a second finger before lifting the first. The second pointerdown can replace the stored pointer ID because the handler only checks button. The first finger's release is then ignored, so the clock remains held until the second finger also ends.
- evidence: read
- severity: low
- fix:
- size: line
- cause: active scrub pointer can be overwritten
- confidence: likely

## Focus settling changes the breathing switch as if the user stopped breathing
- where: site/src/live/guides/react-stage.tsx:267 (BreatheSwitch)
- scenario: Leave breathing enabled and switch to another window with the demo still visible. The loop fades the breathing voice to settle, and its next draw reports breathing as off. React changes the switch to Breathe and unmounts its effect even though the user never turned it off. Focus and the subsequent rise flip the switch back.
- evidence: read
- severity: low
- fix:
- size: function
- cause: temporary focus fade doubles as user playback state
- confidence: sure

## Focus can raise a card after the pointer has left it
- where: site/src/live/guides/react-stage.tsx:196 (Card onPointerLeave)
- scenario: Hover a card, switch keyboard focus away from the window, then move the pointer off the card while the page still receives pointer events. The leave handler skips the already-fading hover voice because blur began settling it. When focus returns, the loop rises that same voice without checking the hit area, so the card can stay raised with the pointer elsewhere.
- evidence: read
- severity: low
- fix: site/src/live/loop.ts, site/src/live/settle.ts
- size: function
- cause: settling can restore a hover after a real leave
- confidence: sure

## The scrubbing guide does not redraw when the debug panel moves its clock while paused
- where: site/src/live/guides/scrubbing.ts:116 (d.frame callback)
- scenario: Pause the live stage during a hop and use the panel to seek back or step forward. The guide updates neither the dots nor their projected ghosts or the slider because only its own input and its playback loop call draw. A panel step can also advance the retained history boundary while the slider still shows the old bounds.
- evidence: read
- severity: medium
- fix: site/src/live/guides/redraw.ts
- size: function
- cause: drawing has no external seek subscription
- confidence: sure

## Files read

site/src/live/guides/frame-loop.ts
site/src/live/guides/in-order.ts
site/src/live/guides/react-stage.tsx
site/src/live/guides/react.ts
site/src/live/guides/redraw.ts
site/src/live/guides/scrubbing.ts

<!-- done: 6 findings, files read: 6 -->
