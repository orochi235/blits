## Grabbing the scrubber thumb leaves playback running until the first input event
- where: site/src/live/guides/in-order.ts:204 (pointerdown handler)
- scenario: While the report is typing, press and hold the slider thumb without moving it. The pointer is registered but held stays false, so the report keeps typing and the thumb moves under the stationary pointer. The drag should hold the position from the initial grab, as the scrubbing guide's slider does.
- evidence: read
- severity: low
- fix:
- size: line
- cause: pointer ownership and the sync hold start in different handlers
- confidence: sure

## Data loaded collapses the scrub range even when the panel preserves the recorded future
- where: site/src/live/guides/in-order.ts:142 (onLoad)
- scenario: Play the report, click Data loaded, then hold its clock in the debug panel and seek to before the click. Click Data loaded again in the demo. With a future call still on the tape, the panel hold suppresses recording the new announcement, so the original future remains available in the panel. The demo nevertheless shrinks its slider maximum to the held time as if it had created a new branch.
- evidence: read
- severity: low
- fix:
- size: function
- cause: the announcement handler resets the live edge without checking whether the tape branched
- confidence: sure

## Restarting breathing during a panel hold can leave two looping breathe voices
- where: site/src/live/guides/react-stage.tsx:253 (Breathe)
- scenario: Stop breathing, wait for the fade to finish, then restart it. Hold the clock in the debug panel, seek into the silent interval before that restart, and click Breathe in the demo. The effect cues a new looping voice immediately, but the panel hold suppresses recording a branch while the old restart is ahead. Free the hold and play through that restart. The tape cues the original voice too, and both keep contributing to the card poses.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: a direct cue during a rewound panel hold leaves the recorded restart intact
- confidence: sure

## Hovering again during a focus settle cancels the settle fade for that card
- where: site/src/live/guides/react-stage.tsx:193 (Card pointer-enter handler)
- scenario: Hover a card, move focus to another window while the demo remains visible, then move the pointer off the card and back over it before the focus settle finishes. The pointer-enter handler rises the voice that the settle is fading. The settle already remembers that voice as faded and stops the loop without fading it again, leaving the card raised while the demo is unfocused.
- evidence: read
- severity: low
- fix:
- size: function
- cause: pointer entry reverses a focus-settle fade while the window is unfocused
- confidence: likely

## A panel seek during a focus settle treats the temporary breathing fade as a user stop
- where: site/src/live/guides/react-stage.tsx:280 (BreatheSwitch)
- scenario: Leave breathing on and move focus away. During the focus settle, use the panel to hold and seek to a frame where the breathing voice is fading. The frame callback preserves the switch during focus settling, but the seek callback changes it to Breathe and unmounts its component. The temporary fade should leave the user's breathing setting enabled.
- evidence: read
- severity: low
- fix:
- size: function
- cause: the seek callback treats focus fades as recorded switch changes
- confidence: sure

## Files read

site/src/live/guides/frame-loop.ts
site/src/live/guides/in-order.ts
site/src/live/guides/react-stage.tsx
site/src/live/guides/react.ts
site/src/live/guides/redraw.ts

<!-- done: 5 findings, files read: 5 -->
