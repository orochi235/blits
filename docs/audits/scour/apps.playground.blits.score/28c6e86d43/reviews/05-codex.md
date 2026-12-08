## A clipped staggered reverse voice draws pass boundaries from the unstaggered phase
- where: apps/playground/src/blits/clip.ts:204 (entryOf)
- scenario: Put a two-pass voice with a 400 ms period at local start 100 under a reverse owner cued at seek 850, with subject delays of 100 and 200 ms. At the owner's start the subjects read 650 and 550 ms, so they cross the 400 ms pass boundary 250 and 150 ms later. The clip uses elapsed 750 and draws the divider at 350 ms, where neither subject crosses it.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/clip.ts
- size: function
- cause: entry phase ignores subject delay
- confidence: sure

## Fitted voices lose their seek in the score and in end-handle edits
- where: apps/playground/src/blits/score.ts:81 (clipsOf)
- scenario: Set a 400 ms one-pass voice under a span to seek to 200 ms when it cues. The engine initializes the voice's elapsed time to 200 and the fit preserves it for a child it places. The score removes the seek, so it draws a full pass and may show the engine's actual end as a cut halfway through it. The passes editor also skips seek-aware conversion at line 153, so it interprets visible remaining passes as the authored loop count.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/score.ts
- size: function
- cause: span placement assumed to reset the voice clock
- confidence: sure

## The score draws a link to a valid name that its link editor refuses
- where: apps/playground/src/blits/score.ts:174 (edited)
- scenario: Keep a voice with an invalid target expression named intro and a second, successfully cued voice also named intro. Drag a sibling's start link to the valid intro lane. The editor rejects the drop because findsOnly checks all authored siblings. The compiled score and engine both resolve the name to the valid voice, as the score-placed test for a broken duplicate demonstrates. The inverse error occurs when the broken voice has a unique name. Its fallback bar can accept the link, leaving the source waiting for a cue that was never created.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/score.ts, apps/playground/src/blits/anchor.ts
- size: function
- cause: link editing ignores which cues compiled
- confidence: sure

## A waiting group gets an open-ended bar at its authored start
- where: apps/playground/src/blits/scoreHeaders.ts:25 (headerOf)
- scenario: Give a span a start anchor to a cue that does not exist. The compiled placement has no start, yet the header falls back to g.start and Infinity for its end. HeaderLane draws the bar through the rest of the score even though the group is waiting and the same function withholds its budget and ticks.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/scoreHeaders.ts, apps/playground/src/widgets/ScoreLanes/index.ts, apps/playground/src/widgets/ScoreLanes/HeaderLane.tsx
- size: design
- cause: pending placement falls back to a playing extent
- confidence: sure

## A subgroup under a reverse owner draws its bar on the wrong side of its cue
- where: apps/playground/src/blits/scoreHeaders.ts:41 (headerOf)
- scenario: Start an outer owner at 0 with rate -1 and seek 800, and put a subgroup inside it at local start 300. The subgroup is already entered at score time 0 and the outer clock runs back out of it at 500. The header calculates entry 0 but HeaderLane draws from the cue mark at 500, omitting the preceding interval in which its children can play.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/scoreHeaders.ts, apps/playground/src/widgets/ScoreLanes/HeaderLane.tsx
- size: function
- cause: the header's drawing extent uses its cue mark
- confidence: sure

## The clip menu saves freeze settings that motion voices ignore
- where: apps/playground/src/blits/score.ts:167 (edited)
- scenario: Choose Hatch both from a motion voice's score lane menu. The edit writes freeze: both into the composition, but heldIn returns null for motion patches and the engine ignores their freeze setting. The score still checks No hatch after the edit and the saved value is ineffective.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/score.ts, apps/playground/src/blits/clip.ts, apps/playground/src/widgets/ScoreLanes/index.ts, apps/playground/src/widgets/ScoreLanes/ClipLane.tsx
- size: design
- cause: hatch editing is offered for voices that cannot use it
- confidence: sure

## Link edits accept a named mark and silently anchor to the lane edge
- where: apps/playground/src/blits/score.ts:180 (edited)
- scenario: Apply a link edit using a Link produced by clipsOf for a start anchored to a sibling's coast. That Link carries to.edge end and to.mark coast. The editor ignores the mark and writes an after anchor, so a sibling with a fade out now cues the edited voice at its end instead of at its coast. The edit type also accepts a source mark such as in, which the same conversion replaces with start.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/score.ts, apps/playground/src/widgets/ScoreLanes/index.ts
- size: design
- cause: editable links share a type with richer display links
- confidence: sure

## Files read

apps/playground/src/blits/clip.ts
apps/playground/src/blits/keyed.ts
apps/playground/src/blits/placed.ts
apps/playground/src/blits/score.ts
apps/playground/src/blits/scoreHeaders.ts

<!-- done: 7 findings, files read: 5 -->
