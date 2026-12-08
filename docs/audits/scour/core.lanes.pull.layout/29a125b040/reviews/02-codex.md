## A paused mix retains every distinct pull at the paused time
- where: src/engine/lanes/pull/trail.ts:52 (Trail.record)
- scenario: Pause a live mix and keep pulling the changing visible subjects as a user pans a viewport. Each distinct ordered list gets its own retained subject array and column buffers. With mix time fixed, the active frame never rotates, so memory and the search for a matching pull grow throughout the pause.
- evidence: read
- severity: medium
- size: design
- cause: whole pull snapshots keyed by exact list and mix time
- confidence: sure

## A rest-less numeric tuple is assigned a one-number column
- where: src/engine/lanes/pull/layout.ts:52 (columnsOf)
- scenario: Use a kit channel made with `last<[number, number]>()` and cue a pose with `[10, 20]` for that channel. Pull one subject into a two-element Float64Array. The layout records one axis because the channel has neither a rest nor a registered width, then the pose writer throws on the two-element value. The public pull contract includes arrays of numbers and probe returns this tuple.
- evidence: read
- severity: medium
- fix: src/engine/lanes/pull/pull.ts, src/engine/fold/channels.ts
- size: design
- cause: unknown array width defaults to scalar
- confidence: sure

## A callback can change the array after pull validates its capacity
- where: src/engine/lanes/pull/pull.ts:91 (pull)
- scenario: Pass an ordinary one-element subject array with one scalar output place. While reading the first subject, a general-path patch appends a second subject to that array. The pull loop sees the new length after capacity was checked and reads another row. The scalar write beyond the output is ignored, then the trail tries to construct a two-element view of the one-element buffer and throws after the first row has already been written. An in-progress pull needs a consistent subject sequence and capacity.
- evidence: read
- severity: medium
- size: function
- cause: mutable array retained across caller callbacks
- confidence: sure

## Reentrant pulls can erase the outer pull's remembered chain
- where: src/engine/lanes/pull/pull.ts:225 (readAll)
- scenario: Prime a pull of `[A, undefined]` with a general-path patch. Advance time and pull the same array. While folding A, have a guarded patch callback pull `[B]` on the same mix. The nested pull trims the shared cached heads to one entry and clears the second slot. The outer pull still considers its cache current, so the missing second subject entry compares equal to the actual `undefined` subject. It passes a missing chain into the fold, which throws while reading it.
- evidence: read
- severity: medium
- size: design
- cause: shared mutable pull cache across nested calls
- confidence: sure

## Pull history uses the first reading of a repeated subject
- where: src/engine/lanes/pull/trail.ts:135 (poseIn)
- scenario: Pull `[A, B, A]` through a general-path patch. While reading B, change the input for A and call `touch(A)`. The last row then contains the new value for A, but the index built for a retarget from current maps A to its first row. The retarget starts from the earlier value.
- evidence: read
- severity: low
- size: line
- cause: reverse scan overwrites the last occurrence
- confidence: sure

## Empty column pulls displace the samples needed for retarget speed
- where: src/engine/lanes/pull/trail.ts:38 (Trail.record)
- scenario: Pull a moving subject's x column at two successive mix times, then call `pull([subject], {})` at a third time. Cue a retarget from current. The empty pull rotates the trail and reports an empty pose, leaving one x sample and dropping the observed velocity even though no new channel value was read.
- evidence: read
- severity: low
- size: line
- cause: column-free calls advance the sample history
- confidence: sure

## Prototype getters for output columns are silently ignored
- where: src/engine/lanes/pull/layout.ts:40 (columnsOf)
- scenario: Pass a class instance with a public `get x()` returning its Float64Array as the output for a kit's x channel. The instance satisfies the structural Columns type, but its getter is on the prototype, so Object.keys never visits x. Pull succeeds and leaves the buffer untouched.
- evidence: read
- severity: low
- size: function
- cause: column discovery only considers enumerable own properties
- confidence: sure

## Pull history restores a sample after the subject has been dropped
- where: src/engine/lanes/pull/pull.ts:149 (pull)
- scenario: Pull `[A, B]` with an off-lane patch. The pull writes A's x value, then B's callback calls `drop(A)`. Drop clears A's existing retarget history, but the call records both rows after B returns, adding A's just-forgotten value back. Reusing A as a subject for a retarget from current can start from the pose it had before the drop.
- evidence: read
- severity: medium
- fix: src/engine/lanes/pull/trail.ts, src/engine/voice/drop.ts
- size: design
- cause: deferred trail commit ignores drops during the pull
- confidence: sure

## Files read

src/engine/lanes/pull/columns.ts
src/engine/lanes/pull/layout.ts
src/engine/lanes/pull/pull.ts
src/engine/lanes/pull/trail.ts

<!-- done: 8 findings, files read: 4 -->
