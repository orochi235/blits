## The booked table leaves the clock of its "when" column ambiguous
- where: apps/playground/src/app/EventsPanel.tsx:170 (BOOKED)
- scenario: Enable the booker's own clock and jump it by 500 ms. The booked table still labels the timestamp just "when", alongside a lateness value measured in host milliseconds and a marks table measured on the host clock. A reader comparing when a mark occurs and when it was booked cannot tell from the column labels that "when" is on the booker's clock while "late by" is on the host clock.
- evidence: read
- severity: low
- size: line
- cause: clock domains omitted from booking timestamp labels
- confidence: sure

## An imported empty tag cannot be selected for booking and draining
- where: apps/playground/src/app/EventsPanel.tsx:212 (EventsPanel)
- scenario: Open a composition with tags [""] on one voice and ["sound"] on another. The file loader accepts both. Neither entering the empty tag nor entering whitespace that tagIn resolves to that tag can book and drain only the first voice. The fallback converts the empty tag into undefined, which subscribes to all voices.
- evidence: read
- severity: low
- size: design
- cause: empty tag and no filter share the same representation
- confidence: sure

## A pending file read can replace a composition opened after it
- where: apps/playground/src/app/FileButtons.tsx:26 (FileButtons.open)
- scenario: Select a valid JSON file whose read takes time, then choose a preset from the header before the read finishes. Choosing the preset opens it immediately, but only another file selection changes latest.current. When the read resolves, onOpen replaces the newer preset with the file. An older pending open should lose to a newer open even when they come from different controls.
- evidence: read
- severity: low
- fix: apps/playground/src/app/App.tsx, apps/playground/src/app/VoiceColumn.tsx
- size: design
- cause: open request ordering is local to the file picker
- confidence: sure

## Files read

apps/playground/src/app/Events.module.css
apps/playground/src/app/EventsPanel.tsx
apps/playground/src/app/FileButtons.tsx
apps/playground/src/app/ReadBack.tsx
apps/playground/src/app/RulesPanel.tsx
apps/playground/src/app/VoiceColumn.tsx
apps/playground/src/app/ms.ts

<!-- done: 3 findings, files read: 7 -->
