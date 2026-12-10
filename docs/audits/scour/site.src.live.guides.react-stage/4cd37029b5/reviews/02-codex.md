## The frame-loop demo keeps showing the old pose when the panel seeks while the demo is paused
- where: site/src/live/guides/frame-loop.ts:111 (ticker after callback)
- scenario: Let the trip move away from the left edge, press the live demo's Pause button, then seek to the beginning of the trip in the debug panel → the bar stays at the paused position until playback resumes. A seek should show the historical pose immediately.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: painting depends entirely on a ticker that stops while held
- confidence: sure

## Selecting Catch up while hidden and paused loses the preceding playing interval
- where: site/src/live/guides/frame-loop.ts:156 (stopped)
- scenario: Leave Pick up selected, hide the trip, press Pause while hidden, select Catch up, and let the hide expire before pressing Play → the portion before Pause is lost. If instead you press Play before the hide expires, only the portion after Play is counted. In both cases Catch up should count the time the trip was playing before Pause, as the demo's comment promises.
- evidence: read
- severity: low
- fix:
- size: function
- cause: the pause boundary is recorded only under the currently selected return mode
- confidence: sure

## Catch up advances the mix without moving the paused bar
- where: site/src/live/guides/frame-loop.ts:157 (stopped)
- scenario: Select Catch up, hide mid-trip, wait, and pause before the timeout → stopped syncs the mix to the pause boundary but leaves the bar at its pre-hide pose. If the timeout expires with the demo still paused, it updates only the status, so the caught-up pose first appears after Play. The paused pose should reflect the time the trip played before Pause.
- evidence: read
- severity: low
- fix:
- size: function
- cause: hidden pause sync has no corresponding pose draw
- confidence: sure

## Blurring the frame-loop demo after a rewind can discard a recorded trip
- where: site/src/live/guides/frame-loop.ts:187 (blur)
- scenario: Record two trips, rewind in the panel into the first trip, free the panel hold, and switch focus away before playback reaches the second cue → the blur fade writes to the rewound mix and starts a new tape branch. The second cue no longer replays when focus returns. Focus loss should preserve the recorded future.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: blur settles a rewound mix without checking for future tape calls
- confidence: sure

## The scrubbing demo ignores panel seeks while its clock is paused
- where: site/src/live/guides/scrubbing.ts:116 (demo frame registration)
- scenario: Pause the demo and seek back in the debug panel → the dots, projected ghosts, time label, and slider stay at the old time. The same stale view occurs if the slider is holding the clock after a keyboard edit. The view should reflect the mix's restored time without resuming the clock.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: no redraw subscribes to external seeks
- confidence: sure

## A panel rewind collapses the scrubbing demo's forward range on the next frame
- where: site/src/live/guides/scrubbing.ts:121 (animation callback)
- scenario: Let the demo run several seconds and cue a hop, then use the panel to seek to before the hop and free it. On the next live frame the slider max drops to the rewound position, so dragging right cannot cross the recorded hop. A rewind should retain the recorded right edge, as the local slider does while held.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the frame overwrites the range's right edge with the current playhead
- confidence: sure

## A second touch can release an in-order scrub while the first finger is still dragging
- where: site/src/live/guides/in-order.ts:195 (scrubber pointer handlers)
- scenario: Drag the range with one finger and, while still holding it, touch and lift a second finger on the range. Both touch pointerdowns have button 0, so the second overwrites the tracked pointer. Lifting it calls onRelease and the clock resumes even though the first finger is still dragging. The pointer that began the scrub should control its release.
- evidence: read
- severity: low
- fix:
- size: line
- cause: pointerdown replaces the active pointer without checking ownership
- confidence: sure

## A card can rise again after the pointer leaves it during a blur settle
- where: site/src/live/guides/react-stage.tsx:196 (Card onPointerLeave)
- scenario: Hover a card, switch away with the keyboard, and move the pointer out of the card while the window is unfocused and delivers the pointer leave. The blur settle has already faded that hover, so the leave handler skips it. Returning focus lets the settle rise the saved hover handle, raising the card under an absent pointer until another input reconciles it. A real leave should survive focus restoration.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: a focus-settle fade is indistinguishable from a pointer-leave fade
- confidence: likely

## Files read

site/src/live/guides/frame-loop.ts
site/src/live/guides/in-order.ts
site/src/live/guides/react-stage.tsx
site/src/live/guides/react.ts
site/src/live/guides/redraw.ts
site/src/live/guides/scrubbing.ts

<!-- done: 8 findings, files read: 6 -->
