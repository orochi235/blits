## A previous file error stays visible after a newer open request
- where: apps/playground/src/app/FileButtons.tsx:66 (FileButtons)
- scenario: Open an unreadable file, then choose a preset while the Voice tab is visible. The preset opens, but the file error stays visible indefinitely. Choosing another file also leaves the old error visible during the new read. The status should apply only to the latest open request.
- evidence: read
- severity: low
- fix: apps/playground/src/app/useComposition.ts, apps/playground/src/app/App.tsx, apps/playground/src/app/VoiceColumn.tsx
- size: design
- cause: request freshness is checked on completion but the displayed error is stored independently
- confidence: sure

## A long filename in a file error widens the Voice tab
- where: apps/playground/src/app/FileButtons.tsx:66 (FileButtons)
- scenario: Open an invalid JSON file named with a long unbroken stem, such as a generated export identifier. The status includes the stem verbatim inside VoiceColumn's single-line flex toolbar. The flex item's automatic minimum width keeps the entire stem on one line, so the Voice tab gains horizontal overflow. The error should wrap within the panel without widening the toolbar.
- evidence: read
- severity: low
- fix: apps/playground/src/app/App.module.css
- size: line
- cause: unbroken filename in a flex item with no wrapping rule
- confidence: sure

## Enabling bounds hides the norm power from scalar rule rows
- where: apps/playground/src/app/RulesPanel.tsx:134 (RulesPanel)
- scenario: Select norm for glow, then turn on bounds. The unbounded row shows norm(2), but the bounded row drops its hint entirely. The bounds fields show the clamp interval and cannot show the power, so the bounded row should still identify norm(2).
- evidence: read
- severity: low
- size: line
- cause: hint suppression treats every extra part of a bounded scalar kind as a bound
- confidence: sure

## Files read

apps/playground/src/app/FileButtons.tsx
apps/playground/src/app/Header.tsx
apps/playground/src/app/Rows.module.css
apps/playground/src/app/RulesPanel.tsx
apps/playground/src/app/VoiceColumn.tsx

<!-- done: 3 findings, files read: 5 -->
