## Timing keeps a second owner clock for live rate changes
- where: apps/playground/src/blits/timingClock.ts:35 (noteClock)
- scenario: Ramp an owner from rate 1 to 2 in the Live panel, then scrub back to before the ramp with the transport seek mode. The transport restores the engine clock from tape, but Timing's WeakMap still contains the future rate write. An offset from a projected child mark that crosses that write is computed using a ramp the restored engine has yet to apply. The repository requires the debugger to ask the engine for its clock.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/timingLive.ts, apps/playground/src/blits/player.ts
- size: design
- cause: clock history stored outside the engine tape
- confidence: sure

## Timing can miss a reachable owner offset during a reversing ramp
- where: apps/playground/src/blits/timingClock.ts:98 (rampShift)
- scenario: Use Live to ramp an owner's rate from 1 to -1 over 1000 ms. From mix time 100, a +159 ms owner offset is reached shortly before mix time 500, where the owner is 160 ms ahead of its reading at 100. The search samples distances 159, 318, and 636 with a current rate of 1. All miss the narrow interval surrounding the turn in which the offset is reached, and every later sample is farther down the reverse leg. Timing reports no answer for a reachable offset.
- evidence: read
- severity: medium
- size: design
- cause: search assumes owner readings stay monotone
- confidence: sure

## An unresolved nested all can keep a winning any branch dark
- where: apps/playground/src/blits/timingLive.ts:165 (lit)
- scenario: Nest an any inside an all so its outgoing edge is visible. Let the any choose between an announced beat at 1000 ms and an all of a scheduled gate at 1500 ms plus a missing mark with a -500 ms offset. At 1100 ms the engine knows the second branch cannot answer before 1500, so the 1000 ms beat wins. Timing sees the inner all as unresolved and computes its bound using only offsets, giving max(0, -500) from the current frame. It leaves the any's outgoing edge dark until 1500.
- evidence: read
- severity: medium
- size: function
- cause: nested join bounds discard known member times
- confidence: sure

## A spilled stagger child lights a turn it bypassed
- where: apps/playground/src/blits/timingLive.ts:271 (lit)
- scenario: Put a required 1000 ms child and a weak child in a strong 500 ms stagger span with 50% share and instant spill. The weak child spills at the span's opening, bypassing the turn halfway into the required child. Timing labels the dependency as a 50% turn that may spill, then lights it because the spilled child's start equals the predecessor's start. It should leave a bypassed turn dark, as it does for the corresponding queue case.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/timing.ts
- size: design
- cause: stagger turn checks only the predecessor's start
- confidence: likely

## Timing ignores newer announcements from the Events panel
- where: apps/playground/src/blits/timingLive.ts:185 (lit)
- scenario: Author an unscored beat at 100 ms and a follower that starts 500 ms after that beat. Use Events to announce beat again at 300 ms, while the follower is pending. The engine's default last resolver follows the new announcement, moving the start to 800 ms. Timing still computes 600 ms from the authored announcement. Inside an all, the leaf lights at 600 ms while the follower is still waiting. With no authored beat, the fallback also keeps reading the first live announcement by time instead of the latest announcement in call order.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/timingBuilder.ts
- size: design
- cause: announcement selection frozen at graph construction
- confidence: sure

## A next start with a positive offset loses its selected mark after starting
- where: apps/playground/src/blits/timingLive.ts:233 (lit)
- scenario: Set a voice's start to the next announced beat plus 200 ms, with a beat at 1000 ms. Sync from just before the beat directly to 1250 ms, as can happen after a slow frame. The engine places from the preceding sample and the voice starts at 1200 ms. Timing then uses the resulting 1200 ms start as the query's lower bound and filters out the 1000 ms beat that caused it. The start edge remains dark despite the voice playing.
- evidence: read
- severity: medium
- size: design
- cause: query cutoff reconstructed from the offset result
- confidence: sure

## Timing advertises instant spill for nested spans the fit cannot skip
- where: apps/playground/src/blits/timing.ts:161 (timingOf)
- scenario: Put two spans in a finite strong queue span using instant spill. Give the second span weak priority and too much work to fit. Its incoming turn says “may spill” because Timing only checks priorities. The engine sets canSkip to false for child spans, so instant spill cannot bypass that child.
- evidence: read
- severity: low
- size: line
- cause: spill eligibility ignores group handles
- confidence: sure

## Files read

apps/playground/src/blits/markNode.ts
apps/playground/src/blits/scoreLinks.ts
apps/playground/src/blits/timing.ts
apps/playground/src/blits/timingBuilder.ts
apps/playground/src/blits/timingClock.ts
apps/playground/src/blits/timingLive.ts

<!-- done: 7 findings, files read: 6 -->
