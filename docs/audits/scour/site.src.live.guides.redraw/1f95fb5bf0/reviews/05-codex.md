## Focus recovery can cancel a recorded fade restored by a seek
- where: site/src/live/guides/frame-loop.ts:180 (going)
- scenario: Blur and refocus partway through a trip, then blur again before the trip ends. While the second settle is stopped, use the watched mix to seek back into the first blur fade. Refocusing rises the trip using the second settle's saved handle, which now points to the first fade. That host write can replace the recorded future, including the original rise. Focus recovery should discard the interrupted settle when a seek restores another point in the tape.
- evidence: read
- severity: medium
- size: function
- cause: settle handles survive a seek into a different fade
- confidence: likely

## Data loaded cuts off the slider's future even when the panel preserves the tape
- where: site/src/live/guides/in-order.ts:145 (onLoad)
- scenario: Press Data loaded, let the shine finish, then use a debug hold to seek before the announcement. Press Data loaded again while the hold is still active. The slider immediately drops its forward range, but the hold suppresses recording the new announcement while the old call is ahead. The old announcement is still on the tape and can replay. The demo should keep its range until it actually creates a new branch.
- evidence: read
- severity: low
- size: function
- cause: unconditional range reset assumes announce always branches
- confidence: sure

## Seeking before a hover can leave the card flat under a stationary pointer
- where: site/src/live/guides/react-stage.tsx:115 (reconcileHover)
- scenario: Hover a card, then use the watched mix to seek before that hover while the pointer stays on the card. Click the card to start a lift and branch the tape. The restored mix lacks a raise and reconciliation skips the hovered card, so once the lift ends the card rests under the pointer until it is exited and entered again. The new branch should reflect the current hover.
- evidence: read
- severity: low
- size: function
- cause: hover reconciliation removes stale raises but never restores missing ones
- confidence: sure

## Seeking into a focus fade switches off the breathing control
- where: site/src/live/guides/react-stage.tsx:280 (BreatheSwitch)
- scenario: Leave breathing enabled, blur the window, and then refocus. Seek back into the recorded blur fade. The switch changes to Breathe and unmounts its component, although the user never stopped breathing. Playing the same recorded interval with the window focused also changes the switch. The control should reflect the recorded user toggle through a temporary focus fade.
- evidence: read
- severity: medium
- size: design
- cause: breathing state conflates focus fades with user stops
- confidence: sure

## Files read

site/src/live/guides/frame-loop.ts
site/src/live/guides/in-order.ts
site/src/live/guides/react-stage.tsx
site/src/live/guides/react.ts
site/src/live/guides/redraw.ts

<!-- done: 4 findings, files read: 5 -->
