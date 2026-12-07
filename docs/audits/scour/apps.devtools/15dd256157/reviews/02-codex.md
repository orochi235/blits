## Closing a panel during attachment can dispose the replacement panel's agent
- where: apps/devtools/src/pair.ts:76 (attach)
- scenario: Close the panel after its page agent is injected but before its history read returns, then reopen it. If the old attach's cleanup executes after the replacement has injected its agent, the cleanup calls the replacement's stop function through the shared page slot. The replacement panel can report attached with no agent left to answer.
- evidence: read
- severity: medium
- fix: apps/devtools/src/page.ts
- size: design
- cause: asynchronous cleanup looks up the current agent without checking ownership
- confidence: sure

## A failed newer attach can leave a superseded attach's agent running
- where: apps/devtools/src/pair.ts:80 (attach)
- scenario: A tab load starts a second attach while the first attach has a history read pending. If the second attach fails before injecting its agent and the first read succeeds, the second reports unreachable without running cleanup and the first returns as superseded. Closing the panel then has no page port to disconnect, so the first agent can remain subscribed in the live document.
- evidence: read
- severity: medium
- fix: apps/devtools/src/page.ts
- size: design
- cause: supersession assumes the newer attach installed an agent
- confidence: likely

## A dropped tab port leaves the panel reporting a working attachment
- where: apps/devtools/src/pair.ts:84 (attach)
- scenario: The inspected frame goes away after the panel connects and before a replacement page finishes loading. The disconnect callback only clears the worker's port. The panel keeps displaying its last state and accepts controls that the worker silently drops, even if no load completion follows.
- evidence: read
- severity: medium
- fix: apps/devtools/src/panel.tsx
- size: design
- cause: tab-port loss does not invalidate panel state
- confidence: sure

## An early attach response can be lost before the panel subscribes to control messages
- where: apps/devtools/src/panel.tsx:22 (App)
- scenario: The worker returns attached or unreachable before React runs App's passive effect on first mount. The wire does not replay control messages, so the failure banner is lost or the history button stays in its default state even on a marked tab. The panel protocol's initial hello does not request the control state.
- evidence: read
- severity: medium
- fix: apps/devtools/src/pair.ts, apps/devtools/src/names.ts
- size: design
- cause: one-shot control messages have no readiness handshake
- confidence: sure

## Closing a second panel also strands the first panel on the same tab
- where: apps/devtools/src/page.ts:36 (start)
- scenario: Open the panel for the same tab in two extension panel pages, as the smoke entry point allows. Both relay ports receive the agent's messages and can send it commands, but the latest hi overwrites the agent's port ID. Closing the most recently connected panel disposes the shared agent, leaving the other panel connected to a relay with no agent.
- evidence: read
- severity: medium
- fix: apps/devtools/src/relay.ts, apps/devtools/src/pair.ts
- size: design
- cause: a shared bridge uses a single last-writer lifetime owner
- confidence: sure

## Navigation during attachment can put the relay and agent in different documents
- where: apps/devtools/src/pair.ts:55 (attach)
- scenario: Open the panel as the tab navigates. If navigation commits between the successful relay injection and page injection, the relay is gone with the old document and the agent runs in the new one. The worker announces attached immediately after opening the port, even though the new document has no receiver. Until another attach succeeds, commands cannot reach the agent and there is no relay to send its cleanup notification.
- evidence: read
- severity: medium
- fix: apps/devtools/src/worker.ts, apps/devtools/src/relay.ts
- size: design
- cause: attachment uses a frame ID across awaits and has no receiver acknowledgment
- confidence: sure

## A failed reload can leave a history change applied to the next navigation
- where: apps/devtools/src/pair.ts:104 (panel message handler)
- scenario: Enable or stop history and let the storage write succeed while the reload fails. The panel reports that history could not be changed and retains its old toggle state, but the changed mark persists. A later same-origin reload applies the setting the panel reported as refused.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the history marker and reload are treated as one operation without rollback
- confidence: sure

## Reload with history leaves mixes on a shared transport unable to scrub
- where: apps/devtools/src/start.ts:9 (document-start initialization)
- scenario: Inspect an app with two mixes on an explicit transport created without history and click Reload with history. The extension sets the watch registry fallback, but resolveHistory returns the original mix history whenever opts.transport is set. The shared clock still has no tape after reload even though the panel offers Stop history, and scrubbing back cannot use the advertised ten seconds.
- evidence: read
- severity: medium
- fix: src/transport.ts
- size: design
- cause: the injected history default applies only to standalone mixes
- confidence: sure

## History writes can reload the tab even when page storage rejects them
- where: apps/devtools/src/worker.ts:21 (real.run)
- scenario: Click Reload with history on a reachable page where accessing sessionStorage throws. The injected setter has no explicit success result. When Chrome returns an injection result without a script value for the page exception, the adapter resolves undefined, indistinguishable from a successful setter. Pairing reloads the tab instead of sending the refusal.
- evidence: read
- severity: medium
- fix: apps/devtools/src/pair.ts
- size: function
- cause: the page callback has no explicit success or failure result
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
apps/devtools/src/worker.ts

<!-- done: 9 findings, files read: 10 -->
