## Overlapping DevTools connections can leave a live panel without an agent
- where: apps/devtools/src/page.ts:17 (start)
- scenario: Two panel connections inspect the same tab, for example the panel and the supported standalone panel page with its tab ID. The later injection replaces the shared agent and its relay greeting claims teardown ownership. Closing the later panel disposes the agent even though the first panel's relay port is still open, leaving the first panel unable to inspect the tab.
- evidence: read
- severity: medium
- fix: apps/devtools/src/pair.ts, apps/devtools/src/relay.ts
- size: design
- cause: one agent with last-port teardown ownership
- confidence: sure

## A reconnect can lose its agent to cleanup from the previous connection
- where: apps/devtools/src/pair.ts:77 (attach)
- scenario: A panel disconnects after page injection while the history read is pending. A new connection injects its agent before the old attach's cleanup runs in the page. The cleanup invokes the current global stop function and disposes the new agent, leaving the replacement panel attached to a relay that can no longer answer it.
- evidence: read
- severity: medium
- fix: apps/devtools/src/page.ts
- size: design
- cause: unscoped asynchronous agent teardown
- confidence: likely

## A failed relay connection is reported as attached
- where: apps/devtools/src/pair.ts:84 (attach)
- scenario: The main frame navigates between script injection and opening the tab port. The new frame has no relay listener, so the port disconnects. The panel has already been told it is attached, and the disconnect only nulls the worker's port. Until another completed load or reconnect, the panel displays success while dropping its commands.
- evidence: read
- severity: medium
- fix: apps/devtools/src/relay.ts, apps/devtools/src/names.ts
- size: design
- cause: optimistic attachment without relay acknowledgment
- confidence: likely

## The history request can reload a different page from the one it marked
- where: apps/devtools/src/pair.ts:104 (pair)
- scenario: The user clicks Reload with history and immediately navigates to another origin. If the script writes the old origin's mark before navigation commits and the reload runs after the commit, the worker reloads the new origin without enabling history there. The old origin retains the mark and activates history on a later visit.
- evidence: read
- severity: low
- fix: apps/devtools/src/worker.ts
- size: design
- cause: history write and reload target different document lifetimes
- confidence: likely

## The panel can miss its initial connection status
- where: apps/devtools/src/panel.tsx:22 (App)
- scenario: The worker answers before React runs App's passive effect, for instance if the panel mount is deferred while the inspected page is already ready. The wire has no control listener yet, so an attached response with a history mark is lost. The button stays on Reload with history instead of Stop history until another attachment. The same ordering can lose the initial unreachable message.
- evidence: read
- severity: medium
- fix: apps/devtools/src/link.ts
- size: function
- cause: connection status received before subscription
- confidence: likely

## A new tab opened with an opener can inherit history without a request
- where: apps/devtools/src/start.ts:8 (startup script)
- scenario: After enabling history, the inspected page uses window.open to open a same-origin page with its opener intact. The new tab receives a copy of the opener's sessionStorage. Its startup script sees the copied mark and gives its mixes history even though the user enabled it only in the opener tab.
- evidence: read
- severity: low
- fix: apps/devtools/src/pair.ts, apps/devtools/src/worker.ts
- size: design
- cause: tab preference stored in sessionStorage copied to the new tab
- confidence: sure

## Files read

apps/devtools/src/devtools.ts
apps/devtools/src/link.ts
apps/devtools/src/names.ts
apps/devtools/src/page.ts
apps/devtools/src/pair.ts
apps/devtools/src/panel.css
apps/devtools/src/panel.tsx
apps/devtools/src/relay.ts
apps/devtools/src/start.ts
apps/devtools/src/worker.ts

<!-- done: 6 findings, files read: 10 -->
