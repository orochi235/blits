## Stopping the debugging demo leaves its lamps and controls in the root
- where: site/src/live/guides/debugging.ts:59 (demo setup)
- scenario: Run the guide, call its returned stop function, and start it again on the same root → the first rig remains alongside the new one, with dead buttons and stale lamp poses. The demo's stop function should remove the rig it appended.
- evidence: read
- severity: low
- fix:
- size: line
- cause: missing DOM teardown
- confidence: sure

## Panel seeks leave the paused debugging guide showing its old pose
- where: site/src/live/guides/debugging.ts:146 (demo frame)
- scenario: Pause the live stage with its Pause button, then seek the lamp mix backward in the panel → the mix seeks but no frame updates the lamp styles or voice table. The controls and drawing should reflect the sought state while the stage stays paused.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: drawing is only subscribed to the playback loop
- confidence: sure

## Stopping the frame-loop demo leaves an interactive copy in the root
- where: site/src/live/guides/frame-loop.ts:209 (run cleanup)
- scenario: Start the demo, stop it, then restart on the same root → the old bar and buttons remain, and clicking the old Hide button can create a fresh timeout after teardown. Stop should remove the demo DOM and disable its old callbacks.
- evidence: read
- severity: low
- fix:
- size: function
- cause: missing DOM and control listener teardown
- confidence: sure

## A mix wake can restart the ticker while the demo is hidden or paused
- where: site/src/live/guides/frame-loop.ts:83 (ticker registration)
- scenario: Press Hide during a trip, then resume a paused debug-panel hold → the hold publishes a mix wake and restarts the ticker despite the hidden flag. It syncs and draws during the interval that Pick up should omit. The same wake bypasses the page Pause button.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: unguarded ticker wake subscription
- confidence: sure

## The report scrubber discards its requested position while the panel holds the mix
- where: site/src/live/guides/in-order.ts:182 (onInput)
- scenario: Let the report finish, pause its mix in the debug panel, then drag the inline Time slider backward → the panel hold defers the direct seek, and refresh immediately resets the slider to the old position. The requested seek can then play unexpectedly on releasing the panel hold. The inline slider should either go through the active hold or be unavailable while that hold owns seeking.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: deferred seek treated as synchronous
- confidence: sure

## The React demo leaves hovered voices out of its focus-loss settle
- where: site/src/live/guides/react-stage.tsx:92 (StageProvider)
- scenario: Hover a card until it is raised and switch windows with the keyboard while the pointer stays on that card → the focus-loss settle fades breathing and lifts but skips the card's raise. The demo can stop with that card still raised. CLAUDE.md calls for the demo's voices to settle to rest on focus loss.
- evidence: read
- severity: low
- fix:
- size: function
- cause: hover voices filtered out of the settle
- confidence: sure

## Raising a card moves its hover hit area out from under the pointer
- where: site/src/live/guides/react-stage.tsx:193 (Card)
- scenario: Stop breathing and move the mouse just inside the bottom edge of a card, then hold it still → the hover patch moves the button up enough that the pointer no longer matches :hover, and the frame observer fades the raise it just started. The card can pulse or lose its raised pose even though the pointer never left its original position.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: hover hit testing on the animated element
- confidence: likely

## Files read

site/src/live/guides/debugging.ts
site/src/live/guides/frame-loop.ts
site/src/live/guides/in-order.ts
site/src/live/guides/react-stage.tsx
site/src/live/guides/react.ts
site/src/live/guides/redraw.ts

<!-- done: 7 findings, files read: 6 -->
