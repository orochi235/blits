## A full sessionStorage silently defeats Reload with history
- where: apps/devtools/src/history.ts:17 (reloadHistory)
- scenario: Open the panel on an app that has filled its origin's sessionStorage and click Reload with history → getItem succeeds, setItem throws in pagehide, the exception is swallowed, and the replacement document attaches with no fallback or refusal. The panel should report that history could not be enabled.
- evidence: read
- severity: medium
- fix: apps/devtools/src/pair.ts
- size: design
- cause: storage write errors discarded after reload acceptance
- confidence: sure

## A canceled reload can change the preference on a later navigation
- where: apps/devtools/src/history.ts:15 (reloadHistory)
- scenario: Click Reload with history on an editing page with a beforeunload confirmation, cancel the reload, then leave the page via an ordinary link within ten seconds and accept the confirmation → the later navigation's pagehide writes the fallback mark from the canceled reload. The preference should stay as it was when the reload was canceled.
- evidence: read
- severity: medium
- fix: apps/devtools/src/pair.ts
- size: design
- cause: pagehide listener is tied to a timeout rather than the requested navigation
- confidence: sure

## A history preference can follow an opener into a new tab
- where: apps/devtools/src/start.ts:9 (document startup)
- scenario: Enable history in a tab, then open a same-origin window with an opener using window.open → Chrome copies the opener's sessionStorage into the new browsing context, and start.js installs the fallback in the new tab before its panel has requested it. The documented preference belongs to the tab that enabled it.
- evidence: read
- severity: low
- fix: apps/devtools/src/history.ts, apps/devtools/src/pair.ts
- size: design
- cause: sessionStorage marks are inherited by new windows with an opener
- confidence: sure

## A retry continues to display the previous history failure
- where: apps/devtools/src/status.ts:64 (toggle)
- scenario: Cancel a history reload, wait for the refusal, then click Reload with history again → the second request disables the button while the previous failure stays visible throughout the retry. Starting a fresh request should clear the previous response.
- evidence: read
- severity: low
- fix: 
- size: line
- cause: toggle carries the previous refusal into the pending state
- confidence: sure

## A failed detach notification can skip closing the page port
- where: apps/devtools/src/pair.ts:79 (detach)
- scenario: A replacement document finishes loading while the previous attachment is still recorded, and the user closes DevTools before the worker receives the panel port's disconnect event → if posting detached throws on the closed panel port, detach exits before disconnecting the page port or ending its agent. The eventual panel disconnect handler sees page already cleared and cannot finish that teardown.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: notification precedes resource cleanup after the attachment reference is cleared
- confidence: likely

## The reconnect token ordering resets when the worker makes a new pairing
- where: apps/devtools/src/page.ts:19 (start)
- scenario: A panel disconnects with its start injection outstanding and reconnects to the same document. If the new pairing starts and acknowledges before the outstanding start runs, the old start replaces the live agent because the pairings have different token prefixes. The old pairing's cleanup then ends its own agent, leaving the new panel marked attached with no agent. The token and ack guard orders starts within one pairing and does not reject this late start across pairings.
- evidence: read
- severity: medium
- fix: apps/devtools/src/pair.ts
- size: design
- cause: attach generations are scoped to each pairing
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

<!-- done: 6 findings, files read: 12 -->
