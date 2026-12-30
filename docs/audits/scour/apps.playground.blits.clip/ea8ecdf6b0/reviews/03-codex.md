## A short anchored group fade is drawn as a hard cut
- where: apps/playground/src/blits/scoreHeaders.ts:22 (endOf)
- scenario: Give an owner a looping child, cue the owner at 100 ms with a 400 ms fade out, and anchor its end at 200 ms. Placement shortens the fade to 100 ms and puts its out and end at 100 and 200. The header first expands the placed end to 500 using the authored fade. The later shows-bound correction can bring the end back to 200, but it deletes the fade, so the header and its child's inherited cut show a hard stop where the mix fades.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/scoreHeaders.ts
- size: function
- cause: authored fade re-extends an explicitly shortened fade
- confidence: sure

## A hard parent end erases a subgroup fade already in progress
- where: apps/playground/src/blits/scoreHeaders.ts:66 (headerOf)
- scenario: An outer owner ends at 600 ms with no fade. Its inner owner has a looping child and a 400 ms fade anchored to begin at 400 ms. The inner owner fades from 400 ms until the outer cut at 600 ms. The header initially restores the inner fade's nominal end to 800 ms, then sets the end to 600 ms and deletes the fade, drawing the subgroup at full height through the cut.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/geometry.ts
- size: design
- cause: inherited cutoff overrides the subgroup's own fade
- confidence: sure

## Descendant clips omit fades from owners with later ends
- where: apps/playground/src/blits/scoreHeaders.ts:115 (cutUnder)
- scenario: Give an outer owner an end at 1000 ms with a 600 ms fade, give its subgroup an end at 800 ms with a 200 ms fade, and put a looping voice in the subgroup. The outer fade reduces the voice from 400 ms and both fades apply from 600 to 800 ms. The clip receives only the inner fade and stays at full height until 600 ms.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/score.ts, apps/playground/src/widgets/ScoreLanes/index.ts, apps/playground/src/widgets/ScoreLanes/geometry.ts
- size: design
- cause: one earliest cutoff also represents all ancestor fades
- confidence: sure

## Files read

apps/playground/src/blits/clip.ts
apps/playground/src/blits/placed.ts
apps/playground/src/blits/scoreHeaders.ts
apps/playground/src/blits/scoreHits.ts

<!-- done: 3 findings, files read: 4 -->
