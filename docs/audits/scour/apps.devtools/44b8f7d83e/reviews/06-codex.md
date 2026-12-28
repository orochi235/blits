## Canceling a history reload can change the preference on the next navigation
- where: apps/devtools/src/history.ts:26 (reloadHistory)
- scenario: Click Reload with history on an app with an unsaved-changes confirmation, cancel the reload, then immediately follow an ordinary same-origin link and confirm that navigation. The canceled reload's listener saves the opt-in on the link's pagehide, so the destination gets a history fallback even though the requested reload was canceled.
- evidence: read
- severity: medium
- size: design
- cause: any pagehide commits the pending preference
- confidence: sure

## A slow reload confirmation can discard a history change the user accepts
- where: apps/devtools/src/history.ts:20 (reloadHistory)
- scenario: Click Stop history on an app that asks for confirmation before leaving, take more than ten seconds to decide, then approve. The outgoing document's expiry is overdue and can remove the pagehide handler before navigation commits. The reloaded document keeps the fallback even though the user approved the reload.
- evidence: read
- severity: medium
- fix: apps/devtools/src/pair.ts
- size: design
- cause: elapsed time substitutes for the navigation outcome
- confidence: likely

## Full session storage silently defeats Reload with history
- where: apps/devtools/src/history.ts:19 (reloadHistory)
- scenario: A site already fills its session storage quota. Reading the preference succeeds, but writing the new key during pagehide throws. The error is swallowed, the worker forgets the request when the port closes, and the panel comes back offering Reload with history again without reporting the failure.
- evidence: read
- severity: medium
- fix: apps/devtools/src/pair.ts
- size: design
- cause: deferred storage failure never reaches the requester
- confidence: sure

## A disappearing panel can interrupt teardown of the old page during navigation
- where: apps/devtools/src/pair.ts:79 (detach)
- scenario: Close DevTools as the worker attaches to a replacement document, after the old panel port has disconnected at Chrome's end but before the worker has handled its disconnect event. If posting the detached notification throws, detach has already cleared page and never disconnects the old page port or ends its agent. The later panel disconnect handler cannot retry that teardown.
- evidence: read
- severity: medium
- size: function
- cause: notification runs before resource cleanup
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
