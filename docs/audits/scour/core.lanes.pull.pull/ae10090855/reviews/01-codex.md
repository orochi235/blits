## Repeated pulls at a paused mix time grow the trail without bound
- where: src/engine/lanes/pull/trail.ts:45 (Trail.record)
- scenario: A renderer keeps pulling the same subjects while the mix is paused at a finite time, before cueing any retarget. Each render appends another subject list and copy of its columns. Memory grows indefinitely even though there are only two frame times to remember.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: append-only snapshots per mix time
- confidence: sure

## Expired trail entries keep old subjects alive
- where: src/engine/lanes/pull/trail.ts:42 (Trail.record)
- scenario: Pull 100 batches of object subjects at one time, then pull one smaller batch per frame from then on. The 99 unused entries in the recycled frame keep their subject lists and any lookup maps indefinitely, including subjects dropped by the host.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: resetting the active count leaves references in unused entries
- confidence: sure

## A later pull that clears a channel leaves its earlier value in the trail
- where: src/engine/lanes/pull/trail.ts:106 (poseIn)
- scenario: Pull an active rest-less numeric channel, change its weight callback's result to zero, invalidate the subject and pull the same channel again at the same mix time so it writes NaN. Retarget from current. The second pull's missing value does not mark the key as seen, so the earlier pull supplies the now-inactive voice's value.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts
- size: function
- cause: missing values are treated as unread channels
- confidence: sure

## Probe rows retain copied nonnumeric values after drop or seek
- where: src/engine/lanes/pull/trail.ts:199 (Probes.release)
- where: src/engine/lanes/pull/trail.ts:204 (Probes.clear)
- scenario: Probe subjects with object-valued channels, then drop them or seek and continue probing only a small subset. The old copied objects remain in the side array until their individual rows are reused, even though the released or invalidated rows can no longer be sampled.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: freeing row metadata leaves side-array references intact
- confidence: sure

## Dropped subjects can retarget from their old pull history
- where: src/engine/lanes/pull/trail.ts:72 (Trail.frames)
- scenario: Pull an object at two different positions on successive frames, drop it, then reuse the same object for a new voice with from: 'current'. Drop clears the subject's probe records but leaves the trail entries eligible, so the new voice starts from the dropped subject's last pose and can inherit its velocity.
- evidence: read
- severity: medium
- fix: src/engine/voice/drop.ts
- size: design
- cause: drop does not invalidate per-subject pull history
- confidence: sure

## A channel named constructor is skipped when reconstructing a pulled pose
- where: src/engine/lanes/pull/trail.ts:102 (poseIn)
- scenario: Define a numeric constructor channel and pull it at two different values, then cue a retarget from current. The reconstructed frame starts as {}, which already has an inherited constructor, so the recorded numbers are skipped and the last pose and departure speed cannot be recovered from the pulls.
- evidence: read
- severity: low
- fix:
- size: line
- cause: inherited property mistaken for a recorded channel
- confidence: sure

## Pull cannot write a custom rest-less channel containing a numeric tuple
- where: src/engine/lanes/pull/pull.ts:296 (columnsOf)
- scenario: Use last<[number, number]>() for an optional position and cue a voice writing [10, 20]. Probe returns the tuple, but pull throws even with two buffer entries per subject, because a rest-less custom channel defaults to one axis. The public Columns type accepts that channel.
- evidence: read
- severity: medium
- fix: src/engine/fold/channels.ts, src/types/mix.ts
- size: design
- cause: column width inferred only from the rest or stock width metadata
- confidence: sure

## Pulling inside a subject iterator redirects the outer pull's output
- where: src/engine/lanes/pull/pull.ts:288 (columnsOf)
- scenario: Pull x from a generator that performs one pull of x into a separate buffer before yielding its first subject. The nested call changes the shared x column descriptor, so the outer pull writes to the inner buffer and leaves its own untouched. This also occurs with lanes disabled.
- evidence: read
- severity: low
- fix:
- size: function
- cause: output array stored in a shared mutable column descriptor
- confidence: sure

## A numeric-first mixed tuple changes shape or disappears from recorded probes
- where: src/engine/lanes/pull/trail.ts:264 (noterFor)
- where: src/engine/lanes/pull/trail.ts:300 (noteLoop)
- scenario: Probe a custom channel of type [number, string] with rest [0, 'idle'] and value [5, 'active'], then cue a voice from current. Both recorders check only the first axis before writing into Float64Array. The second axis turns into NaN and the restored pose loses the channel, so the retarget falls back to its rest instead of starting from [5, 'active'].
- evidence: read
- severity: low
- fix:
- size: function
- cause: numeric tuple detection inspects only the first axis
- confidence: sure

## Pull history turns a one-axis vector into a scalar
- where: src/engine/lanes/pull/trail.ts:105 (poseIn)
- where: src/engine/lanes/pull/trail.ts:315 (valueAt)
- scenario: With position: vec(1, sum()), pull a nonzero position such as [12] and then cue from current. The trail returns 12 as the prior position. The vector interpolator looks up index 0 on that scalar and uses its fallback, so the new segment can start at zero instead of 12.
- evidence: read
- severity: medium
- fix: src/engine/lanes/pull/pull.ts
- size: function
- cause: column width is used to infer scalar versus vector shape
- confidence: sure

## A queued contiguous run can read a slot reassigned later in the same pull
- where: src/engine/lanes/pull/columns.ts:267 (copies)
- scenario: After warming up slots 0 through 20 on a lane, drop slot 2 and pull the subjects in slots 4 through 19, then the subjects in slots 1, 4, 3 and 20, in that order. The first 16 rows queue a contiguous block starting at 4. The repeated subject in slot 4 can move into free slot 2 after slot 1, and the last subject can move from 20 into the now-free slot 4 after slot 3. The first row's fixed block still reads slot 4 at flush, so it gets the last subject's values.
- evidence: read
- severity: medium
- fix: src/engine/lanes/pull/pull.ts
- size: function
- cause: queued fixed ranges survive lane slot renumbering
- confidence: likely

## Files read

src/engine/lanes/pull/columns.ts
src/engine/lanes/pull/pull.ts
src/engine/lanes/pull/trail.ts

<!-- done: 11 findings, files read: 3 -->
