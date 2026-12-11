## A watcher mounted after a socket closes leaves the light in its previous state
- where: site/src/snippets/guides/status-lights/socket.ts:15 (watchSocket)
- scenario: An application owns a socket outside its view and mounts the view again after the socket has closed → the light starts pending or retains its previous color indefinitely, although the socket is already disconnected and has no further close event to deliver.
- evidence: read
- severity: medium
- size: function
- cause: initialization handles only the open state
- confidence: sure

## A server error sent with a clean WebSocket close lights up as paused
- where: site/src/snippets/guides/status-lights/socket.ts:10 (watchSocket close listener)
- scenario: A connected server sends a close frame with code 1011 for an internal error and the closing handshake completes → the browser can deliver a clean close, and the light turns amber even though the close code reports a server error.
- evidence: read
- severity: medium
- size: function
- cause: close classification uses handshake completion alone
- confidence: sure

## Removing the query watcher can leave a replayed busy pulse looping
- where: site/src/snippets/guides/status-lights/queries.ts:16 (watchQueries release)
- scenario: Start a watched fetch on a taped mix, let it finish, seek back to when it was fetching, and unsubscribe while keeping the mix mounted for other lights → the cache snapshot says the query was idle, so release skips the pulse restored by the seek and it keeps running after the watcher is gone.
- evidence: read
- severity: medium
- size: function
- cause: release checks the query snapshot for a voice restored by the mix
- confidence: sure

## Releasing a fetching query can recreate a light that has already been dropped
- where: site/src/snippets/guides/status-lights/queries.ts:16 (watchQueries release)
- scenario: Follow the React guide and call lights.drop when a row unmounts during a fetch, then let the query finish while the watcher stays mounted for other rows. The lookup now returns undefined, but release calls show on the old light, retargeting the tween and recreating mix state for the detached element.
- evidence: read
- severity: medium
- fix: site/src/snippets/guides/status-lights/lights.ts
- size: design
- cause: detaching a query uses the same operation as rendering its old light
- confidence: sure

## A remounted light can miss an already settled query indefinitely
- where: site/src/snippets/guides/status-lights/queries.ts:38 (watchQueries)
- scenario: Keep the shared watcher mounted while a React row disappears and returns with a new Light for a cached successful query. If the row only displays cache status and does not fetch, changing the light lookup emits no query event. The new light remains pending even though the query has already succeeded.
- evidence: read
- severity: medium
- size: design
- cause: the watcher only discovers light assignments at startup and on cache events
- confidence: sure

## Distinct cache queries with the same key can stop each other's busy light
- where: site/src/snippets/guides/status-lights/app.ts:38 (watcher setup)
- scenario: Fetch jobs with a per-query custom hash in a shared client that already has a jobs entry under the default hash. Both entries drive the same light. While the custom-hash fetch is still pending, remove the idle default-hash entry from the cache. Its removal turns the light pending and stops the pulse even though the other query is still fetching.
- evidence: read
- severity: low
- size: design
- cause: the app maps by default key hash while the watcher tracks cache identity
- confidence: sure

## Stopping the listing can leave a frozen flash on a reused element
- where: site/src/snippets/guides/status-lights/app.ts:43 (stop)
- scenario: Stop the view during a reply flash while keeping its elements in the DOM, such as when reusing existing nodes for another view. The draw callback is removed before it can clear the flash, so the last inline flash value and the other animation properties stay on the elements.
- evidence: read
- severity: low
- size: function
- cause: teardown removes the renderer without restoring its inline styles
- confidence: sure

## Files read

site/src/snippets/guides/status-lights/app.ts
site/src/snippets/guides/status-lights/lights.ts
site/src/snippets/guides/status-lights/queries.ts
site/src/snippets/guides/status-lights/socket.ts

<!-- done: 7 findings, files read: 4 -->
