## A socket light can keep showing an obsolete connection state when it mounts
- where: site/src/snippets/guides/status-lights/socket.ts:15 (watchSocket)
- scenario: Attach a light that was green for a previous connection to a replacement socket that is still connecting, or mount it after the socket has already closed. The watcher only initializes OPEN, so the light stays green until another event and can stay green indefinitely for a CLOSED socket. It should immediately reflect the current readyState.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: only the open state is initialized
- confidence: sure

## The app leaves its scheduled animation frame behind on teardown
- where: site/src/snippets/guides/status-lights/app.ts:41 (stop)
- scenario: Unmount while a jobs fetch is pulsing so the ticker has a frame queued, or unmount before the first frame. Removing the mix and draw callback does not cancel the ticker's queued frame. The detached ticker still runs once, and a hidden tab can retain the pending callback until animation frames resume. Teardown should stop the ticker as well.
- evidence: read
- severity: low
- fix:
- size: line
- cause: mix removal does not cancel a ticker frame
- confidence: sure

## Unsubscribing can leave a restored busy pulse running indefinitely
- where: site/src/snippets/guides/status-lights/queries.ts:60 (watchQueries)
- scenario: A watched fetch starts and succeeds, leaving its cached display record idle. Seek the mix back to the fetch, restoring the looping busy voice, then unsubscribe while keeping the mix alive. Cleanup consults the idle display record and skips the light, leaving the restored voice looping with no watcher to stop it. Unsubscribing should stop the watcher's pulse even after a seek.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: cleanup uses cached fetch state to decide whether a voice is live
- confidence: sure

## The query watcher can bring back a light after the view drops it
- where: site/src/snippets/guides/status-lights/queries.ts:23 (watchQueries)
- scenario: In the documented React setup, keep the cache watcher mounted while removing a row whose query is fetching. Remove its mapping and call lights.drop as directed. When the fetch settles, show finds the old busy display record and calls release, which calls lights.show on the detached light and retargets the tween that drop just cleared. The watcher should release its binding without recreating mix state for an unmounted light.
- evidence: read
- severity: medium
- fix: site/src/snippets/guides/status-lights/lights.ts, site/src/pages/guides/status-lights.mdx
- size: design
- cause: stale query binding writes to a dropped subject
- confidence: sure

## Removing a query leaves its success flash on the reset light
- where: site/src/snippets/guides/status-lights/queries.ts:44 (watchQueries)
- scenario: A jobs fetch resolves and flashes its light. A logout or explicit cache clear removes the jobs query before the 500 ms flash ends. The removal handler resets tint and busy state, but the reply flash keeps drawing on the now-unbound light and can carry over to a replacement query on that light. Removing the query should cancel its transient indication.
- evidence: read
- severity: low
- fix: site/src/snippets/guides/status-lights/lights.ts
- size: function
- cause: query removal resets status and pulse only
- confidence: sure

## Files read
site/src/snippets/guides/status-lights/app.ts
site/src/snippets/guides/status-lights/lights.ts
site/src/snippets/guides/status-lights/queries.ts
site/src/snippets/guides/status-lights/socket.ts

<!-- done: 5 findings, files read: 4 -->
