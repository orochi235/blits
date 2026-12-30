## Rate changes can leave the capped and raw sweeps permanently out of phase
- where: site/src/live/guides/frame-loop-grid.ts:111 (rate input handler)
- scenario: At 1×, move the slider to 0.5× just after a raw frame that the 12 fps ticker skipped. Each rate write takes effect at that clock's last sync, so the capped mix applies 0.5× to an extra slice of elapsed wall time. Even on a later frame where both lanes sync to the same timestamp, the capped bar is behind. Repeated changes can accumulate the offset. Capping should change when a pose is sampled while the rate change takes effect at the same instant for all lanes.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: shared rate edits anchored to different last-sync timestamps
- confidence: sure

## A fault toggle made during a panel scrub can disappear
- where: site/src/live/guides/patch-library.ts:186 (fault toggle click handler)
- scenario: Enable one fault during playback, then hold the mix in the panel and seek before that toggle so it remains ahead on the tape. Click a different fault. The button and checker can show the replacement flicker, but the held tape does not record its fade or cue. Seek away and back and the accepted edit disappears. The guide should disable the edit at that point or arrange to record it, as the debugging guide does for its playback edits.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: editable fault controls while the held tape suppresses recording
- confidence: sure

## A layout shift can leave the pointer glow centered on the old spot
- where: site/src/live/guides/patch-library.ts:113 (measure)
- scenario: Keep the pointer inside the lamp stage while content above the stage changes height and moves it down without scrolling or resizing it. The stage and bulbs keep the same sizes, so their ResizeObserver does not call measure. The pointer stays inside, so there is no pointerleave either. The near patch continues using the old local pointer position until another measured event, though the lamps have moved under the pointer.
- evidence: read
- severity: low
- fix:
- size: design
- cause: size and input notifications do not cover position-only layout changes
- confidence: sure

## Physics accepts tidy and gust edits that a panel seek can erase
- where: site/src/live/guides/physics.ts:118 (tidy click handler and push)
- scenario: Send a gust, then hold the physics mix in the panel and seek to before that cue. Press Tidy while the recorded gust is still ahead. The guide cues tidy moves and sets the simulation weights to zero, but the held tape does not record those edits. Seeking away and back restores the old simulation and loses the accepted Tidy action. A new gust can be lost the same way. The controls should reject those edits while they cannot be recorded or arrange to commit them to the mix.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: physics controls bypass the held-tape guard
- confidence: sure

## Fetch can start a live request whose reply is lost during a panel scrub
- where: site/src/live/guides/status-lights.ts:129 (Fetch click handler and fetchIt)
- scenario: Let the initial requests finish, hold the mix in the panel, and seek back behind a recorded status change. Click Fetch for one of the completed queries. The real QueryClient starts the request, but the held tape does not record the reply cue. Seeking again can discard that cue and the demo cancels the now-orphaned request. Fetch should initiate work only when its reply can survive playback, or defer the whole request until it can.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: live fetch starts while its reply cue is excluded from the tape
- confidence: sure

## Files read

site/src/live/guides/debugging.ts
site/src/live/guides/frame-loop-grid.ts
site/src/live/guides/patch-library.ts
site/src/live/guides/physics-spots.ts
site/src/live/guides/physics.ts
site/src/live/guides/status-lights.ts

<!-- done: 5 findings, files read: 6 -->
