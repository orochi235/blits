## Replaying several fits in one cue frame gives early fits later stagger bounds
- where: src/engine/time/span-staggers.ts:25 (staggersOf)
- scenario: Extend the same-frame probe and replay case in test/span.test.ts. Cue a 300 ms child, probe its 150 ms delay, then cue a second child. Probe another subject with a 250 ms delay and cue a third child, all before the next sync. The live fit for the second cue uses 150 ms, and the third uses 250 ms. Replay and read ahead use the final 250 ms snapshot for both. A custom fit can observe a different claim at the second cue and make a different decision, even if the third cue later places the children at the same times.
- evidence: read
- severity: medium
- fix: src/engine/voice/voice.ts, src/engine/voice/gone/revive.ts
- size: design
- cause: one replay snapshot per child instead of one per fit
- confidence: sure

## A refit discards an explicit seek on a skipped waiting child
- where: src/engine/time/span-plan.ts:61 (initialElapsed)
- scenario: Use the 500 ms span from the test that turns a skipped ballast child back. Queue a required 480 ms child and a 50 ms ballast child, so the latter is skipped while it waits. Write its rate to -1, seek it to 20 ms, then cue a 10 ms child. The handle records the pending seek at 20 ms, but the next fit restores the skipped child to 50 ms and places the third child at 530 ms instead of 500 ms.
- evidence: read
- severity: medium
- fix: src/engine/voice/handle.ts
- size: line
- cause: skipped-child reset overlooks the pending handle seek
- confidence: sure

## Cue rehearsal can miss a throwing fit after a same-frame stagger probe
- where: src/engine/time/span-staggers.ts:32 (cuedAgain)
- scenario: Give a together span a custom fit and a pending child waiting on a missing anchored earliest. In the same frame, cue another child with a 300 ms patch, probe a subject with a 150 ms delay, then cue one more child. Let the custom fit throw on the new cue when it sees the 450 ms claim. The rehearsal copy is marked projecting, so it reads fitStaggers, which has not captured the probe yet, and passes with 300 ms. The live fit reads 450 ms and throws after the cue has already joined, instead of refusing it whole.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: cue rehearsal uses historical stagger bounds for a current-frame fit
- confidence: sure

## A replacement can retire a span child before a throwing fit is tried
- where: src/engine/time/spans.ts:274 (floorsMayMove)
- scenario: Cue two overlapping children into a span with a custom fit, one tagged and named on a single subject. While both play, cue a top-level spring naming that subject and replacing the tag. Have the fit throw when only the other child remains. The cue has no anchor or span of its own, so it goes straight to live replacement. Retiring the donor calls the span's fit after marking the donor done. The failing cue should leave the donor playing.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts
- size: function
- cause: cue preflight only accounts for changes to anchored floors and the incoming voice's owner
- confidence: sure

## Running children revert to cue order after starting in rank order
- where: src/engine/time/span-plan.ts:121 (lineUp)
- scenario: In a stagger span with share 0.5, cue a 1000 ms lead. Cue a 600 ms child A with rank 1 and earliest 800, then a 600 ms child B with rank 0 in the same frame. They start at 800 and 500 respectively. At 850, cue C. The refit orders the running claims lead, A, B and puts C at 975, halfway through B's remaining 250 ms. The documented order of started children is lead, B, A, which places C at 1125 from A's remaining 550 ms.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: started claims follow the holding list instead of their established layout
- confidence: sure

## An over-budget span can retire while reversing toward a quiet child
- where: src/engine/time/spans.ts:330 (lapses)
- scenario: With history keeping completed children quiet, use a 100 ms span with a 50 ms child and a required second child waiting at earliest 500. Advance to 200, then turn the span backward and sync at 210. The second child cannot start on that clock, so plays returns false, and lapse releases the span and its children. The first child should return when the span clock crosses 50 on the way back, as keeps already recognizes for owner teardown.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: the budget lapse check ignores quiet children that will play again
- confidence: likely

## Files read
src/engine/time/span-plan.ts
src/engine/time/span-staggers.ts
src/engine/time/spans.ts
<!-- done: 6 findings, files read: 3 -->
