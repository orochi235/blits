## Cueing a shared tween on an angle channel changes an earlier linear cue before its first probe
- where: src/engine/voice/cue.ts:317 (motionChannel)
- scenario: Cue a scalar tween from 350 to 10 on a linear sum channel and leave it unprobed. Cue the same patch on a scalar sum channel with a 360-degree turn in another mix. With no runs yet, checkChannel accepts the incompatible configuration and cuedOn installs angular turns on the shared motion. The first mix's initial stretch can now head for 370, although its channel calls for interpolation toward 10.
- evidence: read
- severity: medium
- fix: src/values/motion/motions.ts
- size: design
- cause: channel compatibility is enforced only after a subject run exists
- confidence: sure

## A span that expires on the final sync stays referenced by the due queue
- where: src/engine/voice/due.ts:37 (DueQueue.push)
- scenario: On a mix without history, cue an empty finite span and sync through the end of its budget. Its visit schedules it for every frame, then the post-visit lapse retires it and release clears its Ref. The next batch still holds the span directly. If the host stops syncing after the span ends, that batch retains the span and its fit callback for as long as the mix lives.
- evidence: read
- severity: low
- fix: 
- size: function
- cause: the every-frame queue keeps direct voice references across frames
- confidence: sure

## Files read

src/engine/voice/cue.ts
src/engine/voice/due.ts
src/engine/voice/ref.ts

<!-- done: 2 findings, files read: 3 -->
