## The marks table breaks the documented newest-first ordering
- where: apps/playground/src/app/EventsPanel.tsx:76 (marksNear)
- scenario: Open the Events tab early in the “marks and hits” preset while both past and upcoming marks are visible. The table puts past rows first in descending time and then upcoming rows in ascending time. The Events row in the playground README promises newest-first ordering. The documentation should describe the two partitions if the near-future order is intentional.
- evidence: read
- severity: low
- fix: apps/playground/README.md
- size: line
- cause: future marks added in score order without updating the README
- confidence: sure

## Sending a structured error hides its diagnostic fields
- where: apps/playground/src/app/EventsPanel.tsx:98 (eventValue)
- scenario: In the playground's editable fn step, send a diagnostic with `set.send(Object.assign(new Error("late"), { pass: set.pass }))` using the same send path as the “marks and hits” preset. The Sent cell shows only `Error: late`, so errors on different passes appear identical even though the payload has an enumerable pass field.
- evidence: read
- severity: low
- fix: apps/playground/src/app/EventsPanel.tsx
- size: function
- cause: error flattened to its message before traversing its fields
- confidence: sure

## An anchor on an empty announcement cannot be released from the live Events panel
- where: apps/playground/src/app/EventsPanel.tsx:267 (EventsPanel)
- scenario: Set a top-level voice's placement to `{"start":{"with":""}}`, which the placement editor accepts. An authored announcement with an empty name can release it, and the engine accepts the same name in a live announcement. Clearing the live announce field disables the button, leaving that voice waiting.
- evidence: read
- severity: low
- fix: apps/playground/src/app/EventsPanel.tsx
- size: line
- cause: the live button excludes a name accepted by the editor and engine
- confidence: sure

## The project-back slider can stop short of the oldest retained frame
- where: apps/playground/src/app/ReadBack.tsx:74 (ReadBack)
- scenario: Pause with 110 ms of retained history and press End on the project-back range. Its minimum is 0 and its step is about 16.67 ms, so the native range can reach 100 ms but cannot select 110 ms. The oldest retained pose should be available at the end of the slider even when the host frame interval is uneven.
- evidence: read
- severity: low
- fix: apps/playground/src/app/ReadBack.tsx
- size: function
- cause: slider step grid does not include its maximum
- confidence: likely

## Files read
apps/playground/src/app/Events.module.css
apps/playground/src/app/EventsPanel.tsx
apps/playground/src/app/FitSteps.tsx
apps/playground/src/app/PanelTabs.module.css
apps/playground/src/app/PanelTabs.tsx
apps/playground/src/app/ReadBack.tsx
apps/playground/src/app/WeightField.tsx
apps/playground/src/app/drafting.ts
apps/playground/src/app/ms.ts

<!-- done: 4 findings, files read: 9 -->
