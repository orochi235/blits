## Closing an old connection can dispose the replacement agent
- where: apps/devtools/src/pair.ts:76 (pair/attach)
- scenario: The panel reconnects while the old pair is waiting for its history read. If the replacement injects and the old pair then runs its cleanup, the cleanup calls the replacement's stop function from the shared page slot. The new panel can show as attached with no running agent. Cleanup should stop only the agent owned by that attach.
- evidence: read
- severity: medium
- fix: apps/devtools/src/page.ts
- size: design
- cause: cleanup resolves an unowned global stop function
- confidence: sure

## An older attach can replace the live agent during a newer attach
- where: apps/devtools/src/pair.ts:55 (pair/attach)
- scenario: A navigation overlaps initial attachment. If the older run's relay injection completes late and its page injection lands in the new document after the newer run has connected, page startup disposes the live agent. The older run then sees its stale generation and returns, leaving the replacement without the live port's initial handshake. The stale run should never replace an agent serving a newer run.
- evidence: read
- severity: medium
- fix: apps/devtools/src/worker.ts, apps/devtools/src/page.ts
- size: design
- cause: attach generation checked after page-side effects
- confidence: likely

## A failed tab connection bypasses attachment cleanup
- where: apps/devtools/src/pair.ts:82 (pair/attach)
- scenario: If the tab disappears between the history read and opening its port, a thrown connect rejects the fire-and-forget attach promise. If Chrome instead returns a port with no receiver, the code reports attached and silently clears the dead port. The panel should report the connection failure and dispose any agent left running.
- evidence: read
- severity: medium
- fix: apps/devtools/src/relay.ts
- size: function
- cause: opening a port treated as proof of attachment
- confidence: likely

## Two viewers of the same tab share and disrupt one agent
- where: apps/devtools/src/relay.ts:13 (runtime onConnect)
- scenario: Open two panel pages for the same inspected tab using the supported standalone panel entry point. The second injects over the first agent, and both relay ports forward commands to the same replacement and receive its events. Closing the second viewer then disposes the agent while the first viewer is still connected. Each viewer needs its own session or a clear single-viewer handoff.
- evidence: read
- severity: medium
- fix: apps/devtools/src/page.ts, apps/devtools/src/pair.ts
- size: design
- cause: shared unaddressed messages and last-port ownership
- confidence: sure

## The initial attach status can arrive before React listens
- where: apps/devtools/src/panel.tsx:22 (App)
- scenario: If the worker answers while the panel's initial React render or passive effects are delayed, the control message has no listener. An existing history mark then leaves the button on “Reload with history”, or a failed attachment leaves the error hidden, until another attach occurs. The panel should receive the latest status regardless of when it mounts.
- evidence: read
- severity: medium
- fix: apps/devtools/src/link.ts
- size: function
- cause: asynchronous subscription to one-shot connection status
- confidence: sure

## The panel keeps the previous page's controls after an unreachable navigation
- where: apps/devtools/src/panel.tsx:31 (App)
- scenario: Inspect a running mix and then navigate the same tab to a restricted URL such as chrome://settings. The worker reports unreachable and clears its page port, but the panel still renders the previous mix and its working-looking controls. Commands sent from those controls have no receiver. Losing the inspected page should clear or disable its controls.
- evidence: read
- severity: medium
- size: function
- cause: unreachable status only updates the banner
- confidence: sure

## The history indicator accepts values that startup ignores
- where: apps/devtools/src/pair.ts:62 (pair/attach)
- scenario: If a page's stored history mark is a negative numeric string, the panel reads it as active and offers “Stop history”. Startup adds history only for values greater than zero. Both should interpret the same stored mark consistently.
- evidence: read
- severity: low
- fix: apps/devtools/src/names.ts, apps/devtools/src/start.ts
- size: function
- cause: different validity rules for the same storage value
- confidence: sure

## Failed agent startup can leave watch hooks in the inspected page
- where: apps/devtools/src/page.ts:18 (start)
- scenario: A page already has a sole mix with a subject whose naming callback throws. Agent construction registers its registry listener and hooks the mix before enumerating subject labels. The throw prevents startup from publishing a stop function, so closing or reopening DevTools cannot remove the partially installed hooks. Startup should roll back subscriptions and hooks when initialization fails.
- evidence: read
- severity: medium
- fix: packages/panel/src/agent.ts
- size: function
- cause: cleanup only available after fallible initialization
- confidence: sure

## Repeated clicks queue separate history reloads
- where: apps/devtools/src/panel.tsx:36 (App)
- scenario: Double-click “Reload with history” before the new page attaches. Both clicks send the same history request and each successful write calls tabs.reload, so the second reload can restart the first navigation and repeat page startup. The button should treat the in-flight change as a single operation.
- evidence: read
- severity: low
- fix: apps/devtools/src/pair.ts
- size: function
- cause: no pending history operation state
- confidence: sure

## The docked panel clips its lower content in short DevTools panes
- where: apps/devtools/src/panel.css:1 (.dt-root)
- scenario: Dock DevTools at the bottom and reduce its content pane below 200 px. The docked panel inherits the floating panel's 200 px minimum height and the extension page hides overflow. The lists and plots therefore extend below the viewport, where their lower content is clipped instead of fitting the pane and scrolling inside it.
- evidence: read
- severity: low
- fix: packages/panel/src/ui/panel.css
- size: line
- cause: docked layout inherits floating minimum height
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

<!-- done: 10 findings, files read: 10 -->
