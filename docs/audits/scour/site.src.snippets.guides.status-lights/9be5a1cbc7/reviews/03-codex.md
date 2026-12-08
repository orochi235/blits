## The app relies on the debug registry to supply mix history
- where: site/src/snippets/guides/status-lights/app.ts:10 (module setup)
- scenario: Create the app's mix before the debug registry supplies a history default, then inspect it and try to seek back across a status change → the mix has no recorded history to replay. CLAUDE.md requires the example to give the mix history explicitly.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: missing mix history
- confidence: sure

## The app leaves its cache subscription and drawing loop attached on unmount
- where: site/src/snippets/guides/status-lights/app.ts:31 (module setup)
- scenario: Run the setup in a React effect with a shared QueryClient and unmount while jobs is fetching → the cache still retains the watcher and its light map, and the busy voice continues powering draws to detached elements. Later cache events still drive the old lights instead of only reaching the mounted setup.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: discarded subscription and ticker disposers
- confidence: sure

## The app sets a flash amount without providing the glow's color
- where: site/src/snippets/guides/status-lights/app.ts:23 (ticker after callback)
- scenario: Render the listed app with the guide's status-light styling and complete a fetch → the background changes and --flash becomes positive, but the box-shadow declaration uses the unset --tint custom property and produces no glow.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: the drawing code bypasses the custom property used by the flash
- confidence: sure

## Query lights miss queries with a custom key hash
- where: site/src/snippets/guides/status-lights/app.ts:31 (query-to-light lookup)
- scenario: Configure the supplied QueryClient with a queryKeyHashFn that prefixes the normal hash, then fetch ['jobs'] → the queryHash lookup misses the light keyed with the default hash, so the jobs light never reflects that query.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the light map and query cache use different hash functions
- confidence: sure

## Unsubscribing from query updates can leave a light pulsing indefinitely
- where: site/src/snippets/guides/status-lights/queries.ts:25 (watchQueries)
- scenario: Stop watching while a displayed query is fetching and keep its light and mix mounted → the unsubscribe stops cache notifications, so the eventual fetch completion never fades the looping busy voice and the light continues to report work.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: watcher teardown only removes the subscription
- confidence: sure

## A failed WebSocket connection settles on the paused color
- where: site/src/snippets/guides/status-lights/socket.ts:8 (close listener)
- scenario: Reject the WebSocket handshake → the browser dispatches error followed by close, and the unconditional close listener replaces the error target with paused before the error color is shown. The light should retain the failure state for the abnormal closure.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: close handler ignores abnormal closure
- confidence: sure

## An already-open WebSocket never gets its connected tint
- where: site/src/snippets/guides/status-lights/socket.ts:7 (listener setup)
- scenario: Wire the snippet to a shared WebSocket after its open event → an arriving message flashes the light while its tint remains pending because setup only observes future open events.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: initial state is never read from readyState
- confidence: sure

## Socket listeners outlive a removed light
- where: site/src/snippets/guides/status-lights/socket.ts:7 (listener setup)
- scenario: Bind a light to a long-lived socket and unmount the light → the anonymous listeners still retain the light, and a later message cues another flash for the removed light even if the caller used lights.drop.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: listener registration exposes no teardown
- confidence: sure

## Reporting the same status repeatedly restarts an unfinished tint transition
- where: site/src/snippets/guides/status-lights/lights.ts:46 (statusLights.show)
- scenario: A query first becomes successful, then receives frequent manual cache writes while it stays successful → every update gives the tween the same green target, starting a new 250 ms stretch from the intermediate color. The original transition should finish on time when the status has stayed the same.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: unconditional tween retargeting
- confidence: sure

## A rewind can restore a pulse that subsequent status updates cannot stop
- where: site/src/snippets/guides/status-lights/lights.ts:61 (statusLights.show)
- scenario: With the guide demo's history-enabled mix, start a fetch, let it finish and fully fade, then seek to a point during the fetch. On that timeline call show with busy=false → the active pulse was restored by seek, but the external pulses map still has no handle, so the light continues pulsing while idle.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: pulse bookkeeping lives outside the mix's recorded state
- confidence: likely

## Reassigning a query's light leaves the previous light busy
- where: site/src/snippets/guides/status-lights/queries.ts:27 (watchQueries)
- scenario: A view changes lightOf to return a different light for an in-flight query while keeping the old light mounted for reuse → the completion event updates only the new light, leaving the old one pulsing for a query it no longer represents.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the watcher does not retain the last displayed light
- confidence: sure

## Files read

site/src/snippets/guides/status-lights/app.ts
site/src/snippets/guides/status-lights/lights.ts
site/src/snippets/guides/status-lights/queries.ts
site/src/snippets/guides/status-lights/socket.ts

<!-- done: 11 findings, files read: 4 -->
