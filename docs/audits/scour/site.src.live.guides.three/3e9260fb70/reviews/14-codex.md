## React counts component effects as separate commits
- where: site/src/live/guides/react-stage.tsx:256 (useRendered)
- scenario: Mount the demo → the provider, four cards and breathing switch each increment the displayed React commits counter for the same initial commit. A commit that updates several cards also increments the counter once per card.
- evidence: read
- severity: medium
- fix: site/src/live/guides/react.ts
- size: design
- cause: per-component commit accounting
- confidence: sure

## React guide bypasses demo input registration
- where: site/src/live/guides/react-stage.tsx:184 (Card)
- scenario: Hover or click a card, or click the breathing switch → JSX handlers invoke mix actions outside the demo input registration path. CLAUDE.md requires demo input to come through d.on.
- evidence: read
- severity: medium
- fix: site/src/live/guides/react.ts
- size: design
- cause: direct React event handling
- confidence: sure

## A breathing edit made during a rewound debugger hold is lost on replay
- where: site/src/live/guides/react-stage.tsx:240 (BreatheSwitch)
- scenario: Record a lift, hold and seek to before the lift, click Stop breathing, then free the hold → the callback fades breathing at release, but the hold still suppresses recording while the lift lies ahead. Seek back and play through the release point again and the breathing stop is absent from the tape, despite the guide presenting the switch as a recorded edit.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: deferred callback executes before the debugger's tape guard is removed
- confidence: sure

## Blurring an asleep ticker leaves a later panel seek at full gain
- where: site/src/live/guides/frame-loop.ts:205 (blur)
- scenario: Let a trip finish and the ticker fall asleep, switch focus away, then seek back into the trip through the debugger while the page remains unfocused → the seek paints the bar at full trip displacement because blur skipped settling on an inert mix. The demo should be at rest after focus loss even when a seek restores a voice.
- evidence: read
- severity: low
- fix:
- size: function
- cause: idle blur stops frames without lowering mix gain
- confidence: sure

## A stationary pointer can leave a moving mesh glowing after it moves away
- where: site/src/live/guides/three.ts:160 (point)
- scenario: Park the pointer just inside a bobbing or rotating part's silhouette → as the mesh moves away from that pixel the old glow stays active. A part that subsequently moves under the pointer also stays unlit until another pointer event.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: hover hit testing only runs on input and focus events
- confidence: sure

## Leaving the Three canvas can erase the future after a panel seek
- where: site/src/live/guides/three.ts:165 (leave)
- scenario: Glow a mesh, leave it and record more scene edits, then seek back to the active glow without keeping a debugger hold. Move the pointer out of the canvas before playback reaches the recorded leave → pointermove preserves the recorded future through hasFuture, but pointerleave records a fade and branches the tape, discarding those later edits.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: pointerleave bypasses the hover history guard
- confidence: sure

## The Three guide forgets a pointer that stays over a mesh through blur
- where: site/src/live/guides/three.ts:175 (blur and focus handlers)
- scenario: Pause the scene, hover a mesh, switch windows by keyboard and switch back without moving the pointer → blur clears the stored coordinates and starts fading the glow, so focus cannot restore the glow under the stationary pointer. The focus handler's elementFromPoint check is unreachable because point also ignores events while blurred.
- evidence: read
- severity: low
- fix:
- size: function
- cause: blur destroys coordinates needed by focus
- confidence: sure

## Files read

site/src/live/guides/frame-loop.ts
site/src/live/guides/react-stage.tsx
site/src/live/guides/react.ts
site/src/live/guides/three-fit.ts
site/src/live/guides/three-render.ts
site/src/live/guides/three.ts

<!-- done: 7 findings, files read: 6 -->
