## An unanswered handshake leaves the panel waiting and retains the pending port
- where: apps/devtools/src/pair.ts:145 (attach)
- scenario: The tab port connects but the agent never echoes its token → the panel never receives an attach or failure status. Closing the panel or starting another attach also leaves the pending port connected because only acknowledged ports are saved in page. The pair should time out the handshake and close pending ports when superseded or torn down.
- evidence: read
- severity: medium
- size: function
- cause: pending port and handshake lifetime are untracked
- confidence: sure

## A canceled history reload permanently disables the history button
- where: apps/devtools/src/pair.ts:183 (pair)
- scenario: On a page with unsaved changes, click Reload with history and cancel the browser's leave confirmation → location.reload() returns without throwing, the mark stays changed, and both the worker and panel remain in changing state. A canceled change should release the button and reconcile the stored mark.
- evidence: read
- severity: medium
- fix: apps/devtools/src/status.ts
- size: design
- cause: reload initiation is treated as guaranteed navigation
- confidence: sure

## A repeat attach leaves the old controls live after disconnecting their page
- where: apps/devtools/src/pair.ts:92 (attach)
- scenario: Open DevTools while a slow page is still loading, let the first attach complete, then let the load-complete event start a second attach → the old port is disconnected locally but the panel still renders the attached controls until the new acknowledgment arrives. Pause or seek during that window is discarded by the worker. The panel should stop offering controls as soon as the old route is retired.
- evidence: read
- severity: medium
- size: line
- cause: port retirement does not publish a state change
- confidence: sure

## Two panels inspecting the same document share and tear down each other's agent
- where: apps/devtools/src/page.ts:19 (start)
- scenario: Open a second panel connection for the same tab, for example by opening the extension's supported panel.html?tab= entry point while the DevTools panel is open → the second start disposes the first agent without retiring the first connection. Both panels receive the replacement agent's events and can command it because the relay broadcasts uplink messages and the page accepts downlink commands from any port. Closing the second panel then disposes the only agent while the first panel still shows attached. Each connection needs isolated routing and ownership, or the replaced panel needs an explicit handoff.
- evidence: read
- severity: medium
- fix: apps/devtools/src/relay.ts, apps/devtools/src/pair.ts
- size: design
- cause: one document-wide agent on a bridge shared by every port
- confidence: sure

## A failed initial subscription leaks the partially started page agent
- where: apps/devtools/src/page.ts:32 (start)
- scenario: A mix's labelOf callback succeeds during agent creation but throws when serve immediately subscribes and reads the labels again → serve has already registered its window listener, but the exception prevents both stop and live from being assigned. The worker's token cleanup cannot reach that agent, leaving its interval, registry and mix watchers, and message listener behind. Startup should roll back both the subscription and the agent if either setup step fails.
- evidence: read
- severity: low
- fix: packages/panel/src/wire.ts
- size: function
- cause: startup records cleanup only after the initial subscription succeeds
- confidence: sure

## A history failure from the previous document can clear a newer request
- where: apps/devtools/src/pair.ts:183 (pair)
- scenario: A history script request is in flight while the tab navigates, and its failure arrives after the new document attaches → tell publishes the old document's error as if it applied to the new one. If the user already clicked the history button again, the stale response also clears the newer request's pending flag in both the worker and panel. A result should affect only the request and attachment that issued it.
- evidence: read
- severity: low
- size: function
- cause: asynchronous history replies are unscoped
- confidence: likely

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
apps/devtools/src/status.ts
apps/devtools/src/worker.ts
<!-- done: 6 findings, files read: 11 -->
