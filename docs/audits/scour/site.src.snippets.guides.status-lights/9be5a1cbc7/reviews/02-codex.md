## The status-light mix cannot seek in the debug panel
- where: site/src/snippets/guides/status-lights/app.ts:10 (mix setup)
- scenario: Let a query finish, then try to scrub back to its busy pulse. The mix has no history or tape, so it cannot replay the earlier cue or tint changes. CLAUDE.md requires demo mixes to keep history for panel seeking.
- evidence: read
- severity: medium
- fix: same file
- size: line
- cause: omitted mix history and tape
- confidence: sure

## The app writes a flash value without rendering a flash
- where: site/src/snippets/guides/status-lights/app.ts:25 (ticker after callback)
- scenario: Follow the app listing with ordinary jobs and inbox elements and let a fetch succeed. The callback writes a changing custom property, but no visual property uses it. The guide's live stylesheet only applies the glow inside `.live .status-light` and also expects `--tint`. The standalone app should visibly flash on a reply.
- evidence: read
- severity: medium
- fix: same file
- size: line
- cause: flash output is an unconsumed custom property
- confidence: sure

## The app leaves the cache subscription and ticker attached when its view is removed
- where: site/src/snippets/guides/status-lights/app.ts:31 (watcher setup)
- scenario: Mount the example in a view backed by a shared QueryClient, then navigate away during a fetch. The cache listener retains the light map and mix, and the busy voice can keep the ticker updating detached elements. Reopening the view adds another binding. View teardown should release the subscription, ticker callbacks, and mix.
- evidence: read
- severity: medium
- fix: same file
- size: function
- cause: setup discards teardown callbacks
- confidence: sure

## Queries using a custom key hash never reach their lights
- where: site/src/snippets/guides/status-lights/app.ts:31 (light lookup)
- scenario: Supply a QueryClient whose jobs query uses a custom queryKeyHashFn. The map is indexed with the built-in hashKey, while lookup uses the cache's custom queryHash. The light stays pending through fetch and success even though the query key is still ['jobs'].
- evidence: read
- severity: low
- fix: same file
- size: function
- cause: default hash used for one side of lookup
- confidence: sure

## An unchanged status restarts an in-progress color transition
- where: site/src/snippets/guides/status-lights/lights.ts:46 (show)
- scenario: Retarget a light from pending to success, then start a refetch 100 ms later. The query is still successful and only its busy state changed, but show retargets the tint from its intermediate color to green for another full 250 ms. Repeated updates with the same status can keep extending the transition. Busy changes should leave the existing tint transition on schedule.
- evidence: read
- severity: low
- fix: same file
- size: function
- cause: unconditional tween retarget
- confidence: sure

## Unsubscribing during a fetch leaves the busy pulse running
- where: site/src/snippets/guides/status-lights/queries.ts:25 (watchQueries)
- scenario: Watch a fetching query, then call the returned cleanup while keeping the light and mix mounted. Unsubscribing prevents the eventual success or error from switching off the pulse. Its looping voice keeps the light pulsing and can keep the ticker awake indefinitely. Cleanup should release the busy state owned by the watcher.
- evidence: read
- severity: medium
- fix: same file
- size: function
- cause: cleanup removes the listener only
- confidence: sure

## An already-open WebSocket never shows the connected tint
- where: site/src/snippets/guides/status-lights/socket.ts:7 (socket binding)
- scenario: Bind a light to a shared socket after it has opened. The open event has already fired, so messages can flash the light without ever setting the success tint. Initializing from readyState would show the connection immediately.
- evidence: read
- severity: medium
- fix: same file
- size: line
- cause: event-only initialization
- confidence: sure

## A failed WebSocket connection ends up showing the paused tint
- where: site/src/snippets/guides/status-lights/socket.ts:8 (close listener)
- scenario: Connect to a server that rejects the WebSocket handshake. The browser dispatches error followed by close. The close listener replaces the error target with paused, so the light settles to amber and can skip red entirely. A failed close should preserve the error indication.
- evidence: read
- severity: medium
- fix: same file
- size: function
- cause: close unconditionally overwrites error state
- confidence: sure

## Socket listeners keep updating a light after its view is removed
- where: site/src/snippets/guides/status-lights/socket.ts:7 (socket binding)
- scenario: Bind a light to a shared long-lived socket, unmount the light, and call lights.drop(light). The anonymous listeners remain attached and retain the light. A later message cues a fresh flash for the dropped subject. Disposing the binding should detach its listeners.
- evidence: read
- severity: medium
- fix: same file
- size: function
- cause: socket listener registration has no cleanup path
- confidence: sure

## Files read

site/src/snippets/guides/status-lights/app.ts
site/src/snippets/guides/status-lights/lights.ts
site/src/snippets/guides/status-lights/queries.ts
site/src/snippets/guides/status-lights/socket.ts

<!-- done: 9 findings, files read: 4 -->

