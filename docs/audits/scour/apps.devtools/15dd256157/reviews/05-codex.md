## A closed pairing can tear down the agent of a newly opened panel
- where: apps/devtools/src/pair.ts:77 (attach)
- scenario: Close the panel while its injected agent's history read is pending, then reopen it and let the replacement attach before the old read settles. The old attach calls end(), which invokes whichever stop function currently occupies PAGE_KEY and silences the new panel. Cleanup should target the agent created by the closing pairing.
- evidence: read
- severity: medium
- fix: apps/devtools/src/page.ts, apps/devtools/src/worker.ts
- size: design
- cause: teardown targets a shared slot without checking ownership
- confidence: sure

## Attachment can be reported successful after navigation drops the tab port
- where: apps/devtools/src/pair.ts:84 (attach)
- scenario: A frame is replaced after the history read and before tabs.connect reaches the relay, or a tab is discarded after pairing. The tab port disconnects, but the worker only clears its local port. The panel can keep its old mixes and send commands that the worker drops. It should lose the stale state and either reconnect or report that the frame is unavailable.
- evidence: read
- severity: medium
- fix: apps/devtools/src/panel.tsx
- size: design
- cause: tab-port disconnect has no panel notification or recovery
- confidence: sure

## Two panels on one tab share one agent but can tear it down independently
- where: apps/devtools/src/page.ts:37 (start)
- scenario: Open the normal DevTools panel and also open the extension's panel page for the same tab using its supported tab query parameter. Both receive agent events. Close the panel that connected last and its bye disposes the shared agent while the earlier panel is still connected. The remaining panel should continue to inspect the tab.
- evidence: read
- severity: low
- fix: apps/devtools/src/relay.ts, apps/devtools/src/pair.ts
- size: design
- cause: one last-seen port owns an agent shared by all ports
- confidence: sure

## The history marker is interpreted differently at page startup and attachment
- where: apps/devtools/src/pair.ts:62 (attach)
- scenario: The page's session storage contains a marker value of "-1". Startup skips the history default because the value is not positive, but attachment reports history enabled and shows Stop history. Both paths should agree on whether the stored value enables recording.
- evidence: read
- severity: low
- fix: apps/devtools/src/start.ts
- size: line
- cause: truthiness check differs from positivity check
- confidence: sure

## The panel can miss the worker's initial attachment status
- where: apps/devtools/src/panel.tsx:22 (App)
- scenario: On a cold panel load, the worker answers while React's first render or passive effects are still pending. The control message reaches wireSource, which ignores it, before App subscribes. With history already marked, the button starts in the wrong state and its first click reloads with history again. An early unreachable message is likewise lost. Attachment status should be retained until App can read it.
- evidence: read
- severity: medium
- fix: apps/devtools/src/link.ts
- size: function
- cause: connection starts before non-replayed status subscription
- confidence: sure

## Navigation between the two injections can leave an agent running without a relay
- where: apps/devtools/src/pair.ts:55 (attach)
- scenario: Open the panel during navigation. The isolated relay is injected in the old document, but the main-world agent goes into the new document. Both calls target frame 0 and can succeed. The tab port has no receiver in the new document, so its disconnect does not produce a bye there. The agent keeps its subject timer and registry subscription until a later attach replaces it or the document unloads. Attachment should bind both injections and the connection to the same document and clean up on failure.
- evidence: read
- severity: medium
- fix: apps/devtools/src/worker.ts, apps/devtools/src/page.ts
- size: design
- cause: multi-step attachment targets a reused frame ID
- confidence: likely

## A failed reload leaves the history preference modified
- where: apps/devtools/src/pair.ts:104 (pair)
- scenario: A history request successfully writes or clears the marker, then the reload rejects. The UI reports that history could not be changed and keeps its previous button state, but the next manual reload applies the changed marker. The UI should report the saved preference and failed reload separately, or restore the prior preference.
- evidence: read
- severity: low
- fix: apps/devtools/src/panel.tsx, apps/devtools/src/names.ts
- size: function
- cause: storage write and reload share one failure result
- confidence: sure

## A history toggle can modify one document and reload another
- where: apps/devtools/src/pair.ts:104 (pair)
- scenario: Click Reload with history on one origin, then navigate the inspected tab to another origin before the storage write settles. The write can leave a marker on the old origin while tabs.reload reloads the newly visited site, where history stays off. The action should apply to the document the user requested or stop when that document is replaced.
- evidence: read
- severity: low
- fix: apps/devtools/src/worker.ts
- size: design
- cause: reload is addressed by tab ID after a document-scoped mutation
- confidence: sure

## A short docked viewport clips the bottom of the panel
- where: apps/devtools/src/panel.css:1 (.dt-root)
- scenario: Shrink bottom-docked DevTools until the extension viewport is below 200 pixels. The docked panel inherits the base window's 200-pixel minimum height and cannot shrink to fit, while panel.html hides overflow on the viewport. The lower part of the panel is clipped without page scrolling. The docked view should fit its available height and let its content scroll.
- evidence: read
- severity: low
- fix: packages/panel/src/ui/panel.css
- size: line
- cause: floating-window minimum height survives in docked mode
- confidence: sure

## A nonfinite history marker can make the recorder retain unbounded history
- where: apps/devtools/src/start.ts:9 (document-start initialization)
- scenario: The stored duration is "Infinity". The positive-number check accepts it as the default duration for mixes and transports. Their retention cutoff becomes negative infinity, so recorded history can accumulate for the lifetime of a long-running app. The history marker should accept only positive finite durations.
- evidence: read
- severity: low
- fix: apps/devtools/src/pair.ts
- size: line
- cause: duration check does not require a finite value
- confidence: sure

## The window relay forwards malformed protocol messages into uncaught exceptions
- where: apps/devtools/src/relay.ts:14 (up)
- scenario: A page script or a mismatched bridge version emits a tagged upward message whose string is not valid panel protocol JSON. The relay passes it to the panel, where wireSource parses it synchronously and throws in the port listener. Invalid bridge traffic should be dropped without throwing in the panel.
- evidence: read
- severity: low
- fix: apps/devtools/src/link.ts, apps/devtools/src/panel.tsx
- size: function
- cause: the relay checks the string type without validating the envelope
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
