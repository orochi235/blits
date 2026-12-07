## A failed tab connection can leave the page agent running
- where: apps/devtools/src/pair.ts:82 (attach)
- scenario: Close or navigate the inspected tab between script execution and opening the frame port → a synchronous connect failure escapes the attach handler, and a port that disconnects without reaching the relay only clears the worker's pointer. The panel can miss the error or receive "attached" without a receiver, and any surviving injected agent never gets teardown. Attachment should be confirmed by the relay or fail with cleanup and an unavailable status.
- evidence: read
- severity: medium
- fix: apps/devtools/src/relay.ts, apps/devtools/src/panel.tsx
- size: design
- cause: port creation treated as confirmed attachment
- confidence: sure

## Closing an old panel during attachment can stop the newly opened panel's agent
- where: apps/devtools/src/pair.ts:76 (attach)
- scenario: Close a panel after page.js goes in but while the history read is outstanding, then reopen it and let the replacement inject page.js before the old cleanup runs → the old cleanup resolves PAGE_KEY at execution time and stops the replacement agent. The new port can stay connected with no agent behind it. Closing the original panel should dispose only its own agent.
- evidence: read
- severity: medium
- fix: apps/devtools/src/page.ts
- size: design
- cause: unscoped cleanup of a shared agent slot
- confidence: sure

## An overtaken attach can still replace the agent after the winning attach connects
- where: apps/devtools/src/pair.ts:55 (attach)
- scenario: Open the panel as the tab finishes loading, starting two attaches. If the first relay injection completes late, the second attach can install its agent and connect before the first attach injects page.js → the first replaces the working agent and then skips connecting. The replacement missed the existing port's hi, so closing the panel leaves its timer and listeners running. The overtaken attach should be prevented from replacing the current agent.
- evidence: read
- severity: medium
- fix: apps/devtools/src/page.ts
- size: design
- cause: generation check after agent replacement
- confidence: likely

## Two panel connections share one agent and closing the newer panel disables the older one
- where: apps/devtools/src/relay.ts:13 (runtime.onConnect listener)
- scenario: Open two panel pages for the same inspected tab. The second injection replaces the first agent, but both relay ports still forward the same events and both send commands to the replacement. Closing the second panel sends the latest bye, which ends the only agent while the first panel stays connected. Each live panel needs a working connection or an explicit replacement notice.
- evidence: read
- severity: medium
- fix: apps/devtools/src/page.ts, apps/devtools/src/pair.ts
- size: design
- cause: broadcast traffic and single-port agent ownership
- confidence: sure

## Navigating to an inaccessible page leaves the previous page's controls active
- where: apps/devtools/src/panel.tsx:31 (App)
- scenario: Inspect and pause a mix, then navigate the tab to a page where Chrome disallows injection → the unreachable banner appears, but the mounted panel still shows the previous mix and hold state and accepts commands that cannot reach it. The UI should clear or disable the stale inspection state when the target becomes unavailable.
- evidence: read
- severity: medium
- size: function
- cause: unavailable status updates only the banner
- confidence: sure

## An initial attachment status can arrive before the panel subscribes
- where: apps/devtools/src/panel.tsx:14 (panel initialization)
- scenario: Open the panel for a tab that already has the history mark while the panel's first commit or passive effects are delayed → the worker can send attached before App's wire listener exists. The later Panel subscription requests agent data only, so the history button stays on Reload with history until the next attachment. Initial status should be retained or requested when App subscribes.
- evidence: read
- severity: medium
- fix: apps/devtools/src/link.ts
- size: function
- cause: connection starts before status subscription
- confidence: likely

## A rejected storage write can still trigger a reload
- where: apps/devtools/src/pair.ts:98 (pair history message handler)
- scenario: Click Reload with history on a page where storage access is blocked or the quota is exhausted → the injected function throws, but Chrome can resolve executeScript without a usable return value for an in-page exception. The worker treats that the same as the callback's successful void result and reloads without setting history. The write needs an explicit result so failure reaches the panel and prevents the reload.
- evidence: read
- severity: medium
- size: function
- cause: successful void and missing injection result are indistinguishable
- confidence: likely

## Repeated history clicks can reload the inspected tab multiple times
- where: apps/devtools/src/panel.tsx:36 (App)
- scenario: Double-click Reload with history while the page is still loading → both clicks use the same history state and each starts its own write and reload. A slow first reload can be interrupted by the second. The panel should accept one history change until its outcome arrives.
- evidence: read
- severity: low
- fix: apps/devtools/src/pair.ts
- size: function
- cause: no pending history request state
- confidence: sure

## A negative history mark shows Stop history even though startup installs none
- where: apps/devtools/src/pair.ts:62 (attach)
- scenario: Inspect an origin with a stale or manually changed history mark of "-1" → startup requires a positive value and installs nothing, but attachment reports -1 and the button offers Stop history. The readback and startup should agree on whether the mark enables history.
- evidence: read
- severity: low
- fix: apps/devtools/src/start.ts, apps/devtools/src/names.ts
- size: function
- cause: inconsistent storage mark validation
- confidence: sure

## A same-origin tab opened with an opener inherits the history opt-in
- where: apps/devtools/src/start.ts:8 (startup script)
- scenario: Turn on history, then open a same-origin document in a new tab with window.open and retain the opener → the new tab starts with a copy of the opener's session storage, so its mixes get debugger history without that tab opting in. The document-start check should honor the inspected tab's preference.
- evidence: read
- severity: low
- fix: apps/devtools/src/pair.ts, apps/devtools/src/worker.ts
- size: design
- cause: copied session storage used as tab identity
- confidence: sure

## The history button can change the setting for a different origin during navigation
- where: apps/devtools/src/pair.ts:95 (pair history message handler)
- scenario: Enable history at origin A, then navigate to origin B, where an earlier visit also left history enabled. Click the still-visible Stop history button after B commits but before the worker reattaches on load completion → the write runs against B and clears B's setting, then reloads B. The action should apply to the document whose history state the button represents or be refused if that document has changed.
- evidence: read
- severity: medium
- fix: apps/devtools/src/worker.ts, apps/devtools/src/panel.tsx
- size: design
- cause: history request targets the tab without binding it to a document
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

<!-- done: 11 findings, files read: 10 -->
