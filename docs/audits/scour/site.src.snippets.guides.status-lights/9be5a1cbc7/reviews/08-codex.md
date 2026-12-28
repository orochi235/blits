## Stopping the app leaves both detached light elements reachable
- where: site/src/snippets/guides/status-lights/app.ts:46 (stop)
- scenario: Mount the listing's view in a long-lived page, call its exported stop on unmount, and remove the two elements. The module-scoped byQuery map still owns both Light wrappers and their elements after the ticker and cache have detached. Stopping the view should release those references.
- evidence: read
- severity: low
- fix:
- size: line
- cause: module map survives teardown
- confidence: sure

## Unmounted React lights stay retained by the query watcher
- where: site/src/snippets/guides/status-lights/queries.ts:14 (watchQueries)
- scenario: Follow the guide's React recipe with a long-lived watcher and a fresh cached query configured with gcTime: Infinity. Unregister its row and call lights.drop(light) on unmount while leaving the watcher and query alive. With no later update or refresh, displayed still holds the unmounted element through the Light wrapper indefinitely. The documented unmount sequence should let the watcher forget that row.
- evidence: read
- severity: medium
- fix: site/src/pages/guides/status-lights.mdx
- size: design
- cause: strong association without unmount invalidation
- confidence: sure

## A query's reply flash stays on a light after the query moves
- where: site/src/snippets/guides/status-lights/queries.ts:18 (watchQueries show)
- scenario: Let a fetch succeed, then change its mapping to a different light and call refresh while the previous light remains mounted. The old light keeps flashing for the departed query because rebinding only stops its pulse. The old light should clear the query's flash, as it does when the query is removed from the cache.
- evidence: read
- severity: low
- fix:
- size: line
- cause: inconsistent cleanup of former mappings
- confidence: sure

## A mounted socket light can keep showing a previous connection's state
- where: site/src/snippets/guides/status-lights/socket.ts:24 (watchSocket)
- scenario: Unsubscribe from an open socket and bind its existing green light to a replacement socket that is still connecting. No initial state is written, so the light remains green until open, error, or close. It should show pending while connecting. Binding to an already closed shared socket also leaves the old green state indefinitely because the close event has already passed.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: initial state handles only OPEN
- confidence: sure

## A same-status update after a seek restarts the color transition
- where: site/src/snippets/guides/status-lights/lights.ts:42 (statusLights)
- scenario: Seek halfway through the transition to green, then let React Query begin a background refetch while the query remains successful. The seek erased the cached status, so show retargets the tween to green for a fresh 250 ms from its current color. A busy-only update should leave the restored transition on its original schedule, as it does in forward play.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: seek discards the deduplication state instead of restoring it
- confidence: sure

## Messages pile up flash voices while mix time is paused
- where: site/src/snippets/guides/status-lights/lights.ts:85 (statusLights flash)
- scenario: Drive a light with the guide's watchSocket and set its mix rate to zero while the live socket keeps receiving messages. Each message cues another 500 ms voice, but none can reach its end while mix time stands still. The voice count grows with the number of messages during the pause, and the sum channel stacks those flashes on resume. A paused light needs a bounded number of pending flashes.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: a fresh finite voice per message without a per-light bound
- confidence: sure

## Files read
site/src/snippets/guides/status-lights/app.ts
site/src/snippets/guides/status-lights/lights.ts
site/src/snippets/guides/status-lights/queries.ts
site/src/snippets/guides/status-lights/socket.ts

<!-- done: 6 findings, files read: 4 -->
