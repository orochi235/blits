## Anchor presets can select a voice outside the asker's group
- where: apps/playground/src/blits/groups.ts:39 (waitableOf)
- scenario: Put Intro at the top and Lead and Tail under an owner, all with the default score and Intro first in cue order. Lead's “start after it ends” preset uses Intro's plain name. Blits looks only among Lead's siblings for that name, so Lead can stay pending even after Intro ends. The preset should offer Tail.
- evidence: read
- severity: medium
- size: line
- cause: candidate search omits sibling scope
- confidence: sure

## A combined reparent and kind change is rejected against the old parent
- where: apps/playground/src/blits/groupEdits.ts:115 (setGroup)
- scenario: Set a span nested under another span to kind owner and move it to the top in the same edit. The recursive update checks the new kind under the old span and refuses it before the move. The requested final tree is valid and should be accepted.
- evidence: read
- severity: low
- size: function
- cause: intermediate tree validated as final
- confidence: sure

## An empty imported group ID bypasses cycle detection
- where: apps/playground/src/blits/groups.ts:53 (treeFault)
- scenario: Import owners with IDs "" and "g1", each naming the other as owner. Empty IDs pass the loader's string check, but treeFault stops following a link to "". The load succeeds and rowsOf draws neither group. The cycle should reject the import. The same traversal rule at line 30 lets joinGroup miss ancestors through that ID.
- evidence: read
- severity: low
- size: function
- cause: owner ID tested for truthiness
- confidence: sure

## Dragging a clip under a backward owner uses the wrong starting position
- where: apps/playground/src/blits/score.ts:225 (startOf)
- scenario: Drag the body of a finite child under a backward owner, chosen so its whole clip fits before its blits start mark. The score draws the body from the earlier entry time, but the edit subtracts the later start mark from the drag result. Even a tiny movement changes the child offset by roughly the full clip length as well as the requested delta.
- evidence: read
- severity: medium
- size: function
- cause: drag origin differs from rendered clip origin
- confidence: sure

## Redrawing an anchor can silently preserve its old timing
- where: apps/playground/src/blits/score.ts:208 (edited)
- scenario: Give Lead the anchor {"start":{"before":"Intro","by":200}}, then Alt-drag Lead's start to Intro's start. Both anchors map to the same displayed edge, so the edit does nothing and Lead still starts 200 ms early. The drag should write a start-with anchor as it does for other targets.
- evidence: read
- severity: medium
- size: line
- cause: compares visual endpoints instead of placements
- confidence: sure

## A linked blend can end up with anchors to its own members
- where: apps/playground/src/blits/score.ts:202 (edited)
- scenario: Alt-drag the start of one blended clip to the start of a sibling clip in the same blend. The handler accepts the target, then syncBlend copies the anchor to every blend member, including the target itself. Cueing cannot honor that placement and can refuse the blend. The edit should reject dependencies within the blend.
- evidence: read
- severity: medium
- size: function
- cause: target check ignores shared blend anchors
- confidence: sure

## The score keeps drawing a clip after its anchored end
- where: apps/playground/src/blits/score.ts:95 (clipsOf)
- scenario: Give a 1000 ms voice starting at 0 a numeric end anchor at 300 ms. Blits places its end at 300 ms, but the score keeps the natural 1000 ms clip extent because it does not use the placed out or end marks for that boundary. The lane should show where the voice actually stops without changing its pass spacing.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/clip.ts, apps/playground/src/widgets/ScoreLanes/index.ts, apps/playground/src/widgets/ScoreLanes/geometry.ts
- size: design
- cause: rendered extent derived only from natural passes
- confidence: sure

## A score link can create a circular placement between ordinary clips
- where: apps/playground/src/blits/score.ts:202 (edited)
- scenario: Set B to start after A ends, then Alt-drag A's start to B's end. The second edit is saved, even though each voice now needs the other to end before starting. The engine's cycle check refuses a cue and the score loses a playable placement.
- evidence: read
- severity: medium
- size: design
- cause: link validation checks scope only
- confidence: sure

