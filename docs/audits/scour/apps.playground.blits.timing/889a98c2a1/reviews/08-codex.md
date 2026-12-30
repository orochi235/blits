## A nested all can keep an already decided any join dark
- where: apps/playground/src/blits/timingLive.ts:165 (lit)
- scenario: An outer any waits for a beat at 1000 ms or an all of a scheduled beat at 1200 ms and a missing mark with offset -500 ms. At 1100 ms the engine can already choose 1000 because the inner all cannot answer before 1200. Timing uses only the offsets of the inner all's leaves, discarding the known 1200 lower bound, and keeps the dependency dark.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: nested join bound omits known answers
- confidence: sure

## A stagger turn can light before its required share of the predecessor
- where: apps/playground/src/blits/timing.ts:177 (timingOf)
- scenario: A 1000 ms first child in a 50% stagger starts at 0. A budget fit instantly spills the weak second child at 0. Timing labels their edge 50% in and lights it because both starts are at 0, even though the child bypassed the half-pass turn at 500.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/timingLive.ts
- size: design
- cause: turn check substitutes predecessor start for the stagger boundary
- confidence: sure

## Span edges route through a child that the fit skips
- where: apps/playground/src/blits/timing.ts:154 (timingOf)
- scenario: A budgeted queue holds required A, weak B, and required C. When the fit instantly spills B, span layout leaves A as the predecessor for C. Timing still draws B → C and omits A → C, showing C waiting on the instant child.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/timingLive.ts
- size: design
- cause: authored adjacency treated as fitted predecessor
- confidence: sure

## A rate ramp written before an owner opens is timed from the write
- where: apps/playground/src/blits/timingClock.ts:43 (noteClock)
- scenario: Leave an owner scheduled to open at 1000 ms and use Live to ramp it from 1× to 3× over 1000 ms at host 0. blits starts the pending owner's ramp at its opening. Timing's integral starts the ramp at the Live write, so it predicts that a 400 ms local offset from the opening takes about 133 host ms instead of about 306 host ms.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/player.ts, apps/playground/src/blits/timingLive.ts
- size: design
- cause: pending ramp keyed to the write instead of its effective clock origin
- confidence: sure

## An offset search can miss a reachable mark during a reversing ramp
- where: apps/playground/src/blits/timingClock.ts:100 (rampShift)
- scenario: Ramp a running owner from +1× to -1× over 1000 ms. At host 350 ms its current rate is 0.3×. Shifting a source mark at host 0 by +240 owner ms has a first crossing at host 400 ms. The search starts at distance 800 ms, when the owner is already back below the target, and doubles from there. It returns undefined and Timing has no answer for the offset.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: exponential bracketing assumes a monotonic clock
- confidence: sure

## A Live announcement can supersede the source that Timing keeps drawing
- where: apps/playground/src/blits/timingBuilder.ts:104 (Builder.source)
- scenario: Create a pending voice whose start is 500 ms after the named voice cue's start, then use Events → announce now with the name cue before that dependent voice starts. The engine's default last resolver can select the new announcement because announcements share cue order. Timing hardwires the named voice as the source and can light that edge as though the original cue supplied the placement.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/timingLive.ts, apps/playground/src/blits/scoreLinks.ts
- size: design
- cause: static name lookup omits later announcements
- confidence: sure

## A resolver query cannot see a mark announced through Events
- where: apps/playground/src/blits/timingLive.ts:227 (lit)
- scenario: Give a voice a start anchor with { with: { name: "beat", resolver: "next" } } and leave beat out of the authored announcements. Click Events → announce now for beat. The engine can start the voice on the new announcement, but the query in Timing has an empty candidate list and its placement edge stays dark.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/timingBuilder.ts
- size: design
- cause: live query restricted to authored candidates
- confidence: sure

## An early fade can leave a completed queue turn permanently dark
- where: apps/playground/src/blits/timing.ts:177 (timingOf)
- scenario: Queue a 1000 ms pass with an explicit out at 300 ms and a 200 ms fade, followed by another pass. The span can start the second pass at the fitted 1000 ms boundary, but blits exposes no coast mark for the first pass because it faded before completing. The Timing turn requires that absent coast mark and stays dark after the successor starts.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/timingLive.ts
- size: design
- cause: public coast mark used as a span fit boundary
- confidence: sure

## A required Score link is marked optional when every any branch shares it
- where: apps/playground/src/blits/scoreLinks.ts:89 (joinedLinks)
- scenario: Set a start anchor to any of all(after A, after B) and all(after A, after C). The voice cannot start until A ends in either branch, so the link to A is required. Score marks it any because every path to A crosses an any join.
- evidence: read
- severity: low
- fix:
- size: function
- cause: path classification misses the intersection of alternatives
- confidence: sure

## Files read

apps/playground/src/blits/markNode.ts
apps/playground/src/blits/scoreLinks.ts
apps/playground/src/blits/timing.ts
apps/playground/src/blits/timingBuilder.ts
apps/playground/src/blits/timingClock.ts
apps/playground/src/blits/timingLive.ts

<!-- done: 8 findings, files read: 6 -->
