## The React commits counter counts components instead of commits
- where: site/src/live/guides/react-stage.tsx:256 (useRendered)
- scenario: Mount the demo. The provider, four cards, and breathing switch each increment the readout for the same React tree commit. Subsequent commits that update more than one of these components also count multiple times, overstating React commits in the comparison with drawn frames.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: per-component effects report a tree-wide metric
- confidence: sure

## A restored hover can be edited before a deferred breathing action reaches its execution position
- where: site/src/live/guides/react-stage.tsx:238 (BreatheSwitch)
- scenario: Hold the mix and click the switch, then seek to another recorded position before releasing it. The switch reconciles hover against the pre-seek position immediately, outside its deferred call. The call can then branch the tape at the release position with a restored raise that no longer matches the pointer.
- evidence: read
- severity: low
- fix:
- size: function
- cause: hover reconciliation sits outside the recorded action
- confidence: likely

## A blur-settle frame draws twice but increments the frame readout once
- where: site/src/live/guides/frame-loop.ts:140 (mix wake listener)
- scenario: Switch away midway through a trip. On each falling-gain frame, `rest.at(t)` writes the gain before `m.sync(t)`. The gain write wakes the mix synchronously, and because `away` is true the wake listener probes and paints the old mix time. The ticker then syncs and paints again in `after`, which alone increments the readout. The example should paint the synced pose once per ticker frame.
- evidence: read
- severity: low
- fix:
- size: function
- cause: wake paint runs inside the ticker's settle and sync sequence
- confidence: sure

## Leaving the canvas cuts recorded future that pointer movement preserves
- where: site/src/live/guides/three.ts:165 (leave)
- scenario: Record a glow followed by a fade, then seek back to where the glow is active and a later edit is still on the tape. Move across the canvas and out of it while the mix is at that position. Movement respects `hasFuture(show)`, but leaving makes a recorded fade call that can cut the future. Both pointer paths should preserve the future while it is being replayed.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: pointer leave bypasses the hover replay guard
- confidence: sure

## An animated mesh can stay glowing after it moves away from a stationary pointer
- where: site/src/live/guides/three.ts:141 (hover)
- scenario: Hover near the top edge of a bobbing mesh and stop moving the pointer. When the mesh bobs down, the pointer is still inside the canvas but now misses the mesh. The old mesh stays lit indefinitely because drawing updates its transform without reevaluating hover. A different mesh moving under a still pointer likewise does not get a glow.
- evidence: read
- severity: medium
- fix: site/src/live/guides/three-render.ts
- size: design
- cause: hover raycasts run only on input and focus events
- confidence: sure

## Unmounting the Three demo destroys the page's previous panel offer
- where: site/src/live/guides/three.ts:214 (panel offer registration)
- scenario: A host page registers its own panel pick, outline, or screen function and mounts this guide. The guide replaces the page-wide offer, including fields it does not provide, and its cleanup installs an empty offer. The host's panel functions are still gone after the guide is removed.
- evidence: read
- severity: low
- fix:
- size: function
- cause: global offer replacement has no restoration
- confidence: sure

## The Three demo's spin never settles before focus stops the scene
- where: site/src/live/guides/three.ts:253 (demo frame registration)
- scenario: Switch focus away while the shapes are spinning. The bob and field settle for 400 ms, but the rotation mix keeps turning at full speed for that interval and then freezes at an arbitrary angle when the shared loop stops. The demo's focus settle is supposed to bring its animated mixes to rest before stopping.
- evidence: read
- severity: low
- fix:
- size: design
- cause: the rotation mix is excluded from focus settling
- confidence: sure

## Files read

site/src/live/guides/frame-loop.ts
site/src/live/guides/react-stage.tsx
site/src/live/guides/react.ts
site/src/live/guides/three-fit.ts
site/src/live/guides/three-render.ts
site/src/live/guides/three.ts

<!-- done: 7 findings, files read: 6 -->
