## The frame ticker can start while the demo is already paused
- where: site/src/live/guides/frame-loop.ts:68 (run)
- scenario: Start or restart the demo while the Live figure is paused or the window is unfocused → adding the mix queues a frame before either condition is checked, and the frame synchronizes the paused mix. A demo initialized in that state should wait without advancing the clock.
- evidence: read
- severity: low
- fix:
- size: function
- cause: unconditional ticker registration schedules an initial frame
- confidence: sure

## The simulated hide can finish with the readout still showing hidden
- where: site/src/live/guides/frame-loop.ts:109 (run)
- scenario: Click Hide and then pause or blur before 1.5 seconds elapse → the timeout clears its handle but skips the frame that would update the status, so the readout still says hidden after the interval has ended. It should show paused.
- evidence: read
- severity: low
- fix:
- size: line
- cause: timeout leaves status transitions to a frame it may skip
- confidence: sure

## Data loaded stays disabled when the loaded event has been rewound
- where: site/src/live/guides/in-order.ts:130 (demo setup)
- scenario: Click Data loaded, then seek in the debug panel to before the announcement → tape playback rewinds the animation but the DOM button stays disabled, so the user cannot announce the event from the earlier state.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: button state is latched outside the mix history
- confidence: sure

## The ordered demo keeps a separate frame-time origin
- where: site/src/live/guides/in-order.ts:150 (demo frame)
- scenario: Start the demo → it caches the first RAF timestamp and translates every later timestamp through it, contrary to the repository rule that the mix owns the demo clock and receives sync(now).
- evidence: read
- severity: low
- fix:
- size: function
- cause: synthetic zero sync coupled to a locally stored time origin
- confidence: sure

## Physics walls and tidy positions keep the original canvas width
- where: site/src/live/guides/physics.ts:43 (demo setup)
- scenario: Start the demo in a wide window and narrow it while it remains visible → drawing uses the new width, but boxes can still travel or tidy offscreen up to the old right wall. Widening leaves an invisible wall inside the enlarged canvas.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: simulation layout is sampled once while drawing resizes
- confidence: sure

## Tidy packs boxes into overlapping poses on narrow screens
- where: site/src/live/guides/physics.ts:76 (demo setup)
- scenario: Click Tidy with a 300 px canvas → the 24 px boxes are spaced about 23 px apart and overlap. The crossfade places them in overlapping poses and releases those overlaps back into the solver.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: fixed twelve-box row lacks a minimum spacing or wrap
- confidence: sure

## Debug-panel changes can restart the ticker while the demo is hidden or paused
- where: site/src/live/guides/frame-loop.ts:68 (run)
- scenario: Pause the figure or click Hide during a trip, then change the mix rate using the debug panel → the registered ticker wake callback schedules another frame despite the stop. That can draw and advance the clock before the user resumes or the hidden interval ends.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: ticker subscription can wake independently of the demo's pause state
- confidence: sure

## The physics controls accept clicks before the simulation can act
- where: site/src/live/guides/physics.ts:41 (demo setup)
- scenario: On a slow first visit, click Tidy while Rapier's WASM initialization is pending → the enabled button has no listener yet, and the requested tidy action is lost. If initialization rejects, the promise rejection is unhandled and the same enabled control remains permanently inert.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: controls are exposed before asynchronous initialization succeeds
- confidence: sure

## Seeking to an earlier lift shows the card as resting
- where: site/src/live/guides/react-stage.tsx:118 (Card)
- scenario: Click a card, let its lift finish, click it again, then seek to the middle of the first lift → the mix draws the first lift, but the label reads only the second handle and displays resting.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: one latest handle stands in for all lift voices in history
- confidence: sure

## The initial breathing fade can be skipped on a page that has been open
- where: site/src/live/guides/react-stage.tsx:163 (Breathe)
- scenario: Scroll the React demo into view more than 400 ms after page startup and let the breathing effect cue before the first RAF sync → the cue starts at zero, then the first timestamp advances it beyond the entire fade-in. It should fade in when this demo starts.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: the provider exposes its mix before synchronizing it
- confidence: sure

## A new onFrame callback can leave a card stuck with its old lift label
- where: site/src/live/guides/react-stage.tsx:70 (StageProvider)
- scenario: A caller re-renders the exported Demo with a new onFrame callback during a lift → the provider closes the old mix and creates a new one, but the Card still polls its old handle. Its label can remain lifted as the old clock no longer advances, while the new mix draws the card without the lift.
- evidence: read
- severity: low
- fix:
- size: function
- cause: callback identity recreates the clock while child refs survive
- confidence: sure

## The glow stays on a mesh after it moves away from a stationary pointer
- where: site/src/live/guides/three.ts:160 (point)
- scenario: Park the pointer near the edge of a bobbing or spinning mesh and leave it still while the mesh moves out from under it → the original mesh remains glowing and the cursor still indicates a hit until another pointer event.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: hover hit testing runs only on pointer movement
- confidence: sure

## Moving the WebGL demo between displays leaves the renderer at the old pixel ratio
- where: site/src/live/guides/three.ts:258 (demo frame)
- scenario: Move the window from a 1× display to a 2× display without reloading → the resize check expects a 2× buffer but setSize still uses the cached 1× ratio. Every frame takes the resize path and the demo remains at 1× resolution.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: buffer comparison uses live DPR while renderer uses initial DPR
- confidence: sure

## The Three.js setup leaves a blank canvas when WebGL is unavailable
- where: site/src/live/guides/three.ts:99 (demo setup)
- scenario: Open the guide with WebGL context creation disabled or unavailable → WebGLRenderer throws after the canvas is appended and before cleanup is registered. The guide's Live effect errors rather than showing an unavailable state or cleaning up the canvas.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: fallible renderer creation follows an unguarded DOM mutation
- confidence: sure

## Physics history omits the input that controls the tidy crossfade
- where: site/src/live/guides/physics.ts:51 (demo setup)
- scenario: Let boxes fall, click Tidy, then seek in the panel to before the click → the physics driver can restore its world, but probing the two pose contributions uses the current tidy signal where it needs the earlier input. The same past time can draw different box poses depending on the latest toggle, and the button still reflects that latest toggle.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: input history is disabled and the toggle lives outside the tape
- confidence: sure

## Files read

site/src/live/guides/frame-loop.ts
site/src/live/guides/in-order.ts
site/src/live/guides/physics.ts
site/src/live/guides/react-stage.tsx
site/src/live/guides/react.ts
site/src/live/guides/three.ts

<!-- done: 15 findings, files read: 6 -->
