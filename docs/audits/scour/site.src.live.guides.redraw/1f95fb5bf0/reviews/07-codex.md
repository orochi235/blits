## Pausing just after Hide expires can discard Catch up's hidden interval
- where: site/src/live/guides/frame-loop.ts:143 (Hide timeout and stopped)
- scenario: Select Catch up and hide a trip partway through. If the page's Pause runs after the timeout but before its requested animation frame, the timeout has already cleared `hiding` and Pause cancels that frame. `stopped` therefore skips the final catch-up sync, and Play rebases away the whole gap. The trip should count the hidden interval up to the pause, as it does when Pause runs just before the timeout.
- evidence: read
- severity: low
- fix: site/src/live/guides/frame-loop.ts
- size: function
- cause: hidden state cleared before catch-up sync
- confidence: sure

## Data loaded can change a rewound held mix without recording the change
- where: site/src/live/guides/in-order.ts:144 (onLoad)
- scenario: Let the badge shine, then hold and scrub the mix in the debug panel to before the original Data loaded click. Click Data loaded on the demo while the panel still holds the mix. `announce` adds a mark immediately, but the hold suppresses tape writes behind the live edge, leaving the old announcement in the recorded future. The handler still shrinks the local scrub range and disables the button as though it had created a new branch. A new announcement should be applied and recorded consistently with the scrub range, or wait for the hold to end.
- evidence: read
- severity: medium
- fix: site/src/live/guides/in-order.ts
- size: function
- cause: announcement bypasses deferred hold handling
- confidence: sure

## Copying the report can duplicate its revealed text
- where: site/src/live/guides/in-order.ts:53 (typed)
- scenario: After the report has typed in, select across its heading and paragraphs and copy. Both the visible spans and the clipped full-text spans are present in the selection. `aria-hidden` only affects accessibility exposure and the clipping only affects paint, so the accessible copy can duplicate each complete line in the clipboard. The report should copy each line once.
- evidence: read
- severity: low
- fix: site/src/styles/guide-in-order.css
- size: line
- cause: duplicate selectable text
- confidence: likely

## A panel pause lets Cue a trip stack multiple trips on the same bar
- where: site/src/live/guides/frame-loop.ts:125 (ticker after callback and show)
- scenario: Hold the mix in the panel partway through a trip. The stationary trip has a steady weight, so the mix reports inert and the demo displays `asleep` and enables Cue a trip. Clicking can add a second trip while the first remains active, and the button can enable again after the ticker settles at the held time. On release, their `sum()` offsets combine and can take the bar beyond its lane. The button should remain unavailable while a trip is still in progress, even when the ticker is asleep.
- evidence: read
- severity: medium
- fix: site/src/live/guides/frame-loop.ts
- size: function
- cause: clock inactivity used as trip completion
- confidence: sure

## Clicking a still-hovered card after rewinding can lose its hover raise
- where: site/src/live/guides/react-stage.tsx:115 (reconcileHover)
- scenario: Record a card hover, then seek to just before its pointer enter using the panel. With the demo held, move the pointer over the card and use the panel to seek to that same earlier frame again, for example with a keyboard-focused panel control. Leave the pointer over the card, release the panel hold, and click the card before playback reaches the recorded enter. The seek removed the raise, `reconcileHover` skips the still-hovered card, and the click can branch away from the recorded enter. The lift plays, but the card returns to its unraised pose until the pointer leaves and re-enters. The click should preserve the current hover when it branches playback.
- evidence: read
- severity: low
- fix: site/src/live/guides/react-stage.tsx
- size: function
- cause: hover reconciliation only removes stale voices
- confidence: likely

## Files read

site/src/live/guides/frame-loop.ts
site/src/live/guides/in-order.ts
site/src/live/guides/react-stage.tsx
site/src/live/guides/react.ts
site/src/live/guides/redraw.ts

<!-- done: 5 findings, files read: 5 -->
