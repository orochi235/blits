## An older file read can replace a newer import after switching tabs
- where: apps/playground/src/app/FileButtons.tsx:32 (FileButtons.open)
- scenario: Open a slow-to-read composition from Voice, switch to Plots, then return to Voice and open a smaller composition → the newer file can load first, then the old read can overwrite it. The inactive tab unmounts FileButtons and the remounted instance has a separate request counter, so the first instance's pending callback still passes its own check and calls the shared composition editor.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: asynchronous completion outlives its request counter's component instance
- confidence: sure

## Enabling offset bounds hides the vector fold kind
- where: apps/playground/src/app/RulesPanel.tsx:134 (RulesPanel.numberRow)
- scenario: With the default offset rule, turn on bounds → the row loses its kind hint and shows only the rule name and bounds. The bounds row only lists endpoints, so the panel stops showing that offset is folded axis by axis as a two-component vector, contrary to the fold rules description in apps/playground/README.md.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the hint condition treats every bounded channel as fully described by its rule and bounds
- confidence: sure

## The patch ruler offers seeking when the selected voice has no handle
- where: apps/playground/src/app/VoiceColumn.tsx:147 (VoiceColumn)
- scenario: Select a keys voice omitted from the mix because its name duplicates another voice's, then drag the patch timeline's ruler → the ruler offers scrubbing, but the playhead stays at zero because Player.live returns without a handle. The ruler should be read-only for seeking until the voice can be cued.
- evidence: read
- severity: low
- fix: apps/playground/src/app/PatchPanel.tsx
- size: function
- cause: the seek callback is supplied unconditionally and PatchPanel always wraps it for Timeline
- confidence: sure

## Files read
apps/playground/src/app/FileButtons.tsx
apps/playground/src/app/RulesPanel.tsx
apps/playground/src/app/VoiceColumn.tsx

<!-- done: 3 findings, files read: 3 -->
