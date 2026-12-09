## The breathing switch falls out of step when playback replays a recorded toggle
- where: site/src/live/guides/react-stage.tsx:271 (BreatheSwitch)
- scenario: Stop breathing, seek back to when breathing was active, then resume normally. The next playback of the recorded fade stops the motion, but the switch still says “Stop breathing” and the next click only changes the label. The switch should show “Breathe” as soon as the replayed fade starts.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: the switch observes explicit seeks but not tape calls replayed by sync
- confidence: sure

## A pointer leave can erase recorded Three.js demo history after a rewind
- where: site/src/live/guides/three.ts:170 (leave)
- scenario: Hover a shape, leave it, and later hover another shape. Pause the demo, use the panel to seek back to the first active glow, and release the debugger hold while the demo stays paused. Scroll the canvas under and then past a stationary pointer to deliver a pointer leave without a pointermove. The leave clears the seek guard and fades the restored voice, cutting off the recorded future. Clearing the pointer should preserve the recorded changes ahead.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: leave bypasses the guard on writes to rewound hover voices
- confidence: sure

## The React demo goes to sleep before replaying a recorded breathing restart
- where: site/src/live/guides/react-stage.tsx:104 (StageProvider)
- scenario: Stop breathing, let its fade finish, leave a gap, then start it again. Seek into the gap with the panel and resume. With no hover or lift, the mix reports inert and the provider's loop goes to sleep before reaching the recorded restart. Breathing should restart at its recorded time without requiring a pointer or keyboard event to wake the loop.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: the loop's sleep decision ignores pending tape calls
- confidence: sure

## Blurring a rewound demo can overwrite its recorded future with focus-settling fades
- where: site/src/live/guides/three.ts:276 (demo frame registration)
- scenario: Seek backward in the Three.js demo, release the debug hold with later calls still on the tape, and switch windows before playback reaches those calls. The focus settle fades the live bob, spin and wave, branching off the tape and discarding the recorded calls ahead. The React demo supplies the same focus-settling callback for its breathing and lift voices. Both should preserve the recorded future while rewound.
- evidence: read
- severity: medium
- fix: site/src/live/guides/react-stage.tsx
- size: function
- cause: unconditional focus settling can write fades behind the live edge
- confidence: sure

## A queued redraw can re-enable Data loaded before its announcement lands
- where: site/src/live/guides/in-order.ts:162 (draw)
- scenario: Pause the demo, scrub to before the data loads, and click Data loaded before the redraw queued by the seek runs. The click disables the button but the redraw only probes, so the anchored shine is still pending and the draw re-enables the button. A second click records another announcement even though the first one has already been accepted. The control should stay disabled until a seek actually removes the announcement.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: the button uses the anchor's pending state as a proxy for whether the host announced the mark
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
