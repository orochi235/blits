## A subject can still receive a late lane contribution after fading out inside its first patch call

- where: src/engine/lanes/lane.ts:445 (Lane.remove)
- scenario: Keep several subjects on busy lanes, probe only most of them for one frame, then cue a last-ordered stateless patch with declared writes and `stagger: () => 0`. On the next probe of a recently read subject, the new lane meets it through `foldNow`. Have that patch call its own handle's `fade({ subject, over: 0 })` and return a nonzero delta. The departure immediately removes the position because `foldNow` sets `meeting` without setting `filling`. The active call sees no deferred departure, folds the returned delta into the subject, and lets the probe return it. The ordinary lane fill suppresses the same contribution when the callback parts the subject.
- evidence: read
- severity: medium
- fix: src/engine/lanes/meet.ts, src/engine/lanes/lanevoices.ts, src/engine/lanes/lanes.ts
- size: design
- cause: late folds hold live rows outside the deferred-removal guard
- confidence: sure

## Files read

src/engine/lanes/lane.ts

<!-- done: 1 findings, files read: 1 -->
