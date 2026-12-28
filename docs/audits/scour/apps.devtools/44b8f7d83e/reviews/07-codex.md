## A delayed start from a disconnected worker pairing can replace the reconnected panel's agent
- where: apps/devtools/src/page.ts:18 (start)
- scenario: The panel port drops while the old pairing has a MAIN-world start in flight. The same panel reconnects and starts and acknowledges its replacement agent before the old start executes. The pair IDs differ, so start accepts the old token and disposes the replacement. The old pairing's stale-run cleanup then ends its own agent, leaving the new panel attached to a live port with no agent to answer commands.
- evidence: read
- severity: medium
- fix: apps/devtools/src/pair.ts
- size: design
- cause: start order is checked only within a pairing
- confidence: likely

## Enabling history can silently fail on a page with full session storage
- where: apps/devtools/src/history.ts:14 (reloadHistory)
- scenario: The site's sessionStorage is at quota and has no history mark. Reload with history successfully reads storage and requests reload, but setItem throws in pagehide. The exception is swallowed and the next document loads without history. The button returns to Reload with history without explaining why the operation failed.
- evidence: read
- severity: medium
- fix: apps/devtools/src/pair.ts
- size: design
- cause: only reading storage is checked before committing to reload
- confidence: sure

## A replacement navigation can commit the preference for a reload that never happened
- where: apps/devtools/src/history.ts:26 (reloadHistory)
- scenario: Press Reload with history and then immediately navigate to another URL, superseding the pending reload before it commits. The departing document still fires pagehide within the request window and persists the history mark, which the destination reads if it is same-origin. The preference was supposed to change on the requested reload.
- evidence: read
- severity: low
- size: design
- cause: pagehide does not identify the navigation that triggered it
- confidence: likely

## A temporary pause during the handshake leaves the panel unreachable after the page resumes
- where: apps/devtools/src/pair.ts:143 (attach)
- scenario: Open the blits panel on a fully loaded page and pause the inspected page in Sources after the worker starts the agent but before the page processes the token message. After five seconds the worker closes the pending port and reports the page unreachable. Resuming the debugger produces no new load event, so the panel never retries on the now-responsive page.
- evidence: read
- severity: medium
- size: function
- cause: handshake timeout has no recovery on the same document
- confidence: likely

## Losing the panel port while reporting detach skips cleanup of the old page
- where: apps/devtools/src/pair.ts:79 (detach)
- scenario: A replacement document finishes loading while the panel closes. If the worker's panel port is already disconnected when the replacement attach posts detached, but its disconnect callback has yet to run, postMessage throws. detach has already cleared page, so the panel disconnect callback cannot recover the old port and end its agent. This matters when the old document and relay survive the navigation.
- evidence: read
- severity: low
- size: function
- cause: notification can throw before resource cleanup
- confidence: likely

## Files read

apps/devtools/src/devtools.ts
apps/devtools/src/history.ts
apps/devtools/src/link.ts
apps/devtools/src/names.ts
apps/devtools/src/page.ts
apps/devtools/src/pair.ts
apps/devtools/src/panel.css
apps/devtools/src/panel.tsx
apps/devtools/src/relay.ts
apps/devtools/src/start.ts
apps/devtools/src/status.ts
apps/devtools/src/worker.ts

<!-- done: 5 findings, files read: 12 -->
