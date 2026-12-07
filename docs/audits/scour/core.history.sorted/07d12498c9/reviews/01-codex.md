## Numbered projections lose earlier input readings while the clock is paused
- where: src/engine/history/history.ts:265 (recordInput)
- scenario: With `history.inputs` enabled, show a subject with input weight 0.2 in frame 10, pause at the same mix time, then show it with input weight 0.8 in frame 11 → recording frame 11 overwrites frame 10's entry, so projecting frame 10 replays 0.8 instead of the 0.2 that frame showed. The same-time overwrite is covered by a unit test, but the two numbered frames are still separately projectable.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/project.ts, src/engine/history/seek/seek.ts, src/engine/fold/weigh.ts, test/engine/history/history.test.ts
- size: design
- cause: input history collapses distinct frames by mix time and reads them by time alone
- confidence: sure

## Host history misses a field whose undefined-valued key changes
- where: src/engine/history/history.ts:45 (same)
- scenario: A patch reads a host object that changes from `{ a: undefined }` to `{ b: undefined }` and uses `Object.keys` or `Object.hasOwn` to choose its output → both objects have one key and looking up `a` yields undefined in both, so the second frame is recorded as unchanged and projects with the first object's keys.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: value comparison never checks whether the second object owns the key
- confidence: sure

## Prototype-named host fields are never recorded
- where: src/engine/history/history.ts:245 (recordHost)
- scenario: A patch declares `reads: ['constructor']` for a host with its own numeric `constructor` field and that value changes between frames → `constructor in fields` starts true on the empty accumulator, so projection of the old frame falls through to the current host value instead of replaying the old one.
- evidence: read
- severity: low
- fix: src/engine/history/tape/project.ts
- size: function
- cause: inherited names masquerade as fields already copied
- confidence: sure

## Host history treats different Date values as unchanged
- where: src/engine/history/history.ts:45 (same)
- scenario: A patch declares a host field containing a Date and uses its timestamp. Replace that Date between frames → both cloned Date values have no enumerable keys, so the new timestamp is never logged and a projection of the second frame uses the first Date.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: enumerable-key comparison ignores structured-clone types with internal state
- confidence: sure

## A cyclic host field makes the second recording throw
- where: src/engine/history/history.ts:51 (same)
- scenario: A patch reads a host field set to an object whose `self` points back to itself → the first capture succeeds through structuredClone, but on the next sampled frame comparing the two separate cycles recurses until stack overflow.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: recursive equality has no visited-pair tracking
- confidence: sure

## Repeated syncs at one host timestamp accumulate frames without a bound
- where: src/engine/history/frames.ts:43 (Frames.push)
- scenario: A caller repeatedly syncs at a fixed simulation timestamp with positive `history.ms` → each sync starts a numbered frame, but all frames have the same host and mix times. Neither the host-time cutoff in push nor the mix-time cutoff in shed ever removes one, so the frame array grows with call count.
- evidence: read
- severity: low
- fix: src/engine/time/transport/transport.ts
- size: design
- cause: duplicate timestamps create frames that never age
- confidence: sure

## A paused mix retains every band transition after its frames expire
- where: src/engine/history/history.ts:303 (recordBands)
- scenario: With history enabled, hold a mix at rate 0 and toggle an input weight above and below a discrete channel's thresholds over successive host syncs → each crossed threshold records a band mark at the fixed mix time. Frames.push sheds expired frame numbers by host age, but band pruning compares only mix time, so marks for permanently unreachable frames accumulate for the whole pause.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: band retention ignores the frame retention boundary
- confidence: sure

## Expired subject leavings stay attached to long-lived voices
- where: src/engine/history/history.ts:432 (leave)
- scenario: Drop many subjects from a long-lived voice, then keep syncing it with no further subject departures → after the history window passes, the voice still retains every dropped subject and record, and a configured store never receives those leavings. Only another qualifying departure triggers expiry.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts
- size: design
- cause: expiry and paging are driven by new departures rather than by advancing history
- confidence: sure

## Restoring kept values can consume an in-memory store's saved copy
- where: src/engine/history/pack.ts:82 (unpackHeld)
- scenario: An in-memory history store retains paged records and returns the same objects from load. Revive a voice whose subject used `setting.keep`, then probe so its owner calls keep → the restore points `unkept` at the saved array and keep shifts the saved entry out. A later restoration from the same packed record has lost the kept value.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: restored kept values and their queue alias the packed data
- confidence: sure

## A backdated future motion change can become the starting state of an earlier projection
- where: src/engine/history/then.ts:30 (sampleThen)
- scenario: Probe a stationary glide starting at 0, then in a later frame schedule two sets for the same subject at voice times -10 and 20 and probe past both. The retained stretches are the new set at -10, the original stretch at 0, and the new set at 20. Project the earlier frame within the history window → the set at 20 triggers reconstruction, which takes the future set at -10 as its base and drops the original stretch because it has no change. The earlier frame reads the future position instead of 0.
- evidence: read
- severity: medium
- fix: src/values/motion/laws/changes.ts
- size: design
- cause: first by effective time is assumed to be the run's original stretch
- confidence: sure

## Packing a subject's leaving drops the band transitions needed before it left
- where: src/engine/history/pack.ts:35 (packHeld)
- scenario: A discrete channel's band turns on at one weight, then the weight falls into the hysteresis interval and the subject later leaves. Let the leaving page out with no intervening band change that would page its band log. Prepare and project a frame in that interval → the store has the leaving's final bands but no history of its marks, so a stateless subject is recalled with fresh bands and can drop the channel that stayed on live.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: packed records omit the remaining band log
- confidence: sure

## Files read

src/engine/history/frames.ts
src/engine/history/history.ts
src/engine/history/pack.ts
src/engine/history/sorted.ts
src/engine/history/then.ts

<!-- done: 11 findings, files read: 5 -->
