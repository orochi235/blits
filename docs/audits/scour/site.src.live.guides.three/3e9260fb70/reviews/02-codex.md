## Ending a scrub at its original value can leave the demo's clock held
- where: site/src/live/guides/in-order.ts:190 (demo scrub handlers)
- scenario: Drag the time slider backward, return it to the value it had when the drag started, and release without moving focus. The intermediate input sets held, but a drag with no net value change can end without a change event. The animation stays at the scrubbed time until the slider loses focus. Releasing the pointer should clear the hold and rebase the clock even when the value returns to its starting point.
- evidence: read
- severity: medium
- size: function
- cause: release tied to value commitment instead of pointer release
- confidence: likely

## The React switch falls out of sync when playback replays a breathing toggle
- where: site/src/live/guides/react-stage.tsx:271 (BreatheSwitch)
- scenario: Let the cards breathe, click Stop breathing, and seek to an earlier frame while the breath was active. The seek restores the Stop breathing label. Resume and play through the recorded stop. The transport replays the fade during sync without emitting a seek notification, so the cards stop breathing while the label still says Stop breathing. The next click toggles the stale state and does not restart breathing.
- evidence: read
- severity: medium
- size: design
- cause: switch mirrors explicit seeks but ignores recorded changes replayed during sync
- confidence: sure

## A hovered React card can stay raised throughout focus loss
- where: site/src/live/guides/react-stage.tsx:92 (StageProvider settle adapter)
- scenario: Hover a card until it is raised, then switch windows with the keyboard without moving the pointer. The browser can retain the card's CSS hover state without firing pointerleave. The frame callback then leaves its raise alone, and the settle adapter excludes it, so the guide stops with the card still raised instead of fading its voices to rest on focus loss as CLAUDE.md requires.
- evidence: read
- severity: low
- size: function
- cause: hover voices excluded from settle without a blur handler
- confidence: likely

## A stationary pointer at a card's lower edge can repeatedly trigger raises and fades
- where: site/src/live/guides/react-stage.tsx:193 (Card pointer handlers)
- scenario: Move the pointer just inside the bottom edge of a resting card and hold it still. The raise translates the hit target up by 6 px while scaling it by only 3%, so the lower edge moves out from under the pointer. Hover clears and fades the raise, returning the hit target under the pointer and starting the cycle again. The card should settle to a stable hover pose while the pointer remains in its original hit area.
- evidence: read
- severity: medium
- size: function
- cause: animated button doubles as its own hover hit target
- confidence: likely

## Switching windows after a panel rewind can discard the recorded future
- where: site/src/live/guides/three.ts:276 (demo focus settle setup)
- scenario: Seek backward to a point before a recorded hover, resume the clock, and switch windows before playback reaches that hover. The blur settle fades the live bob, spin, and wave voices. Those host writes fork the tape, discarding the pending hover even though the user only changed focus. The React guide's focus settle can similarly discard a recorded card click after rewinding into an active breath. CLAUDE.md calls for preserving the tape ahead when demos seek back.
- evidence: read
- severity: medium
- fix: site/src/live/guides/react-stage.tsx
- size: function
- cause: focus settle issues recorded fades while calls remain ahead
- confidence: sure

## Files read

site/src/live/guides/in-order.ts
site/src/live/guides/react-stage.tsx
site/src/live/guides/react.ts
site/src/live/guides/redraw.ts
site/src/live/guides/three-fit.ts
site/src/live/guides/three-render.ts
site/src/live/guides/three.ts

<!-- done: 5 findings, files read: 7 -->
