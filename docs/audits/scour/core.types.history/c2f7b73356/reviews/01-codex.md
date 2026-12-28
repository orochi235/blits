## Paged host records can have a voice field
- where: src/types/history.ts:114 (Paged.voice)
- scenario: A host touches the fields of one subject and lets the frame page out. A store that strips the voice field from host records as documented removes the discriminator for the subject-specific snapshot. On restore the engine routes that record as a whole-mix host snapshot.
- evidence: read
- severity: medium
- fix: src/engine/history/host-touches.ts, src/engine/history/unpage-voice.ts
- size: line
- cause: undocumented host-record discriminator
- confidence: sure

## A transport projection can move the live history boundary
- where: src/types/transport.ts:39 (TransportProjection)
- scenario: Prepare a mix time older than the in-memory horizon, then call transport.project(time). projectAll calls cover, which installs the archived records into the live transport, clears the prepared page and can move its horizon backward. The public contract says a projection moves nothing live.
- evidence: read
- severity: low
- fix: src/engine/history/tape/project.ts, src/engine/history/unpage.ts
- size: line
- cause: projection contract omits archive hydration
- confidence: sure

## A timing query with no matching subjects still returns the whole voice's play stretch
- where: src/types/timing.ts:73 (Timing.plays)
- scenario: For a 400 ms voice cued at 0, query timing with { subjects: [] }. It reports state 'never' and an empty subjects list, but plays is still { from: 0, to: 400 }. TimingOptions and Timing describe plays as the stretch of the subjects asked for, which gives a scheduler no reason to expect it to fall back to the whole voice.
- evidence: read
- severity: low
- fix: src/types/timing.ts
- size: line
- cause: empty selection falls back to the voice-wide bounds
- confidence: sure

## Watched poses drop enumerable symbol-keyed fields they promise to preserve
- where: src/types/watch.ts:222 (Cloned)
- scenario: Return a channel value with an enumerable symbol key, as in test/engine/mix/debug/tap.test.ts. The live probe and projection contain the key, while the watched pose omits it for both one and two watchers. The declared Cloned type and the repository decision promise the key is preserved.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/clone.ts, test/engine/mix/debug/tap.test.ts
- size: line
- cause: debugger snapshots disable symbol copying
- confidence: sure

## A watched pose can reflect later writes to shared bytes
- where: src/types/watch.ts:206 (Probed.pose)
- scenario: A pose contains a typed array backed by SharedArrayBuffer, for example for a view of worker-produced data. Keep its watched frame and then update a byte in the original view. The frame's copied view sees the update because clonePose shares the backing bytes, despite Probed.pose promising that later writes do not reach it.
- evidence: read
- severity: low
- fix: src/types/watch.ts
- size: line
- cause: snapshot guarantee omits shared memory
- confidence: sure

## A hold reports it can step by zero before the first sync
- where: src/types/watch.ts:344 (Hold.canStep)
- scenario: Acquire a hold on a newly created listed mix and query canStep(0). The zero-duration no-op returns true even before the first sync, while the public contract says the answer is false before the first sync.
- evidence: read
- severity: low
- fix: src/types/watch.ts
- size: line
- cause: pre-sync documentation omits the zero-step exception
- confidence: sure

## A store can follow the documented load rule and lose the frames a patch needs to catch up
- where: src/types/history.ts:58 (HistoryStore.load)
- scenario: Run the uneven-frame stateful patch from test/catchup.test.ts with catchUp: 'frames', a store and sparse snapshots. Read the subject at the start and at 160 ms, with no new snapshot due by 160 ms, then run long enough for those frames to page out. Preparing 160 by mix time under the documented rule returns the start snapshot and the frame at 160 but omits the intervening frames. framesBetween cannot replay those boundaries, so the patch's nonlinear step can give a different pose from play. A store returning the whole archive retains those boundaries.
- evidence: read
- severity: medium
- fix: src/engine/history/paging.ts, src/engine/fold/catch-up.ts
- size: design
- cause: one predecessor frame is insufficient to replay from a snapshot
- confidence: likely

## Timing understates a subject fade that carries its last frame past its pass
- where: src/types/timing.ts:79 (Timing.shows)
- scenario: Name two subjects on a 400 ms voice and stagger the second by 200 ms. At 350 ms fade the first subject out over 100 ms and ask timing for that subject alone. It holds a last frame under the still-playing voice and is fading until 450 ms. The timing code clips its pass to 400 ms and extends only for a whole-voice fade, although the contract includes a fade that starts during the pass and runs beyond it.
- evidence: read
- severity: medium
- fix: src/engine/marks/timing.ts
- size: function
- cause: subject fade end only caps the interval and never extends it
- confidence: likely

## Files read

src/types/history.ts
src/types/timing.ts
src/types/transport.ts
src/types/watch.ts

<!-- done: 8 findings, files read: 4 -->
