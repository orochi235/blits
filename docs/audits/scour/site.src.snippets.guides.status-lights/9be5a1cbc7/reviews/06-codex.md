## Queries retain unmounted light elements while their cache entries stay idle
- where: site/src/snippets/guides/status-lights/queries.ts:14 (watchQueries)
- scenario: A React list keeps one cache watcher while individual rows mount and unmount. A row registers its light and calls refresh on mount, then unregisters it and calls lights.drop on unmount as the guide describes. If its query stays cached without another update, displayed still holds the Light and detached HTMLElement. Hiding many rows of a still-observed list retains their detached elements until another refresh or watcher teardown.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: no detach path for a tracked light
- confidence: sure

## Moving a query to another light leaves its flash running on the previous light
- where: site/src/snippets/guides/status-lights/queries.ts:18 (show)
- scenario: A fetch succeeds and flashes its light. A caller then reassigns that query to another existing light and calls refresh within 500 ms. The old light keeps flashing even though it no longer represents the query. The reassignment branch stops the old pulse but leaves the flash, whereas removing the query clears it.
- evidence: read
- severity: low
- fix:
- size: line
- cause: incomplete cleanup on reassignment
- confidence: sure

## Attaching a socket light during connection leaves the previous state showing
- where: site/src/snippets/guides/status-lights/socket.ts:24 (watchSocket)
- scenario: An application shows a green light for an open socket, detaches the watcher to reconnect, and starts watching the replacement while it is CONNECTING. The light stays green through the handshake because initialization only handles OPEN. It should show pending until the new connection opens. Attaching after a socket is already CLOSED also leaves the displayed state untouched, and no close event remains to correct it.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: initialization only handles open sockets
- confidence: sure

## A busy-only update after a seek restarts the tint transition
- where: site/src/snippets/guides/status-lights/lights.ts:42 (statusLights)
- scenario: A query with cached data is transitioning to success green. Seek into the middle of that transition, then start a background refetch before the tint settles. The query is still successful and only its fetching state changed. The seek emptied statusByLight, so show issues another 250 ms tween to the same green from the partially blended color. The guide promises that a busy-only update leaves color motion running.
- evidence: read
- severity: low
- fix:
- size: design
- cause: seek invalidates status without restoring the current target
- confidence: sure

## Two light controllers on one mix share the same pulse tags
- where: site/src/snippets/guides/status-lights/lights.ts:52 (statusLights)
- scenario: Two widgets each call statusLights on a shared mix for their own lights. Start the first light fetching, then start the second widget's first light fetching. Both get busy:0, so the second show finds the first light's voice and skips its own pulse. Stopping the second can also fade the first widget's pulse.
- evidence: read
- severity: low
- fix:
- size: design
- cause: per-controller counter used in a mix-wide tag namespace
- confidence: sure

## Stopping the app erases inline styles that were present before it mounted
- where: site/src/snippets/guides/status-lights/app.ts:46 (stop)
- scenario: A host supplies an inbox element with an inline --tint fallback for use outside the status view. Starting the listing overwrites it on the first draw. Stopping the listing removes the property entirely, so a reused element loses its original fallback. Teardown should restore the inline values that the listing replaced.
- evidence: read
- severity: low
- fix:
- size: function
- cause: teardown removes properties without saving prior values
- confidence: sure

## Files read

site/src/snippets/guides/status-lights/app.ts
site/src/snippets/guides/status-lights/lights.ts
site/src/snippets/guides/status-lights/queries.ts
site/src/snippets/guides/status-lights/socket.ts
<!-- done: 6 findings, files read: 4 -->
