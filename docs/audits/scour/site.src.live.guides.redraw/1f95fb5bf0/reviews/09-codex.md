## Refocusing after a tab suspends frames can finish the trip instead of resuming it
- where: site/src/live/guides/frame-loop.ts:199 (focus)
- scenario: Switch tabs midway through a trip and stay away longer than a trip. If the browser suspends animation frames before the blur settle completes, `resting` is still true on focus. The focus handler rises the voice and clears the settle without rebasing. The next ticker sync then charges the entire time away and can end the trip. Focus should resume from the last played pose after that gap.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: The fast focus path assumes the settle kept receiving frames.
- confidence: sure

## The inline scrubber queues seeks and snaps back while the panel holds the mix
- where: site/src/live/guides/in-order.ts:193 (onInput)
- scenario: Pause this mix in the debug panel, then drag the guide's own time slider and release it. The debugger defers each `m.seek` until its hold is freed, so the report stays at the old time. After release the next draw can put the thumb back at that old time, and freeing the panel later plays the queued drag seeks. The inline scrubber should either seek the held mix immediately or be unavailable while the panel owns the clock.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: The inline scrubber sends ordinary mix seeks during an active debug hold.
- confidence: sure

## Loading data after a panel seek can create a badge appearance that history cannot replay
- where: site/src/live/guides/in-order.ts:142 (onLoad)
- scenario: Click Data loaded, hold the mix in the panel, and seek to before that click. The button becomes available again. Click it there. The direct announcement mutates the mix immediately, but the held transport suppresses its tape entry while the original click is still ahead. The new announcement can trigger the badge on a panel step, then disappear on a seek and replay, which still knows only about the original click.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: The control writes directly to a transport whose tape is muted behind its live edge.
- confidence: sure

## Pausing in the middle of a simulated hide visibly advances the trip
- where: site/src/live/guides/frame-loop.ts:161 (stopped)
- scenario: Select Catch up, hide during a trip, and press the page's Pause before the hide timer expires. The bar jumps to the current pose while the display still says hidden and the ticker frame counter stays unchanged. The guide promises that Hide stops frames and that the catch-up appears on return. Accounting for the elapsed part of the hide should leave the displayed pose frozen during the hide.
- evidence: read
- severity: low
- fix:
- size: line
- cause: The hidden pause path paints the clock sample it takes for later playback.
- confidence: sure

## Stopping breathing after a panel seek can be lost from the recorded run
- where: site/src/live/guides/react-stage.tsx:256 (Breathe)
- scenario: Leave the breathing voice running, use the debug panel to seek past a card lift to a point before that lift, and click Stop breathing with the panel still holding the mix. The cleanup fades the voice immediately, but the debugger suppresses recording while the lift is still ahead. Seek away and back and the stop is missing from the tape, so the switch and breathing can return to their active state at the time where the user stopped them.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: Effect cleanup fades voices directly while a debug hold can mute tape writes.
- confidence: sure

## Files read

site/src/live/guides/frame-loop.ts
site/src/live/guides/in-order.ts
site/src/live/guides/react-stage.tsx
site/src/live/guides/react.ts
site/src/live/guides/redraw.ts

<!-- done: 5 findings, files read: 5 -->
