## The score discards a fitted child's authored seek
- where: apps/playground/src/blits/score.ts:81 (clipsOf)
- scenario: Give a span child one 400 ms pass and a 100 ms seek, with no fit pressure. Blits starts it 100 ms into the pass. The score removes its seek and draws the pass from zero, so its pass boundaries and remaining pass count disagree with playback.
- evidence: read
- severity: medium
- fix: apps/playground/test/score-placed.test.ts
- size: function
- cause: fitted child drawn without its retained initial playhead
- confidence: sure

## A cyclic ownership error disappears from the score and the cue list
- where: apps/playground/src/blits/groups.ts:59 (rowsOf)
- scenario: Pass the typed two-group cycle of the kind used by the groups tests, with a voice owned by one group. Each group is recorded under the other, so traversal from the top silently drops both groups and the voice. The score loses all three lanes and cueAll never calls its error reporting for any of them.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/cueGroups.ts
- size: function
- cause: root traversal cannot reach cyclic components
- confidence: sure

## A live announcement cannot replace the saved source shown for a named anchor
- where: apps/playground/src/blits/timingBuilder.ts:101 (Builder.source)
- scenario: Save a beat at 1000 ms and give a voice a start anchor of { with: 'beat' }. At 300 ms press “announce now” for beat in Events. The engine's last resolver chooses the newer announcement and starts the voice, but the graph remains tied to the saved beat and leaves the edge dark until 1000 ms. An explicit resolver query also excludes runtime announcements because its candidate list comes from the composition alone.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/timingLive.ts
- size: design
- cause: live queries resolve against a static announcement list
- confidence: sure

## A resolved next anchor can go dark because the graph asks again
- where: apps/playground/src/blits/timingLive.ts:216 (lit)
- scenario: Schedule a tagged beat at 500 ms and set a voice's out anchor to the next matching beat, with a 300 ms fade out. Once the voice is fading at 600 ms, the engine has committed the out at 500 ms and no longer resolves the anchor. The graph asks from 600 ms, rejects the only beat, and shows the edge as unmet even during the fade it scheduled.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: resolved placement evaluated as a fresh next query
- confidence: sure

## The graph lights an end anchor that blits cannot read on its owner clock
- where: apps/playground/src/blits/timingLive.ts:141 (lit)
- scenario: Put a voice in an owner that opens at 1000 ms and anchor the voice's end to the end of an external voice on an explicitly named score at 500 ms. Blits treats that pre-opening end as unanswered, so the child plays to its natural end. The graph accepts the external end as an answer and lights the edge at the child's natural end.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/timingBuilder.ts
- size: design
- cause: host timestamps bypass owner-clock opening rules
- confidence: sure

## A queue edge points to the out of a child that can stay frozen
- where: apps/playground/src/blits/timing.ts:163 (timingOf)
- scenario: Queue two finite voices in a span and give the first freeze: 'after' with no out anchor or overlap. The second starts when the first finishes its passes even though the first stays frozen and has no out at that point. The timing edge says “then” from the first voice's out, which is a different mark from the boundary the span uses to place the second.
- evidence: read
- severity: low
- fix:
- size: function
- cause: queue dependency labeled with exit instead of fitted pass length
- confidence: sure

## A negative seek restarts the score's fade in when the body appears
- where: apps/playground/src/blits/score.ts:82 (clipsOf)
- scenario: Cue a forward voice at 1000 ms with seek -300 ms and a 100 ms fade in. Blits finishes the fade at 1100 ms, before the first subject appears at 1300 ms. The score supplies the full 100 ms fade to clipPolygon, which starts the fade at the lead-shifted body start and draws it from 1300 to 1400 ms.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/ScoreLanes/geometry.ts
- size: function
- cause: fade and visible pass forced to share a start
- confidence: sure

## Files read

apps/playground/src/blits/groups.ts
apps/playground/src/blits/markNode.ts
apps/playground/src/blits/score.ts
apps/playground/src/blits/timing.ts
apps/playground/src/blits/timingBuilder.ts
apps/playground/src/blits/timingLive.ts

<!-- done: 7 findings, files read: 6 -->
