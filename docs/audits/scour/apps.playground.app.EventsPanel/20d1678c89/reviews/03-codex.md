## A file read from a previous Voice tab can overwrite a newer file
- where: apps/playground/src/app/FileButtons.tsx:36 (FileButtons.open)
- scenario: Choose a slow file in Voice, switch to Plots and back, then choose a second file. The tab panel unmounts its children when deselected, so the new picker has its own latest-request ref. If the first read finishes last, the old picker still calls the workspace's open callback and replaces the second composition. The latest file choice should win across tab switches.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: pending requests survive picker unmount
- confidence: sure

## The booker cannot filter for an imported empty tag
- where: apps/playground/src/app/EventsPanel.tsx:212 (EventsPanel.write)
- scenario: Open a valid composition with one voice tagged `[""]` and another tagged `["lead"]`. The loader accepts the empty string and the engine's tag filters match it exactly, but the panel converts it to undefined even when tagIn resolves to the carried empty tag. Booking and draining then include both voices instead of just the empty-tag voice.
- evidence: read
- severity: low
- fix:
- size: design
- cause: empty tag shares the unfiltered value
- confidence: sure

## The project-back slider offers times older than retained history
- where: apps/playground/src/app/ReadBack.tsx:40 (ReadBack)
- scenario: With a subject picked, use the debug panel to keep stepping the playground's transport past the end of a short composition until its rolling history has expired the opening frames. The playground follows that external clock. Project back still offers the entire interval back to time zero, and selecting its oldest end produces a history error. The slider should end at the oldest time the mix can project.
- evidence: read
- severity: low
- fix:
- size: function
- cause: slider range ignores mix history horizon
- confidence: likely

## Files read

apps/playground/src/app/Events.module.css
apps/playground/src/app/EventsPanel.tsx
apps/playground/src/app/FileButtons.tsx
apps/playground/src/app/ReadBack.tsx
apps/playground/src/app/RulesPanel.tsx
apps/playground/src/app/VoiceColumn.tsx
apps/playground/src/app/ms.ts

<!-- done: 3 findings, files read: 7 -->
