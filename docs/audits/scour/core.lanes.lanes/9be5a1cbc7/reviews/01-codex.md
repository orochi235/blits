## A thrown patch can leave a partial lane fill marked current
- where: src/engine/lanes/lanes.ts:365 (begin)
- scenario: After a successful busy frame, a laned patch throws once during the next fill, after the channel buffers have been reset. If the caller catches the error and probes again at the same time, the fill's time and version already match and the filling flag has been cleared. With unchanged inputs, the next probe can copy the partly filled buffers using the previous busy stamp instead of retrying the fill.
- evidence: read
- severity: medium
- fix: src/engine/lanes/keys/fill.ts
- size: function
- cause: fill validity published before callbacks complete
- confidence: sure

## A nested probe can overwrite the voice list of an in-progress first fold
- where: src/engine/lanes/meet.ts:192 (foldNow)
- scenario: Two new stateless fn lanes are eligible to append their first contributions to an already filled subject A. The first patch probes another subject B before the outer fold has finished. A meets a new wide lane X and a later lane Y naming A and another subject, while a first probe of B meets X and an older lane Z that names B and another subject. B takes the general path, but after it sorts the shared array to Z, X, A runs X a second time and skips Y.
- evidence: read
- severity: medium
- fix: src/engine/lanes/meet.ts, src/engine/lanes/lanes.ts
- size: design
- cause: first-fold scratch shared across reentrant probes
- confidence: likely

## Retrying a failed first fold can skip a newly reached voice for the rest of the frame
- where: src/engine/lanes/meet.ts:74 (meet)
- scenario: A previously probed subject meets a new trailing stateless lane and its first patch call throws once in foldNow. The caller catches the error and probes that subject again at the same clock time. The probe already has the new seen epoch and the lane already has a position, while the current fill never got the new contribution and the subject was never marked for the general path. The retry can return the incomplete lane pose without calling the patch again.
- evidence: read
- severity: medium
- fix: src/engine/lanes/meet.ts
- size: function
- cause: meeting stamps committed before first fold succeeds
- confidence: sure

## Moving a plotted subject into an off-lane bound can leave its contribution skipped
- where: src/engine/lanes/lanes.ts:294 (prepare)
- scenario: A numbered subject starts outside a ball-bounded, off-lane voice that supports sparse bound tracking. Keep a separate channel busy on lanes, probe to establish the frame's bound marks, then move the subject inside the ball with put and probe again without syncing. The position update requests a refill but the bound marks are reused because the clock frame is unchanged. The fast fold treats the subject as lane-only and skips the voice, even though the general path tests the subject's updated position against the same ball.
- evidence: read
- severity: medium
- fix: src/engine/lanes/lanes.ts
- size: line
- cause: bound marks keyed only by clock frame
- confidence: sure

## Files read

src/engine/lanes/lanehost.ts
src/engine/lanes/lanes.ts
src/engine/lanes/lanevoices.ts
src/engine/lanes/meet.ts

<!-- done: 4 findings, files read: 4 -->
