## A thrown first patch call leaves the subject's lane contribution missing on retry
- where: src/engine/lanes/meet.ts:126 (meet)
- scenario: Add an eligible numeric fn voice with an explicit zero stagger after an existing busy lane, then probe an already-numbered subject whose first call to the new patch throws once. The stagger keeps the new voice from placing every subject during qualification. Catch the error and probe the subject again at the same time. The position and seen epoch were committed before the call, so the retry skips the meeting and uses lane values missing the new voice instead of retrying its patch.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: placement committed before an exception-prone fold
- confidence: sure

## A failed lane fill can be reused as if it had completed
- where: src/engine/lanes/lanes.ts:365 (begin)
- scenario: After a successful frame, start a new frame where a laned fn throws once while filling previously probed subjects. Catch the exception and retry at the same clock time without changing inputs. The fill has already stamped the time and version and cleared its filling flag in finally. The retry can copy partly reset or partly folded channel buffers without rerunning the fill.
- evidence: read
- severity: medium
- fix: src/engine/lanes/keys/fill.ts
- size: function
- cause: fill validity published before completion
- confidence: sure

## A nested probe can corrupt an in-progress first-meeting fold
- where: src/engine/lanes/meet.ts:190 (foldNow)
- scenario: Two already-numbered subjects meet a new numeric fn voice at different weights, for example because their staggered fades have progressed by different amounts. The patch for the first subject probes the second subject on the same mix, with the nested patch returning directly. The nested first-meeting fold overwrites the shared fold arguments. When the outer patch returns, its delta is folded with the second subject's weight, while the first subject's lane row still reports its own weight.
- evidence: read
- severity: medium
- fix: src/engine/lanes/lanes.ts, src/engine/lanes/keys/fill.ts
- size: function
- cause: nested first-meeting folds share mutable scratch
- confidence: sure

## A finder that throws once leaves bounded voices skipped on retry
- where: src/engine/lanes/lanes.ts:294 (prepare)
- scenario: Keep one channel busy on lanes and cue a voice on another channel that stays off lanes, uses a tracked weight and a custom within finder, and reaches a previously numbered subject. If the finder throws once during bounds marking, catch it and probe again without advancing the frame. Bounds marking has already published the frame stamp and cleared the previous marks, so the retry can take the lane-only path and omit the bounded voice without retrying the finder.
- evidence: read
- severity: medium
- fix: src/engine/lanes/off.ts
- size: function
- cause: bounds validity published before invoking the finder
- confidence: sure

## Files read

src/engine/lanes/lanehost.ts
src/engine/lanes/lanes.ts
src/engine/lanes/lanevoices.ts
src/engine/lanes/meet.ts

<!-- done: 4 findings, files read: 4 -->