## Tag queries omit groups that blits can select
- where: apps/playground/src/blits/timing.ts:94 (Builder.source)
- scenario: Tag an owner "lead" and have its top-level sibling start after {"tag":"lead"}. Blits can wait on the owner's end, but Timing says “no voice yet” and the Score draws no link to the owner. The query should include the tagged group.
- evidence: read
- severity: medium
- size: function
- cause: query candidate enumeration excludes groups
- confidence: sure

## Query anchors omit matching host announcements
- where: apps/playground/src/blits/timing.ts:94 (Builder.source)
- scenario: Announce Beat at 500 ms with tag "rhythm" and make a top-level voice start with {"tag":"rhythm"}. The engine starts the voice at the announcement, but the diagram has an empty query marked “no voice yet” and no input edge from Beat.
- evidence: read
- severity: medium
- size: function
- cause: query candidates exclude announcements
- confidence: sure

## Announcements with the same name on different scores share one Timing node
- where: apps/playground/src/blits/timing.ts:74 (Builder.mark), apps/playground/src/blits/timing.ts:235 (liveOf)
- scenario: Announce "beat" at 100 ms on score A and 500 ms on B, and use each as a leaf of a join on the corresponding score. Both edges share one mark node and both become met at 100 ms, even though the B announcement is still ahead. The displayed announcement time and met state should follow each score.
- evidence: read
- severity: medium
- size: function
- cause: announcement keyed only by name
- confidence: sure

## A plain anchor can show an announcement outside its lookup scope
- where: apps/playground/src/blits/timing.ts:90 (Builder.source)
- scenario: Announce "beat" globally and give a voice inside an owner a join containing {"with":"beat"}, with no sibling named beat. The edge lights at the announcement, but blits does not resolve host announcements for a scoped child unless the query explicitly names a score.
- evidence: read
- severity: medium
- size: function
- cause: missing named item unconditionally becomes a host mark
- confidence: sure

## A join can light before the query resolver's chosen voice reaches its mark
- where: apps/playground/src/blits/timing.ts:287 (lit)
- scenario: Put an after query with tag "lead" and resolver "latest" inside an all join. Two matching voices end at 300 and 900 ms. At 300 ms the edge from the query into the join lights because one input has ended, even though the query waits until 900 ms. The query's outgoing status should use its resolver.
- evidence: read
- severity: medium
- size: design
- cause: every query treated as an any join
- confidence: sure

## Timing marks a voice fully in as soon as it starts
- where: apps/playground/src/blits/timing.ts:263 (PAST), apps/playground/src/blits/timing.ts:298 (lit)
- scenario: Anchor a voice's in mark to a beat at 1000 ms and give it a 400 ms fade-in. Once the voice starts at 600 ms, the edge setting in lights while the voice is still fading in. A join waiting on that voice's in mark has the same problem. Both should use the actual in mark.
- evidence: read
- severity: medium
- size: function
- cause: mark passage inferred from a coarser voice phase
- confidence: sure

## Timing omits the fixed placements that groups use
- where: apps/playground/src/blits/timing.ts:166 (timingOf)
- scenario: Give a group a fixed start anchor of 1000 ms or a fixed end anchor of 3000 ms. Timing shows neither time in its node or box, even though those times control the group's playback. The equivalent fixed settings on a voice appear in the diagram.
- evidence: read
- severity: low
- size: function
- cause: fixed placement labels built only for voices
- confidence: sure

## Empty query filters turn into unfiltered named links
- where: apps/playground/src/blits/score.ts:33 (targetOf), apps/playground/src/blits/timing.ts:87 (Builder.source)
- scenario: Enter {"start":{"after":{"name":"Intro","tag":""}}} and leave Intro untagged. The placement editor accepts the empty string filter and blits requires a matching tag, so the voice stays pending. Both diagrams treat the empty filter as absent and show a direct dependency on Intro. The same issue occurs with an empty writes filter.
- evidence: read
- severity: low
- size: line
- cause: optional query filters tested for truthiness
- confidence: sure

## Files read

apps/playground/src/blits/edit.ts
apps/playground/src/blits/groupEdits.ts
apps/playground/src/blits/groups.ts
apps/playground/src/blits/keyed.ts
apps/playground/src/blits/score.ts
apps/playground/src/blits/timing.ts

<!-- done: 16 findings, files read: 6 -->
