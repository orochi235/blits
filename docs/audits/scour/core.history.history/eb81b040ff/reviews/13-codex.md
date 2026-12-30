## A second input sample in one frame inherits the first sample's timestamp
- where: src/engine/history/history.ts:444 (recordInput)
- scenario: With input history on, weight a patch with a level. Give a shared transport's member a 100 ms grid, and record an input of 0.1 at time 0. Set the transport's grid to 100 ms at 125. In the frame at 150, probe at sample time 125 with the level at 0.25. Turn the transport grid off and probe again in the same frame at the member's sample time of 100 with the level at 0.75. The journal contains only 0.1 at 0 and 0.75 at 125. After advancing, a numbered projection of the 150 frame samples at 100 and picks 0.1, although the live probe at 100 used 0.75. This journal is already sorted by time, so changing the binary lookup would still leave the second sample missing.
- evidence: read
- severity: medium
- fix: src/engine/history/paging.ts, src/engine/fold/weigh.ts
- size: design
- cause: input journal coalesces by frame alone
- confidence: sure

## A grid change can make a later rest silence an earlier frame
- where: src/engine/history/history.ts:197 (restedBy)
- scenario: Give a member of a shared transport its own 100 ms grid. At transport time 125, enable a matching 100 ms grid on the transport, whose cells now start at 125. Begin a fade at rest and probe two subjects in a frame at 150, where they are still active and sample at 125. At 160, turn off the transport grid. The member falls back to its own grid and samples at 100. Let one subject return its rest value while the other keeps the voice alive. Project the numbered frame from 150. Its sample is still at 125, but restedBy accepts the later rest at 100 without checking restedSeq, so that subject's contribution is suppressed before it actually rested. The same assumption in restedIn can apply a later end of a rest spell to an earlier frame.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: frame order only breaks ties between sampled times
- confidence: sure

## Recorded input lookup misses the sample after a grid moves sampling backward
- where: src/engine/history/history.ts:445 (recordInput)
- scenario: On a shared transport, give a member its own 100 ms grid. Probe a voice with a level weight and input history at time 0 with weight 0.1. At 125 set the transport grid to 100 ms and probe in the frame at 150 with weight 0.25, sampled at 125. At 160 turn off the transport grid and probe at weight 0.75, sampled at 100 on the member grid. Project the numbered 160 frame after another sync. Its input journal is ordered by frame with sample times [0, 125, 100]. The binary time lookup starts at 125, searches left, and plays 0.1 where the live frame used 0.75.
- evidence: read
- severity: medium
- fix: src/engine/fold/weigh.ts, src/engine/history/tape/project.ts
- size: design
- cause: frame-ordered journal queried as a time-ordered array
- confidence: sure

## Files read

src/engine/history/frames.ts
src/engine/history/history.ts
src/engine/history/sorted.ts

<!-- done: 3 findings, files read: 3 -->
