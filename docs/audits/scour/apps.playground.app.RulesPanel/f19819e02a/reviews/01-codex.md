## A successful preset or shared-link open can leave an old file error on screen
- where: apps/playground/src/app/FileButtons.tsx:32 (FileButtons)
- scenario: Open an invalid JSON file in the Voice tab, then select a valid preset from the header while staying on that tab. The preset opens, but the status next to the file buttons still reports the previous file as refused. The same happens when a valid shared hash opens in place. The status should clear when the failed request is superseded.
- evidence: read
- severity: low
- fix: apps/playground/src/app/VoiceColumn.tsx, apps/playground/src/app/App.tsx, apps/playground/src/app/useComposition.ts
- size: function
- cause: refusal state is scoped to the mounted controls instead of the open request
- confidence: sure

## The fold rule row hides the norm power as soon as bounds are enabled
- where: apps/playground/src/app/RulesPanel.tsx:134 (numberRow)
- scenario: Choose norm for scale and enable bounds. Before enabling bounds the hint identifies norm(2), which explains how the voices combine. Afterwards the hint disappears and the bounds row only shows the two limits. The power still affects the fold and should still be shown, as the playground README describes for kinds that say more than the rule.
- evidence: read
- severity: low
- size: line
- cause: the hint suppresses every bounded scalar kind, including kinds that carry information beyond the bounds
- confidence: sure

## The file buttons overflow the Voice toolbar at supported sidebar widths
- where: apps/playground/src/app/VoiceColumn.tsx:65 (VoiceColumn)
- scenario: Drag the sidebar to its supported 280 px minimum. Add voice, add group, share, save, and open all compete for one unwrapped row. Their labels, padding, and gaps exceed the available width, so reaching the rightmost actions requires horizontal scrolling. A file refusal adds another item to the same row. The toolbar should wrap so the actions remain visible at the supported width.
- evidence: read
- severity: low
- fix: apps/playground/src/app/App.module.css
- size: line
- cause: the toolbar uses a single flex line regardless of sidebar width
- confidence: likely

## Opening a different file with the same voice ID carries over the old key selection
- where: apps/playground/src/app/VoiceColumn.tsx:143 (VoiceColumn)
- scenario: Save two versions of a composition with the same keys voice but different stops. In the first, select a key on a channel that exists in both versions, then open the second file while that voice is selected. The file open preserves the selected voice ID, and the patch panel keeps its local channel and key index because its React key only uses that ID. The timeline selects the key at that index in the new file even though it belongs to a different opening. The new file should start with no selected key.
- evidence: read
- severity: low
- fix: apps/playground/src/app/App.tsx
- size: function
- cause: patch panel identity omits the composition opening
- confidence: sure

## Files read

apps/playground/src/app/FileButtons.tsx
apps/playground/src/app/Header.tsx
apps/playground/src/app/Rows.module.css
apps/playground/src/app/RulesPanel.tsx
apps/playground/src/app/VoiceColumn.tsx

<!-- done: 4 findings, files read: 5 -->
