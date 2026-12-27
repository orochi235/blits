## A refit discards a seek written to a pending skipped child
- where: src/engine/time/span-plan.ts:61 (initialElapsed)
- scenario: In a 1000 ms span, queue a required 400 ms child and a 700 ms weak child with earliest 400. The default spill places the weak child at 400 with its elapsed set to its end. While it waits, seek its handle to 100 and cue another child with an unresolved earliest anchor to trigger a refit without taking any budget. The handle stores the seek in anchorElapsed and sets pendingSeek, but the fit still treats the child as having 700 ms left and skips it again. It should use the 100 ms position, which leaves 600 ms and fits from the floor at 400.
- evidence: read
- severity: medium
- fix: src/engine/voice/handle.ts
- size: function
- cause: skipped flag masks a pending seek
- confidence: sure

## A paused span starts an earliest-anchored child before its future mark
- where: src/engine/time/span-plan.ts:132 (lineUp)
- scenario: At mix time 0, create a span with rate 0, announce a scored mark at mix time 200, and cue a child with earliest anchored to that mark. The anchor maps to span time 0. The fit throws away the mix-time floor and starts the child in its cue frame. It should wait until mix time 200 if the span stays paused, as an anchored start under a paused owner does.
- evidence: read
- severity: medium
- fix: src/engine/time/resolve.ts, src/engine/time/spans.ts
- size: design
- cause: fitting keeps only the local half of an anchor's placement
- confidence: sure

## An anchored span can enter the mix before its first fit throws
- where: src/engine/time/span-plan.ts:294 (trialOwn)
- scenario: After syncing to 100, cue a 1000 ms span with anchor.start set to 0 and a fit that throws when left is below 950. The trial sees an unplaced pending span and left 1000. Joining it resolves the anchor and starts it 100 ms into its clock. The live fit sees left 900, misses the cached trial, and throws after the new span has entered the mix. The failed cue should leave no span behind.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts
- size: function
- cause: first fit is preflighted before resolving the span's start
- confidence: sure

## A budget lapse truncates an active fade on an empty span
- where: src/engine/time/spans.ts:321 (lapse)
- scenario: Create a span with budget 100, fade it at time 50 over 200 ms while it has no children, and sync to 100. The normal fade visit leaves it fading, then lapse releases it at 100 because the budget is out and it has no playing children. Its explicit fade should keep it fading until 250.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: budget lapse also releases spans with active fades
- confidence: sure

## Replay uses a later fit's stagger bounds for earlier fits in the same frame
- where: src/engine/time/span-staggers.ts:25 (staggersOf)
- scenario: In one frame, cue a 300 ms child with a possible 150 ms subject stagger, cue a second child, probe the delayed subject, then cue a third child. A custom fit that refuses two claims when the first exceeds 300 ms accepts the live sequence, because the fit with two claims happens before the probe. Replay of the second cue sees 450 ms for the first child through the single fitStaggers snapshot saved by the third cue, so it throws while replaying an accepted cue.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts, src/engine/voice/voice.ts, src/engine/history/census.ts, src/engine/voice/gone/revive.ts
- size: design
- cause: one stagger snapshot serves every cue fit in a frame
- confidence: sure

## Cue rehearsal can omit a stagger that the live fit sees
- where: src/engine/time/span-staggers.ts:30 (cuedAgain)
- scenario: Give a span a custom fit that refuses two claims if the first exceeds 300 ms. Cue a 300 ms child without named subjects, probe a subject staggered by 150 ms, then in the same frame cue a second child with earliest anchored to an already-announced scored mark. The second child's anchor triggers rehearsal, but the projecting copy uses fitStaggers, which has never recorded the 150 ms observation. The trial accepts. The live fit sees 450 ms and throws after the second child has joined. The cue should be rejected before joining.
- evidence: read
- severity: medium
- fix: src/engine/time/span-plan.ts
- size: function
- cause: live cue rehearsal uses recorded replay stagger bounds
- confidence: sure

## A known early end is ignored when deciding whether a child fits
- where: src/engine/time/span-plan.ts:83 (remaining)
- scenario: At time 0, cue a 500 ms span and give it a 700 ms patch with anchor.end set to 400 and no fade out. The child could play from 0 to 400 within the budget. The fit prices all 700 ms, invokes instant spill, and jumps the child to its last frame immediately.
- evidence: read
- severity: medium
- fix: src/engine/time/spans.ts, src/engine/time/place.ts
- size: design
- cause: claims use the natural pass end regardless of the authored end
- confidence: sure

## Files read

src/engine/time/span-plan.ts
src/engine/time/span-staggers.ts
src/engine/time/spans.ts

<!-- done: 7 findings, files read: 3 -->
