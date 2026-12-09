## Converting an owner with a continuous function to a span silences that voice
- where: apps/playground/src/blits/groupEdits.ts:33 (spanFault)
- scenario: Set a function patch's period to 0, put it in an owner, then switch the owner to a span. The kind menu offers the switch and the edit commits. Even with its loop set to one pass the patch has no end, so blits refuses to cue the child. The kind switch should refuse this child just as it refuses a motion child.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/cueGroups.ts
- size: function
- cause: span eligibility checks patch kind without checking for a zero period
- confidence: sure

## Adding an empty group can break a working last-match anchor
- where: apps/playground/src/blits/groupEdits.ts:67 (addGroup)
- scenario: Give a top-level source voice a custom mark named peak and anchor a second top-level voice to it with `{"start":{"of":{"resolver":"last"},"mark":"peak"}}`. Add an empty top-level owner. It cues after the voices and becomes the last match, but has no peak, so the anchored voice loses its start. Adding the group should protect the working anchor, as the other group tree edits do.
- evidence: read
- severity: medium
- size: function
- cause: group creation bypasses the anchor-loss check
- confidence: sure

## Editing a group's tags can silently remove an anchor's only target
- where: apps/playground/src/blits/groupEdits.ts:149 (setGroup)
- scenario: Give a group the tag lead and place a top-level voice with `{"start":{"with":{"tag":"lead"}}}`, with that group as the sole match. Remove lead in the group's tags dialog. The edit commits and the voice loses its start. A name or score edit removing the same dependency would be refused.
- evidence: read
- severity: medium
- size: function
- cause: the anchor-check guard omits tags
- confidence: sure

## Files read

apps/playground/src/blits/edit.ts
apps/playground/src/blits/file.ts
apps/playground/src/blits/groupEdits.ts
apps/playground/src/blits/keyed.ts
apps/playground/src/blits/load.ts

<!-- done: 3 findings, files read: 5 -->
