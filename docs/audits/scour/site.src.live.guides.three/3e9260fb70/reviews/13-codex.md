## Two breathing toggles during a debugger hold collapse into one
- where: site/src/live/guides/react-stage.tsx:237 (BreatheSwitch)
- scenario: With breathing on, hold the mix in the panel and click Stop breathing twice. Both clicks capture the same running state before their calls are deferred. On release both callbacks stop the voice, so two toggles leave breathing off. Likewise, a toggle queued before a panel seek can apply the wrong action for the position where it is released.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: toggle direction captured before deferred execution
- confidence: sure

## The React commit counter increments separately for each component in a single commit
- where: site/src/live/guides/react-stage.tsx:256 (useRendered)
- scenario: Mount the guide. The provider, four cards, and breathing switch each run a counting effect in the same mount commit, so the readout labeled React commits jumps by six for that commit. The per-component ref only deduplicates repeats of that component's effect under Strict Mode.
- evidence: read
- severity: low
- fix:
- size: function
- cause: per-component effects counted as root commits
- confidence: sure

## A pointer leave during blur can branch the React demo's recorded future
- where: site/src/live/guides/react-stage.tsx:110 (StageProvider.reconcileHover)
- scenario: Record entering and then leaving a card, seek back into its raise, blur the window, and deliver pointer leave while unfocused. The focus check only blocks enters, so the leave fades the restored raise and branches the tape even though the focus settle is supposed to leave the recorded calls intact.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: unfocused leave writes to the tape
- confidence: sure

## A mesh keeps glowing after it moves out from under a stationary pointer
- where: site/src/live/guides/three.ts:159 (point)
- scenario: Point just inside the silhouette of a bobbing or spinning mesh and hold the mouse still. It keeps glowing after the silhouette moves clear of the pointer. A mesh that moves under the pointer also fails to light up. Pointer leave only fires at the canvas boundary, and the draw updates the moving geometry without rechecking the saved pointer.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: intersection refreshed only on pointer and focus events
- confidence: sure

## Leaving the Three canvas can erase future calls that moving within it preserves
- where: site/src/live/guides/three.ts:165 (leave)
- scenario: Record a hover glow and a later leave, then seek back to when the glow was live. Moving the pointer across empty space inside the canvas preserves the later recorded calls because hover checks for a future. Crossing the canvas boundary instead invokes a recorded fade and cuts that same future.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: canvas leave bypasses the future guard
- confidence: sure

## A stationary pointer cannot restore its mesh glow when the window regains focus
- where: site/src/live/guides/three.ts:175 (blur and focus handlers)
- scenario: Glow a mesh near its center, switch windows, then switch back with the mouse still over the mesh. Blur deletes the saved pointer. Focus then has no coordinates to test, so the mesh stays unlit until the mouse moves.
- evidence: read
- severity: low
- fix:
- size: function
- cause: blur discards the coordinates needed on focus
- confidence: sure

## Files read
site/src/live/guides/frame-loop.ts
site/src/live/guides/react-stage.tsx
site/src/live/guides/react.ts
site/src/live/guides/three-fit.ts
site/src/live/guides/three-render.ts
site/src/live/guides/three.ts

<!-- done: 6 findings, files read: 6 -->
