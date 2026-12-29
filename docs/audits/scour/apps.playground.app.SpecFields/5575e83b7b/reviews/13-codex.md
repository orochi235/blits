## The anchor clear button hides why clearing was refused
- where: apps/playground/src/app/AnchorRow.tsx:89 (AnchorRow)
- scenario: Give a repeating voice a fixed end anchor and cue another voice after its end. Clearing the end would take away the mark the second voice waits for. Erasing the JSON and pressing Enter shows the refusal, but clicking clear invokes the same refused edit without showing a reason and resets the text field. The button should report the refusal before attempting the edit.
- evidence: read
- severity: medium
- size: line
- cause: the clear button bypasses the row's refusal feedback
- confidence: sure

## The anchor menu offers end waits on voices that repeat forever
- where: apps/playground/src/app/AnchorRow.tsx:33 (AnchorRow)
- scenario: Put an indefinitely repeating keys voice first and select a sibling with no anchor. The first voice can be the suggested “it” because it has a cue handle. “Start after it ends” then inserts a wait for its absent end mark, and the sibling stays pending as long as the repeater plays. The menu should explain that the suggested voice has no end for this preset.
- evidence: read
- severity: medium
- size: function
- cause: the menu checks whether the target was cued without checking the requested mark
- confidence: sure

## The beat preset can leave a voice pending in a composition with no beat
- where: apps/playground/src/app/AnchorRow.tsx:33 (AnchorRow)
- scenario: Open a preset with no announcements or item named beat and choose “start with the mark beat” on a root voice. The menu enables it because the voice can hear unscored announcements in principle. The edit succeeds and the voice waits for an announcement the composition never makes. A preset labeled for the host's beat should indicate when that beat is absent.
- evidence: read
- severity: medium
- size: function
- cause: the menu checks announcement scope without checking for the announced beat
- confidence: sure

## The freeze selector accepts settings a motion voice ignores
- where: apps/playground/src/app/SpecFields.tsx:187 (FreezeRow)
- scenario: Open the spring retarget preset, give the spring a delayed start, and set freeze to before. The panel saves and displays “before” as the voice's selected behavior, but the engine ignores freeze for motion patches and does not show an opening frame while the spring is pending. The selector should indicate that the current patch cannot use this setting.
- evidence: read
- severity: low
- size: function
- cause: the shared freeze control does not check the selected voice's patch kind
- confidence: sure

## Files read

apps/playground/src/app/AnchorRow.tsx
apps/playground/src/app/BlendField.tsx
apps/playground/src/app/FitReadout.tsx
apps/playground/src/app/Group.module.css
apps/playground/src/app/SpanFields.tsx
apps/playground/src/app/SpecFields.tsx
apps/playground/src/app/useScore.ts

<!-- done: 4 findings, files read: 7 -->
