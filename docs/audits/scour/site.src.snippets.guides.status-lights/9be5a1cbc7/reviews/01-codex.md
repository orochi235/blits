## The app's renderer leaves the flash shadow without a color
- where: site/src/snippets/guides/status-lights/app.ts:23 (ticker after callback)
- scenario: Render the listed light with the guide's status-light CSS and complete a fetch. The background changes and `--flash` rises, but no shadow appears because the shadow declaration also requires `--tint`.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: tint written to the background instead of the shared CSS property
- confidence: sure

## The app mix cannot be scrubbed in the debug panel
- where: site/src/snippets/guides/status-lights/app.ts:10 (module setup)
- scenario: Follow the listing and use the debug panel to seek after a light changes. The mix has no history configured for replay, although CLAUDE.md requires guide mixes to support panel seeking.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: missing mix history
- confidence: sure

## The app leaves the query subscription running after its lights are removed
- where: site/src/snippets/guides/status-lights/app.ts:31 (module setup)
- scenario: Mount the example in a view backed by a shared QueryClient and then remove the view. The cache retains the subscriber and its light map, so subsequent fetches still animate detached DOM nodes. The listing discards the cleanup function that would detach the subscriber.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: discarded cleanup handles
- confidence: sure

## Seeking into a completed fetch can leave its busy pulse looping indefinitely
- where: site/src/snippets/guides/status-lights/lights.ts:61 (statusLights.show)
- scenario: In the live guide's history-enabled mix, start a fetch, let it complete, and seek back to a frame before its pulse faded. The mix restores the looping voice, but the completion already deleted its handle from `pulses`. A subsequent idle update cannot fade that restored voice, and a new busy update can cue a second pulse.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: pulse handle map lives outside mix history
- confidence: sure

## The app ignores queries configured with a custom key hash
- where: site/src/snippets/guides/status-lights/app.ts:31 (module setup)
- scenario: Supply a QueryClient configured with a custom `queryKeyHashFn` that returns "jobs" for `['jobs']`. The cache emits updates with that hash, but the light map uses the default `hashKey` output, so the jobs light never shows loading, success, or failure.
- evidence: read
- severity: low
- fix:
- size: function
- cause: light lookup assumes the cache's default hash function
- confidence: sure

## Unsubscribing during a fetch leaves the light pulsing
- where: site/src/snippets/guides/status-lights/queries.ts:25 (watchQueries)
- scenario: Unsubscribe while a watched light is fetching and leave the light and mix mounted. The returned cache unsubscribe stops delivery but never releases the looping pulse. When the fetch resolves the light keeps pulsing and the ticker keeps requesting frames.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: watcher cleanup only removes the cache listener
- confidence: sure

## A socket that is already open never initializes its connected light
- where: site/src/snippets/guides/status-lights/socket.ts:7 (module setup)
- scenario: Wire a light to a WebSocket that is already open. The open event has already fired, so the light keeps its previous tint even as incoming messages flash it. The light should reflect the socket's current state when attached.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: state is driven only by future events
- confidence: sure

## A connection failure's close event overwrites the socket error color
- where: site/src/snippets/guides/status-lights/socket.ts:8 (close listener)
- scenario: Connect to a server whose WebSocket handshake fails. The browser fires error followed by close, so the listener immediately changes the failed light's target from error red to paused amber. An abnormal closure should retain the failure indication.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: close handler treats clean and abnormal closures alike
- confidence: sure

## Socket listeners keep targeting a light after its view is removed
- where: site/src/snippets/guides/status-lights/socket.ts:7 (module setup)
- scenario: Attach the listing to a shared socket and unmount the light while the socket remains in use. Even if the view calls `lights.drop(light)`, the listeners retain the light and the next message cues a flash for it again. The binding provides no cleanup for the view to invoke.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: anonymous listeners registered without a cleanup path
- confidence: sure

## Files read

site/src/snippets/guides/status-lights/app.ts
site/src/snippets/guides/status-lights/lights.ts
site/src/snippets/guides/status-lights/queries.ts
site/src/snippets/guides/status-lights/socket.ts

<!-- done: 9 findings, files read: 4 -->
