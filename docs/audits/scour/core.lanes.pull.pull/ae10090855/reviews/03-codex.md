## Repeated pulls at one mix time grow the trail without bound
- where: src/engine/lanes/pull/trail.ts:46 (Trail.record)
- scenario: Sync once, pause the mix, and keep pulling the same subjects into a reusable output buffer on each render → every pull allocates and retains its own subject list and column buffers for the same timestamp, although the latest values supersede the earlier copies.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: each pull appends an entry even when it supersedes an existing sample
- confidence: sure

## Inactive trail entries keep subjects from expired frames alive
- where: src/engine/lanes/pull/trail.ts:42 (Trail.record)
- scenario: Pull many batches of temporary objects per frame, then switch to one batch per frame and drop the temporary subjects → after both frame records rotate, the unused entries still hold their subject arrays and any indexes, keeping expired objects alive.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: recycling a frame only resets its active count
- confidence: sure

## Dropped probe rows retain copied object values
- where: src/engine/lanes/pull/trail.ts:198 (Probes.release)
- scenario: Probe a large set of subjects with object-valued channels, drop them all, and keep the mix alive for a smaller set → the freed rows retain the copied objects until the exact rows are reused. Clearing probe history on seek likewise leaves the copied objects behind.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: row invalidation leaves the reference store populated
- confidence: sure

## A generator that pulls into its own buffer redirects the outer pull
- where: src/engine/lanes/pull/pull.ts:288 (columnsOf)
- scenario: Call pull with a generator and output A. Have the generator make a pull of the same channel into B before yielding the outer subjects → the outer call's cached column now points at B, so the outer call overwrites B and leaves A untouched. If B is smaller, the outer call already checked capacity against A.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: active calls share mutable column destinations
- confidence: sure

## Pulling a rest-less vector rejects a valid multi-axis pose
- where: src/engine/lanes/pull/pull.ts:296 (columnsOf)
- scenario: Use a two-axis channel defined by vec(2, last<number>()), cue a patch that supplies [3, 4], and pull into a two-element buffer → the column is assigned width 1 because the channel has no rest, and writeValue throws on the valid two-axis pose.
- evidence: read
- severity: medium
- fix: src/engine/fold/vec/vec.ts
- size: function
- cause: rest-less vector construction omits its known width
- confidence: sure

## The trail turns one-axis vector samples into scalars
- where: src/engine/lanes/pull/trail.ts:105 (poseIn)
- scenario: Pull a vec(1, sum()) channel while its pose is [4], then cue a keys voice from current → the trail supplies 4 as the base instead of [4], so the vector interpolation cannot read the starting axis and falls back to its fill value.
- evidence: read
- severity: medium
- fix: src/engine/lanes/pull/pull.ts
- size: design
- cause: trail metadata records width without recording value shape
- confidence: sure

## An absent value in the latest pull resurrects an earlier value
- where: src/engine/lanes/pull/trail.ts:106 (poseIn)
- scenario: At one mix timestamp, pull a rest-less numeric channel while its voice contributes, turn its level to zero, and pull the same channel again. Cue from current → the newer NaN marker is skipped, so the older value is used even though the latest pull observed no contribution.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: reconstruction conflates a recorded absence with a channel never pulled
- confidence: sure

## The trail ignores channels named like properties of Object.prototype
- where: src/engine/lanes/pull/trail.ts:102 (poseIn)
- scenario: Define a numeric channel named constructor, pull it, then cue from current → the trail skips the channel because an empty object's inherited constructor already passes the membership test, so it cannot recover the saved numeric base or velocity.
- evidence: read
- severity: low
- fix:
- size: line
- cause: inherited properties count as previously recorded channels
- confidence: sure

## Dropping a pulled subject leaves its old state in pull history
- where: src/engine/lanes/pull/trail.ts:53 (Trail.record)
- scenario: Pull an object with a non-rest value, drop it, and reuse that object for a new voice cued from current before pulling it again → the old numeric sample is still visible to the retarget. The same trail holds the object alive if the caller discards it instead.
- evidence: read
- severity: medium
- fix: src/engine/voice/drop.ts, src/engine/lanes/pull/pull.ts
- size: design
- cause: subject teardown does not invalidate remembered pull state
- confidence: sure

## Renumbering can recycle a slot still queued for a block copy
- where: src/engine/lanes/pull/pull.ts:243 (readAll)
- scenario: With an active all-laned voice and distinct values by subject, warm a dense list whose subjects match slots 0 through 20. Drop subject 17, then pull subjects 0 through 16 followed by subjects 16, 15, and 20. The repeat of 16 takes the vacant slot 17 and joins the queued block beginning at 0. Subject 20 then moves into the newly freed slot 16 before flush → the block reads subject 20's value at row 16 instead of subject 16's.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: queued contiguous runs retain physical slots across renumbering
- confidence: sure

## Collected probe subjects never give back their sample rows
- where: src/engine/lanes/pull/trail.ts:177 (Probes.rowOf)
- scenario: With retarget sampling enabled, repeatedly probe temporary object subjects into a reusable pose and let the subjects be garbage-collected without an explicit drop → their chain heads disappear from the weak store, but successive probes keep allocating row numbers and growing the pose buffers for subjects that are already gone.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: only explicit drops recycle a row
- confidence: sure

## Pulling other subjects erases the previous sample needed for a sparse subject's velocity
- where: src/engine/lanes/pull/trail.ts:38 (Trail.record)
- scenario: Pull A at time 0, pull only B at time 16, then pull A again at time 32 and cue A from current → A's earlier reading has been evicted by the unrelated pull, so the retarget leaves standing even when A's last two readings show motion.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: the trail rotates globally instead of retaining two readings per sampled subject
- confidence: sure

## A pre-sync probe can mask every later timed sample for a retarget
- where: src/engine/lanes/pull/pull.ts:73 (keep)
- scenario: Probe A without an output object before the first sync, then sync and pull A at two live timestamps before cueing from current → the untimed rest pose remains in lastPoses while live readings go to the trail. The sample sorter compares its NaN time against valid times and keeps it first, so the retarget starts from the old rest.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: untimed pre-sync poses enter chronological sample history
- confidence: sure

## A generator that syncs before yielding leaves the outer pull on the wrong clock
- where: src/engine/lanes/pull/pull.ts:93 (pull)
- scenario: Pass a generator that performs the mix's first sync before yielding its first subject, with a voice that plays at that time → pull returns rests because it captured an unsynced timestamp before iterating, although the mix is live when the subject is actually read. After later syncs from a generator, the trail can label newly read values with the older timestamp.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the timestamp is captured before running user iteration
- confidence: sure

## Pull ignores a custom iterator on an array
- where: src/engine/lanes/pull/pull.ts:106 (pull)
- scenario: Pass an array whose Symbol.iterator yields its elements in reverse order, or yields only the currently selected elements → pull reads the array by index, producing the wrong order or throwing a capacity error despite the yielded elements fitting the buffer.
- evidence: read
- severity: low
- fix:
- size: function
- cause: array detection assumes the default iterator
- confidence: sure

## Files read

src/engine/lanes/pull/columns.ts
src/engine/lanes/pull/pull.ts
src/engine/lanes/pull/trail.ts

<!-- done: 15 findings, files read: 3 -->
