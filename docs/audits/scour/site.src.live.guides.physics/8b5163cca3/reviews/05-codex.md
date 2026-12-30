## The grid readout can credit a seek as a playback pose at rate zero
- where: site/src/live/guides/frame-loop-grid.ts:117 (count)
- scenario: Stop the raw lane at rate 0, seek its transport back to a different pose in the panel, and let the panel resume at a time where the recorded rate is still 0. The seek paint shows the new pose without updating the last sampled x. When the next sync runs at the same mix time, count credits that already-drawn pose as a new playback pose for a second, even though the lane stayed still throughout playback.
- evidence: read
- severity: low
- fix:
- size: function
- cause: seek paints leave the playback comparison baseline stale
- confidence: sure

## Fault changes made behind a panel hold disappear on the next seek
- where: site/src/live/guides/patch-library.ts:184 (fault toggle handler)
- scenario: Turn on a fault, hold the lamps in the panel and seek to before that click. Turn on a different fault while held. The button and checker show the new selection, but the fade and cue behind recorded calls are unrecorded. Seek away and back and the new fault vanishes. The toggle should either be disabled for that hold or make a recorded change.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: fault controls accept edits behind a debugger hold
- confidence: likely

## The physics keyboard control sends a gust on Space release without a press
- where: site/src/live/guides/physics.ts:132 (canvas keyup handler)
- scenario: Hold Space with focus elsewhere, move focus to the canvas using Tab, then release Space. The canvas sends a gust despite never receiving the Space press. A Space activation should require a press on the focused canvas.
- evidence: read
- severity: low
- fix:
- size: function
- cause: Space release is accepted without tracking activation
- confidence: sure

## Fetching the same query after rewinding can reuse a reply parked in the future
- where: site/src/live/guides/status-lights.ts:74 (fetchIt)
- scenario: After the initial requests finish, click Fetch builds, then pause and seek to before the click while its reply is still pending. Click Fetch builds at that earlier time. The QueryClient still has the builds fetch in flight and reuses its promise, so queryFn never cues a reply on the current timeline. The displayed status stays at the old state and the new click only gets a reply if playback reaches the original cue. Fetching a query whose previous reply is parked should start a request at the current time.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: query deduplication ignores whether the reply cue is reachable now
- confidence: sure

## Toggling Offline in two demos can leave the shared manager offline after both stop
- where: site/src/live/guides/status-lights.ts:187 (Offline click handler)
- scenario: With two demos mounted and the browser online, click Offline in A, then toggle B online and back offline. B's notifications erase A's saved online state, and B saves A's synthetic offline state as its baseline. Stop A and then B. No cleanup restores the original online state, so later clients wait for connectivity while the browser is online.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: local restoration baselines capture another demo's override
- confidence: sure

## Physics controls accept changes that the panel cannot replay
- where: site/src/live/guides/physics.ts:118 (Tidy click handler)
- scenario: Tidy, let go, hold the physics mix in the panel and seek back between those actions. Press Let go again, or click the canvas to cue a gust. The handler changes the held mix while the panel suppresses tape writes behind its recorded future. The next seek restores the old tape with none of those new actions. The controls should guard such edits so that a visible action can be replayed as the guide promises.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: physics controls accept edits behind a debugger hold
- confidence: sure

## Files read

site/src/live/guides/debugging.ts
site/src/live/guides/frame-loop-grid.ts
site/src/live/guides/patch-library.ts
site/src/live/guides/physics-spots.ts
site/src/live/guides/physics.ts
site/src/live/guides/status-lights.ts

<!-- done: 6 findings, files read: 6 -->
