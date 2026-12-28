## A canceled history reload can change the preference on an unrelated navigation
- where: apps/devtools/src/history.ts:26 (reloadHistory)
- scenario: On a page with an unsaved-changes confirmation, click Reload with history and cancel the reload. Within the ten-second window, follow a same-origin link and accept the confirmation for leaving. That navigation fires the still-armed pagehide listener and turns on history for the destination and future reloads even though the reload that requested the change was canceled. The later navigation should leave the preference alone.
- evidence: read
- severity: medium
- fix: apps/devtools/src/pair.ts
- size: design
- cause: any pagehide is treated as completion of the requested reload
- confidence: sure

## A full sessionStorage makes Reload with history silently do nothing
- where: apps/devtools/src/history.ts:18 (reloadHistory)
- scenario: On a same-origin app that has filled its sessionStorage quota and has no history mark, click Reload with history. The storage read succeeds, but adding the mark during pagehide throws QuotaExceededError. The catch discards it, the worker sees the reload as successful, and the replacement document shows Reload with history again without explaining that the preference could not be saved. The panel should report the failed write.
- evidence: read
- severity: low
- fix: apps/devtools/src/pair.ts
- size: design
- cause: deferred storage write errors are discarded
- confidence: sure

## A slow successful reload can time out and lose the requested history change
- where: apps/devtools/src/history.ts:20 (reloadHistory)
- scenario: Click Reload with history on a page whose reload takes more than ten seconds to receive the new HTML, leaving the original document active. The page timer removes the listener before pagehide, and the worker's timer reports that the reload was canceled. The reload can then commit normally with no history mark. A successful reload should apply the requested preference even when the response is slow.
- evidence: read
- severity: medium
- fix: apps/devtools/src/pair.ts
- size: design
- cause: elapsed time is treated as evidence that navigation was canceled
- confidence: sure

## A queued command from the previous port can run on the replacement agent
- where: apps/devtools/src/page.ts:34 (start)
- scenario: Send a command such as Pick on the page and close DevTools while the relay's window message is queued. Reopen DevTools on the same document. If the replacement starts before that queued message is delivered, its serve listener processes the old port's command, even before the replacement receives its own token. The new panel can inherit a pick armed by the closed panel. The relay supplies the port ID on each message, so commands should reach only the agent that owns that port.
- evidence: read
- severity: low
- fix:
- size: function
- cause: only teardown checks port ownership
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

<!-- done: 4 findings, files read: 12 -->
