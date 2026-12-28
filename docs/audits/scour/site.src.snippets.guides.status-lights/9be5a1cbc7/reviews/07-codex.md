## A reassigned query leaves its old light flashing
- where: site/src/snippets/guides/status-lights/queries.ts:18 (watchQueries)
- scenario: A successful fetch flashes light A. Within 500 ms the view remaps the query to light B and calls refresh. The watcher stops A's busy pulse but leaves its reply flash running, so A can still signal a reply after it has ceased displaying that query.
- evidence: read
- severity: low
- fix: queries.ts at the location above
- size: line
- cause: remapping clears the pulse only
- confidence: sure

## Mounting against a closed socket can leave a stale connected light
- where: site/src/snippets/guides/status-lights/socket.ts:24 (watchSocket)
- scenario: A view reuses its green light when it attaches to a shared socket whose close event already fired. With readyState CLOSED the watcher never calls show, and that socket will never send another event, so the light stays green instead of indicating disconnection.
- evidence: read
- severity: medium
- fix: socket.ts at the location above
- size: function
- cause: initial state handling covers OPEN only
- confidence: sure

## Refresh can stop the busy pulse of a newly reassigned light
- where: site/src/snippets/guides/status-lights/queries.ts:20 (watchQueries)
- scenario: Two fetching queries display on A and B. Swap their assignments and call refresh. Processing the first query stops A and sees B already pulsing. Processing the second then stops B and starts A. B goes idle despite now displaying the first fetching query. Each light has exactly one assigned query before and after the swap.
- evidence: read
- severity: medium
- fix: queries.ts at the location above
- size: function
- cause: refresh interleaves old assignment cleanup with new assignment rendering
- confidence: sure

## A busy-only update after a seek restarts the tint transition
- where: site/src/snippets/guides/status-lights/lights.ts:42 (statusLights)
- scenario: Seek back into a 250 ms transition to success, then refetch the successful query. Its status is still success and only its busy flag changes. The seek cleared statusByLight, so show retargets the tint to the same success color and starts another full 250 ms stretch instead of preserving the restored transition's remaining time.
- evidence: read
- severity: medium
- fix: lights.ts at the location above
- size: function
- cause: seek invalidation discards the tint target along with the status cache
- confidence: sure

## The app listing skips focus-loss settling
- where: site/src/snippets/guides/status-lights/app.ts:18 (ticker setup)
- scenario: Blur the window while a query is pulsing. The ticker stays registered with no focus lifecycle, so it can keep pulsing on blur, or skip the time away in one jump if the browser suspends frames. CLAUDE.md requires the mix to settle over 400 ms before stopping on focus loss, then rebase and rise when focus returns.
- evidence: read
- severity: medium
- fix: app.ts at the location above
- size: design
- cause: ticker-only setup omits the demo focus lifecycle
- confidence: sure

## Files read

site/src/snippets/guides/status-lights/app.ts
site/src/snippets/guides/status-lights/lights.ts
site/src/snippets/guides/status-lights/queries.ts
site/src/snippets/guides/status-lights/socket.ts

<!-- done: 5 findings, files read: 4 -->
