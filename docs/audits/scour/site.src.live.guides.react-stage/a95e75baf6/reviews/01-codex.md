## A mix wake restarts the ticker during Hide or Pause
- where: site/src/live/guides/frame-loop.ts:83 (run)
- scenario: Click Hide, then seek the mix from the debug panel during the 1.5-second gap. Seeking stirs the mix and its wake signal restarts the ticker before the timeout. The next frame replaces the hidden status and can advance the trip if the panel releases its hold. The same subscription can restart a paused demo. Wakes should respect Hide, Pause, and focus, while allowing an active blur settle to finish.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: unguarded ticker wake subscription
- confidence: sure

## Stopping the frame-loop demo leaves its controls operational
- where: site/src/live/guides/frame-loop.ts:209 (run)
- scenario: Mount into a root and call the returned stop function, as the guide's tests do. The lanes and controls remain until the caller clears the root, and clicking the old Hide button creates a fresh timeout after teardown. Restarting in the same root creates a duplicate set of controls. The stop function should remove the demo's DOM and dispose of its control handlers.
- evidence: read
- severity: low
- fix:
- size: function
- cause: incomplete DOM and event cleanup
- confidence: sure

## Stopping the debugging demo leaves its lamps and controls in the root
- where: site/src/live/guides/debugging.ts:59 (demo setup)
- scenario: Use the shared live-demo runner contract to mount, stop, and mount again in the same root. The first set of lamps and controls stays visible with its listeners disconnected, and another set is appended. Register removal of the wrapper with the other teardown callbacks.
- evidence: read
- severity: low
- fix:
- size: line
- cause: missing wrapper teardown
- confidence: sure

## The debugging guide leaves the lamps and readout stale on a panel seek while paused
- where: site/src/live/guides/debugging.ts:146 (demo setup)
- scenario: Let a hop or idle animation play, press the demo's Pause, and then scrub to an earlier pose in the debug panel. The mix seeks, but the paused demo loop has no frame scheduled and the guide has no seek-triggered paint. The lamps, voice rows, and idle button should reflect the sought state while the demo stays paused.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: painting only from the playback loop
- confidence: sure

## Normal tape playback leaves the breathing switch behind the animation
- where: site/src/live/guides/react-stage.tsx:271 (BreatheSwitch)
- scenario: Stop breathing, seek back to when the cards were breathing, then let playback advance through the recorded stop. An ordinary forward sync replays the fade without calling onSeek. The cards stop breathing, but the switch still says Stop breathing. The switch should follow both normal replay and direct seeks.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: UI state synchronized only on seek
- confidence: sure

## A hovered card stays raised when the React demo settles on blur
- where: site/src/live/guides/react-stage.tsx:92 (StageProvider)
- scenario: Hover a card with a mouse, then switch windows with the keyboard while leaving the pointer over the card. The settle wrapper filters out hover voices and the frame callback leaves the hover voice alone while the card matches :hover. The loop stops with the card still raised. The guide should settle the card along with the other voices when the window loses focus.
- evidence: read
- severity: low
- fix:
- size: function
- cause: hover voices excluded from blur settling
- confidence: sure

## Drawing a React frame can record a hover fade
- where: site/src/live/guides/react-stage.tsx:181 (Card)
- scenario: Rewind to a raised card, move to another card, and cue a lift to branch the tape before the old hover leave plays. The next draw records a fade on the old card from inside the frame callback. The repository requires demo frames to sync, probe, and draw; hover reconciliation needs to run when the relevant input or playback transition occurs.
- evidence: read
- severity: low
- fix:
- size: design
- cause: animation control inside the draw callback
- confidence: sure

## Files read

site/src/live/guides/debugging.ts
site/src/live/guides/frame-loop.ts
site/src/live/guides/in-order.ts
site/src/live/guides/react-stage.tsx
site/src/live/guides/react.ts
site/src/live/guides/redraw.ts

<!-- done: 7 findings, files read: 6 -->
