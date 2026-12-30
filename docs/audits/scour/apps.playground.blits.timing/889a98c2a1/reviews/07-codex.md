## Repeated Live rate changes retain an unbounded clock history
- where: apps/playground/src/blits/timingClock.ts:35 (noteClock)
- scenario: While a long-running owner plays, repeatedly use the Live panel's rate Set or Ramp action at advancing times. Every write retains all prior writes for that handle, even after the engine can no longer seek back to them. The array grows for the lifetime of the build, and Timing's offset computations repeatedly scan it.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/player.ts
- size: design
- cause: a second clock journal with no retention policy
- confidence: sure

## Offset search can skip a valid crossing when an owner reverses
- where: apps/playground/src/blits/timingClock.ts:78 (rampShift)
- scenario: An owner plays at +1 at a source mark at mix time 1000, then the Live Rate control changes it to -3 at 1300. At 1350, ask Timing to shift the source mark by +250 owner ms. The answer is 1250. The search tests distances of about 83, 167, and 333 ms, skipping the interval where the reading reaches the target, and returns undefined because the owner keeps going backward afterward.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/timingLive.ts
- size: design
- cause: root search assumes a monotone owner reading
- confidence: sure

## A new rate write under a reversing owner discards the previous branch of its child's clock
- where: apps/playground/src/blits/timingClock.ts:43 (noteClock)
- scenario: Set a nested group's rate at parent elapsed 1000. Reverse the parent in Live, let it run back to elapsed 800, then set the nested group's rate again. The journal removes the write at 1000, so Timing cannot use the rate that actually applied to a mark crossed before the reversal when it computes offsets for descendants. The parent visits the same readings in different playback states.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/player.ts, apps/playground/src/blits/timingLive.ts
- size: design
- cause: control history indexed by a nonmonotone parent reading
- confidence: sure

## Timing starts a pending owner's Live ramp before the engine does
- where: apps/playground/src/blits/timingClock.ts:35 (noteClock)
- scenario: At mix time 0, use Live to ramp an owner scheduled to start at 1000 from rate 1 to 3 over 1000 ms. The engine starts the ramp at the owner's start, so between mix times 1250 and 1500 the owner advances 437.5 ms. The Timing journal starts the ramp at the time of the button press, so it measures 750 ms over that interval. An offset of 400 owner ms from a sibling start at mix time 1250 therefore appears to be met at about 1383 instead of about 1482.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/player.ts, apps/playground/src/blits/timingLive.ts
- size: design
- cause: rate control is dated at the write instead of the pending start
- confidence: sure

## A Live owner seek is omitted from Timing's offset calculation
- where: apps/playground/src/blits/timingLive.ts:49 (liveOf)
- scenario: A running owner at rate 1 has a child waiting for a scored host announcement at 500 plus 500 owner ms. At mix time 750, use the Live Seek action on the owner to advance its reading by 200 ms. The target owner reading now arrives at mix time 800, but Timing still shifts the announcement by 500 host ms and reports 1000. The source mark and computed answer straddle the seek.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/player.ts, apps/playground/src/blits/timingClock.ts
- size: design
- cause: offset projection ignores owner seek discontinuities
- confidence: likely

## Timing keeps watching an older announcement after the host announces the same name again
- where: apps/playground/src/blits/timingBuilder.ts:104 (Builder.source)
- scenario: Put an authored beat at 300 and make a start join wait on the plain name "beat". Before playback, use the same built.mix.announce call used in timingMarks.test.ts to announce "beat" again at 800 on that score. The engine's default last resolver now waits for the later announcement. The graph is pinned to the authored announcement object, so the leaf into the join lights at 300. With no authored beats, the same lookup defaults to rank zero and also watches the wrong beat once two have been scheduled.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/timingLive.ts
- size: design
- cause: a last-announcement dependency is bound to a static mark node and rank
- confidence: sure

## Selected-time queries draw dependencies to voices without the requested mark
- where: apps/playground/src/blits/timingBuilder.ts:138 (Builder.source)
- scenario: Tag two voices "lead", place a custom mark "peak" on only one, then anchor a follower to the earliest "peak" from that tag. The one without "peak" can never supply an answer, yet Timing draws it feeding the query and Score draws a dotted dependency to it. Timing already computes the missing-mark set for the live resolver but includes those voices when emitting dependency edges.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/scoreLinks.ts
- size: function
- cause: candidate edges emitted before filtering by mark availability
- confidence: sure

## Timing uses a discarded owner ramp after branching from a tape seek
- where: apps/playground/src/blits/timingClock.ts:59 (reading)
- scenario: At mix time 1000, set a running owner's rate from 1 to 2 in Live. Use the seek-based scrubber to return to 500 on the same build, then change a voice's weight in Live to branch the tape. For a mark at 600 with an owner offset of +800, the old rate write now lies on a discarded branch. Timing still integrates it and computes 1200 for the answer. The running rate stays 1 on the new branch, where the answer is 1400.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/player.ts, apps/playground/src/blits/timingLive.ts
- size: design
- cause: the clock journal is detached from tape branches
- confidence: sure

## Files read
apps/playground/src/blits/markNode.ts
apps/playground/src/blits/scoreLinks.ts
apps/playground/src/blits/timing.ts
apps/playground/src/blits/timingBuilder.ts
apps/playground/src/blits/timingClock.ts
apps/playground/src/blits/timingLive.ts
<!-- done: 8 findings, files read: 6 -->
