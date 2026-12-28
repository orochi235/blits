## Leaving after canceling a reload still changes the history preference
- where: apps/devtools/src/history.ts:14 (reloadHistory)
- scenario: On a page with an unsaved-changes prompt, click Reload with history, choose Stay, then submit the form so it navigates within ten seconds. The form navigation fires the original pagehide listener and enables history on the destination even though the requested reload was canceled.
- evidence: read
- severity: medium
- fix: apps/devtools/src/pair.ts, apps/devtools/src/worker.ts
- size: design
- cause: pagehide is treated as confirmation of the requested reload
- confidence: sure

## A full sessionStorage silently defeats Reload with history
- where: apps/devtools/src/history.ts:18 (reloadHistory)
- scenario: On a page whose sessionStorage is already at quota, click Reload with history for the first time. The read succeeds, the write throws during pagehide, and the new document attaches with history still off. The panel clears the pending state and presents the same button without reporting why the change failed.
- evidence: read
- severity: medium
- fix: apps/devtools/src/pair.ts
- size: design
- cause: storage write errors are swallowed after the reload is accepted
- confidence: sure

## Closing the panel during replacement can skip cleanup of the old page
- where: apps/devtools/src/pair.ts:79 (detach)
- scenario: The inspected tab navigates while DevTools closes. If the replacement attach reaches detach after the panel port has closed but before its disconnect listener runs, posting detached can throw. The old page reference has already been cleared, so the later disconnect handler cannot close its relay port or request agent disposal.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: notification runs before teardown and can abort it
- confidence: likely

## Retrying a history change still shows the previous attempt's failure
- where: apps/devtools/src/status.ts:64 (createStatus.toggle)
- scenario: Cancel a history reload, wait for the refusal, then retry. The new request disables the button but the panel still says History could not be changed with the old reason, even while the new reload is awaiting confirmation.
- evidence: read
- severity: low
- fix: —
- size: line
- cause: the pending state retains the previous refusal
- confidence: sure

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
