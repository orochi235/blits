## A glide bounds edit can make the saved composition unreadable
- where: apps/playground/src/blits/load.ts:96 (patch)
- scenario: Enter `[[0,0],[10,10]]` in an offset glide's bounds field. PatchPanel's parser saves nested arrays as an expression object. The draft shows a bounds error, but saving it and reopening the file or share link rejects the entire composition, so the author cannot recover the draft and correct the field.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/PatchPanel.tsx
- size: function
- cause: motion editor and loader disagree on the saved representation of bounds
- confidence: sure

## Editing group tags or marks can strand an existing anchor
- where: apps/playground/src/blits/groupEdits.ts:149 (setGroup)
- scenario: Give a group named Intro a custom mark named peak and anchor a sibling with `{"start":{"of":"Intro","mark":"peak"}}`. Remove peak in the group panel. The edit skips the dependency checks and leaves the sibling waiting for a mark that no longer exists, even though deleting Intro itself would be refused. Removing the group's only matching tag strands a tag-based anchor the same way.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/groupEdits.ts
- size: function
- cause: dependency validation only runs for owner, name, and score changes
- confidence: sure

## Group edits can put an aperiodic function in a span that cannot play it
- where: apps/playground/src/blits/groupEdits.ts:112 (joinGroup)
- scenario: Create a function patch with period 0 and put it in an otherwise empty span through the owner menu. The move is offered and accepted, but a period of 0 remains endless even when the loop is reduced to one pass. The engine refuses the span child and the voice disappears from playback. Converting a plain owner that already holds this voice also fails to catch the endless child in `spanFault` at line 33.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/groupEdits.ts
- size: function
- cause: span eligibility assumes non-motion patches have a finite pass
- confidence: sure

## Filename truncation can change the last visible letter
- where: apps/playground/src/blits/file.ts:14 (fileName)
- scenario: Save a title made up of 41 repetitions of `नि`. Each repetition uses six UTF-8 bytes, and the suffix leaves room for 244 bytes. After 40 complete syllables the loop keeps the next `न` but drops its vowel sign `ि`, so the filename ends with a different syllable. Truncating at a grapheme boundary would preserve the complete letters.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/file.ts
- size: function
- cause: filename byte limit cuts at code-point boundaries
- confidence: sure

## Files read

apps/playground/src/blits/edit.ts
apps/playground/src/blits/file.ts
apps/playground/src/blits/groupEdits.ts
apps/playground/src/blits/keyed.ts
apps/playground/src/blits/load.ts

<!-- done: 4 findings, files read: 5 -->
