## Pull history grows on every read while the mix clock is paused
- where: src/engine/lanes/pull/trail.ts:45 (Trail.record)
- scenario: Pause a mix with rate = 0 and keep pulling a fixed list into the same arrays on each render. Before the first current retarget, every call appends a new subject list and copies the columns even though the mix time never changes. Memory and the work of searching the frame grow with the number of renders at that time. The trail only needs the latest write for each subject and channel at that time.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: append-only samples within a frame
- confidence: sure

## Inactive pull records keep old subjects alive indefinitely
- where: src/engine/lanes/pull/trail.ts:42 (Trail.record)
- scenario: Batch a large group in a second pull at one frame, drop those subjects, then perform just one pull per frame thereafter. Recycling the frame resets its count but never clears the second record, so its subject list and any built index retain the dropped group beyond the two recorded frames.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: inactive frame entries retain references
- confidence: sure

## Dropped and invalidated probe rows retain object-valued channels
- where: src/engine/lanes/pull/trail.ts:198 (Probes.release, Probes.clear)
- scenario: Probe subjects with object-valued last channels, then drop them or seek and continue with fewer subjects. The copied objects in both halves of each abandoned row remain reachable through other until that particular row is reused, potentially for the life of the mix.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: row invalidation skips reference cleanup
- confidence: sure

## Dropping a subject leaves its pulled pose available to a new voice
- where: src/engine/lanes/pull/trail.ts:73 (Trail.frames)
- scenario: Pull a subject at a nonzero pose, remove its old voice, drop the subject, then reuse its ID for a new voice cued from 'current'. The subject's probe and object pose records were removed, but the trail still returns the pre-drop pose and can supply its pre-drop velocity. The new subject should start with freshly folded state. The trail also keeps a dropped object subject strongly reachable until its entries are overwritten or cleared.
- evidence: read
- severity: medium
- fix: src/engine/voice/drop.ts
- size: design
- cause: drop does not invalidate pull history
- confidence: sure

## A one-axis vector comes back from the pull trail as a scalar
- where: src/engine/lanes/pull/trail.ts:105 (poseIn)
- scenario: Pull a moving vec(1, sum()) channel in two frames before cueing a voice from 'current'. The column correctly contains one number per row, but the trail hands the retarget a number instead of a one-element vector for both the base and the velocity.
- evidence: read
- severity: medium
- fix: src/engine/lanes/pull/pull.ts
- size: function
- cause: column width substitutes for channel value shape
- confidence: sure

## A later pull of an absent channel resurrects the earlier value from that time
- where: src/engine/lanes/pull/trail.ts:102 (poseIn)
- scenario: Read a rest-less numeric channel, turn off its contribution without advancing mix time, then pull the same subject and column again. The second pull writes NaN for absence. When a current retarget reads the trail, the missing value leaves the channel unmarked and the first pull's obsolete value supplies the base.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: absence is treated as an unwritten channel
- confidence: sure

## Pull history skips numeric channels named after Object.prototype properties
- where: src/engine/lanes/pull/trail.ts:102 (poseIn)
- scenario: Use a numeric channel named toString and pull a subject at two distinct values. Pull writes the channel, but the trail skips it because toString already exists on the pose prototype. A current retarget loses the pulled base value and velocity for the channel.
- evidence: read
- severity: low
- fix:
- size: function
- cause: inherited properties count as recorded channels
- confidence: sure

## Pull rejects numeric array channels without a declared rest
- where: src/engine/lanes/pull/pull.ts:297 (columnsOf)
- scenario: Use last<[number, number]>() for an optional numeric pair and give pull two output cells per subject. Probe returns the pair, but pull assumes a width of one and throws as soon as the channel has a value. The public Columns type and pull contract include numeric array channels with no value at rest.
- evidence: read
- severity: medium
- fix: src/engine/lanes/pull/trail.ts
- size: design
- cause: width inferred only from a rest or private width metadata
- confidence: sure

## A nested pull from a subject iterator redirects the outer pull's output
- where: src/engine/lanes/pull/pull.ts:288 (columnsOf)
- scenario: Pass a generator that performs a pull into an inner x array before yielding a subject for the outer pull into a different x array. Both calls share the same cached Column object, so the inner call replaces its out pointer. The outer call overwrites the inner array and leaves its own array untouched.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: mutable output binding is shared across calls
- confidence: sure

## Pull can use the pre-sync state for subjects yielded after a sync
- where: src/engine/lanes/pull/pull.ts:93 (pull)
- scenario: Before the first sync, start a pull with a generator that calls sync twice to advance a cued animation before yielding its first subject. Pull snapshots NaN before running the iterator and treats every row as a rest read, although the subject is yielded at a live time and probe would return the animated pose.
- evidence: read
- severity: low
- fix:
- size: line
- cause: mix time captured before consuming the iterable
- confidence: sure

## A chain invalidated during a pull can still be reused for a later row
- where: src/engine/lanes/pull/pull.ts:226 (readAll)
- scenario: Warm a pull of [a, b], then repeat it on a frame where a general-path patch evaluating a cues an immediately active voice naming b. Cueing invalidates b's chain. The cached-position branch still uses b's old head because current was computed before either row ran, so a general-path fold can omit the new voice until the next pull. The end-of-pull version check only protects future calls.
- evidence: read
- severity: medium
- fix: src/engine/lanes/pull/columns.ts
- size: function
- cause: chain validity is assumed for the duration of the pull
- confidence: likely

## A mix keeps former output buffers after the caller stops pulling their columns
- where: src/engine/lanes/pull/pull.ts:302 (columnsOf)
- scenario: Pull a large position buffer once, discard it on the host, and continue pulling only a small opacity buffer. The mix keeps the position buffer alive through its per-channel cache for the rest of its life. In the lane path the completed queue also keeps its last column set and slots array until another queue replaces them.
- evidence: read
- severity: medium
- fix: src/engine/lanes/pull/columns.ts
- size: function
- cause: temporary output and queue references outlive the call
- confidence: sure

## Files read
src/engine/lanes/pull/columns.ts
src/engine/lanes/pull/pull.ts
src/engine/lanes/pull/trail.ts
<!-- done: 12 findings, files read: 3 -->
