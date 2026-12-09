## A glide bounds draft makes its saved composition impossible to reopen
- where: apps/playground/src/blits/load.ts:96 (patch)
- scenario: On a default offset glide, enter the valid bounds literal `[[-40,-40],[40,40]]`. PatchPanel's parser stores nested arrays as an expression object, and the normal edit and save paths preserve it. The bounds-specific loader rejects that object, so loading the exported file or opening its share link rejects the entire composition. The editor should recognize the vector literal, and drafts already saved with an expression in that field should reopen for correction as other motion option drafts do.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/PatchPanel.tsx
- size: function
- cause: editor and loader disagree on the saved representation of bounds
- confidence: sure

## Removing a group's tag or custom mark can strand an existing anchor
- where: apps/playground/src/blits/groupEdits.ts:149 (setGroup)
- scenario: Give a group the tag `lead`, then anchor a sibling voice with `{"start":{"with":{"tag":"lead"}}}` while that group is the sole match. Remove the tag using the group panel. The edit commits, and the voice loses its start target. Removing a sole custom mark that a voice anchors to has the same effect. Renaming or deleting the target already checks for this loss, and the tag and mark edit should check it too.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: dependency validation omits tags and marks
- confidence: sure

## Converting an owner to a span overlooks period-zero function voices
- where: apps/playground/src/blits/groupEdits.ts:33 (spanFault)
- scenario: Give a function patch a period of 0 using the Patch panel and place it in an owner. The Group panel offers conversion to a span, and `setGroup` accepts it. The resulting span cannot play the function voice. Blits treats a zero-duration patch as endless regardless of loop count, so reducing `loop: true` to 1 cannot make it fit. The conversion should refuse the endless child as it does for motion patches.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: span eligibility only checks motion patch kinds
- confidence: sure

## A group anchor typed in the panel can create a wait that wiring refuses
- where: apps/playground/src/blits/groupEdits.ts:149 (setGroup)
- scenario: Create sibling groups A and B and anchor A's start with B. With the JSON anchor field, set B's start to `{"start":{"with":"A"}}`. The edit commits a cycle. During the rebuild blits refuses the second group at cue, leaving the first pending on a group that never cues. The diagram refuses the same edit before committing it, while `setGroup` skips that check on an anchor-only edit.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: dependency validation skips anchor-only writes
- confidence: sure

## The letter limit still makes a large paste segment and allocate for the entire text
- where: apps/playground/src/blits/edit.ts:42 (lettersOf)
- scenario: Paste a large text selection into the letters stage and commit it. `lettersIn` materializes an array of every grapheme before the editor slices off all but the first 200. Opening a composition with oversized stage text does the same work before rejecting it at load.ts:211. Both paths can stop segmenting as soon as they have enough graphemes to decide the result.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/stage.ts, apps/playground/src/blits/load.ts
- size: function
- cause: letter limits checked after eager segmentation
- confidence: sure

## Files read

apps/playground/src/blits/edit.ts
apps/playground/src/blits/file.ts
apps/playground/src/blits/groupEdits.ts
apps/playground/src/blits/keyed.ts
apps/playground/src/blits/load.ts

<!-- done: 5 findings, files read: 5 -->
