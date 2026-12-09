## Moving a zero-period function voice into a span leaves the voice uncued
- where: apps/playground/src/blits/groupEdits.ts:18 (placedUnder)
- scenario: Set an fn patch's period to 0 in PatchPanel and play it under an owner, then move it into a span or switch that owner to a span. The fit may change its loop to 1, but blits still gives a zero-duration patch an infinite span and refuses to cue it. The editor should recognize the endless voice before making the tree edit.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/cueGroups.ts
- size: function
- cause: Endless-child check overlooks zero-period fn patches
- confidence: sure

## Group tag and mark edits bypass the anchor checks applied to name and score edits
- where: apps/playground/src/blits/groupEdits.ts:150 (setGroup)
- scenario: Give a group the tag lead and a mark peak, and anchor a sibling's start to peak on the lead tag. Remove lead or peak in the group panel. The edit succeeds and the unchanged anchor loses its target. Renaming a group out from under a name query is refused by the same function.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: Anchor validation only runs on owner, name, or score changes
- confidence: sure

## The loader rejects glide bounds committed by the patch editor
- where: apps/playground/src/blits/load.ts:96 (patch)
- scenario: Enter [[0,0],[10,10]] as bounds for an offset glide. PatchPanel.parsed stores the nested list as expression source. The editor keeps it as a field error and persists the composition, but load rejects expression-valued bounds outright. Reload falls back to the initial composition and reopening the just-saved file fails. The editor should store valid vector bounds as a literal and preserve repairable drafts across reload.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/PatchPanel.tsx
- size: function
- cause: Editor and loader use different representations for glide bounds
- confidence: sure

## Files read

apps/playground/src/blits/edit.ts
apps/playground/src/blits/file.ts
apps/playground/src/blits/groupEdits.ts
apps/playground/src/blits/keyed.ts
apps/playground/src/blits/load.ts

<!-- done: 3 findings, files read: 5 -->
