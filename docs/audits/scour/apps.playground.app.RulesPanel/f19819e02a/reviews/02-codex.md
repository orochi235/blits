## A failed file-open message survives a successful preset or link open
- where: apps/playground/src/app/FileButtons.tsx:47 (FileButtons)
- scenario: Open a malformed JSON file from the Voice tab, then choose a valid preset in the header while staying on that tab. The preset loads, but the controls still display the old file refusal. A successful composition open should clear a refusal from the previous open attempt.
- evidence: read
- severity: low
- fix: apps/playground/src/app/App.tsx, apps/playground/src/app/VoiceColumn.tsx
- size: function
- cause: refusal state follows file results only
- confidence: sure

## File-open feedback pushes Voice actions out of the visible panel
- where: apps/playground/src/app/VoiceColumn.tsx:65 (VoiceColumn)
- scenario: At the sidebar's supported 280 px width, open a malformed file named `playground-composition-backup-2026-12-25.blits.json`. The five action buttons and the refusal occupy the same nonwrapping flex row. The filename and the buttons' minimum widths force horizontal overflow, so users have to scroll sideways to reach actions or read the refusal. The actions and feedback should fit the supported panel width.
- evidence: read
- severity: low
- fix: apps/playground/src/app/App.module.css, apps/playground/src/app/FileButtons.tsx
- size: function
- cause: status shares a nonwrapping action row
- confidence: sure

## Bounded norm loses its fold kind hint
- where: apps/playground/src/app/RulesPanel.tsx:134 (RulesPanel.numberRow)
- scenario: Set glow to norm, which shows `norm(2)`, then turn bounds on. The bounds get their own row, but the hint disappears even though the fold still uses power 2. The panel should still show the extra fold information, as described in the playground README.
- evidence: read
- severity: low
- fix:
- size: line
- cause: bounds presence suppresses every scalar kind hint
- confidence: sure

## Files read

apps/playground/src/app/FileButtons.tsx
apps/playground/src/app/Header.tsx
apps/playground/src/app/Rows.module.css
apps/playground/src/app/RulesPanel.tsx
apps/playground/src/app/VoiceColumn.tsx

<!-- done: 3 findings, files read: 5 -->
