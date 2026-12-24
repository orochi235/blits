## An imported empty tag cannot be selected for booking and draining
- where: apps/playground/src/app/EventsPanel.tsx:212 (EventsPanel)
- scenario: Open a composition with a voice tagged `""` and another voice without that tag. The file loader accepts empty strings in tags and the engine matches them literally. The booker field uses the empty string for both the exact tag and the all-voices choice, so clearing the field subscribes to both voices and there is no way to subscribe to just the tagged one.
- evidence: read
- severity: low
- fix:
- size: design
- cause: empty tag doubles as the unfiltered selection
- confidence: sure

## An older file read can overwrite a newer open after switching tabs
- where: apps/playground/src/app/FileButtons.tsx:26 (FileButtons)
- scenario: Choose a file whose read is still pending, switch from Voice to Events and back, then open a second file. The inactive tab unmounts its contents, so the two reads belong to different FileButtons instances. If the first read finishes last, its instance-local request check still passes and its callback opens the first file over the second.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: pending requests survive the lifetime of their request counter
- confidence: sure

## The project-back slider offers times older than retained history
- where: apps/playground/src/app/ReadBack.tsx:40 (ReadBack)
- scenario: With the debug panel controlling the playground mix, advance beyond the composition's retained history window. The playground follows the external clock, and the slider still offers a reach of the entire mix time back to zero. Moving it toward the oldest end asks project for a time before mix.horizon and produces a history error instead of a reading. The available reach should end at the retained history boundary.
- evidence: read
- severity: low
- fix:
- size: function
- cause: slider range uses elapsed time instead of history horizon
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
