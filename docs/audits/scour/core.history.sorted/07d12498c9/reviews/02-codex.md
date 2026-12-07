## Input history overwrites a paused frame's reading with a later frame's value
- where: src/engine/history/history.ts:266 (recordInput)
- scenario: Run with input history, pause the transport at mix time 100, and probe an input signal reading 0.2. On another host frame while paused, let the signal read 0.8. The second probe rewrites the first frame's entry at the same mix time. Calling project({frame: firstPausedFrame}) uses 0.8 for the earlier frame, which showed 0.2.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/seek.ts, src/engine/history/tape/project.ts, src/engine/fold/weigh.ts
- size: design
- cause: input entries coalesced and replayed by mix time instead of frame
- confidence: sure

## History treats different host objects with undefined fields as identical
- where: src/engine/history/history.ts:51 (same)
- scenario: A patch declares a host field called options and checks whether it owns key enabled. Change the field from {enabled: undefined} to {disabled: undefined} on the next frame. The keys have equal counts and comparing the value of enabled on both sides yields undefined, so recordHost discards the change and a historical read can report enabled as present.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: key membership omitted from deep equality
- confidence: sure

## History misses changes to dates and other host values with internal state
- where: src/engine/history/history.ts:48 (same)
- scenario: A patch declares a host Date field and reads its timestamp. Update the date from one frame to the next. The cloned dates have no enumerable keys, so recordHost retains the old timestamp and a historical projection reads it even at the later frame.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: deep comparison only checks enumerable properties
- confidence: sure

## Changed cyclic host data can make the next history probe throw
- where: src/engine/history/history.ts:52 (same)
- scenario: A patch declares a field containing an object with a self-reference followed by a numeric setting. Cloning the field preserves the cycle. On the next frame, changing the setting and probing recurses through the self-reference before the comparator reaches the setting, eventually throwing a stack overflow.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: recursive equality has no visited-pair tracking
- confidence: sure

## History skips host fields whose names are inherited from Object.prototype
- where: src/engine/history/history.ts:245 (recordHost)
- scenario: A host object has its own numeric constructor field, and a patch lists constructor in reads. The empty fields object already inherits that name, so history never saves it. A past projection inherits the current host value after the field changes.
- evidence: read
- severity: low
- fix:
- size: line
- cause: inherited properties count as fields already recorded
- confidence: sure

## Host history grows without bound during a long pause with live host updates
- where: src/engine/history/history.ts:247 (recordHost)
- scenario: Leave a mix paused at rate 0 with input history and a patch that reads a changing host value, such as a pointer coordinate. Keep syncing and probing newly encountered subjects as the value changes, so the probes reach recordHost even though mix time is unchanged. Every changed frame adds a cloned entry at the same mix time. The age test never discards them, even as Frames drops the old paused frame numbers and they are no longer queryable.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: host log expires by mix time alone
- confidence: sure

## Voice controls grow without bound during a long pause with handle writes
- where: src/engine/history/history.ts:75 (noted)
- scenario: Keep a transport at rate 0 and adjust a voice's weight across host frames, for example with a slider. Each adjustment appends controls at the paused mix time. The mix-time cutoff never reaches those entries, so they remain in memory long after the paused frames they describe have been discarded.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: controls expire by mix time alone
- confidence: sure

## Reviving a paged voice loses the band transitions it still held in memory
- where: src/engine/history/pack.ts:58 (packHeld)
- scenario: Use a short history window and a described voice contributing to a rest-less channel with hysteresis. Probe it on above the high threshold, leave its weight in the hysteresis interval, then finish the voice before another band transition. When the voice is paged and revived for an earlier read, its packed record lacks bandLog. The on transition can have remained in that log as its last predecessor and never have been paged as a separate band record. A projection that builds a fresh record then has no historical band state and can drop a contribution that was still on.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: packed records omit band history
- confidence: sure

## Unpacking a record exposes stored arrays to live mutations
- where: src/engine/history/pack.ts:82 (unpackHeld)
- scenario: Let a store hand back its retained plain data by reference. Making the first setting.keep call on a revived record shifts the stored kept array itself. The same alias at line 87 lets recordInput append or rewrite entries in the stored inputs array. Reloading the same packed record can then lose its kept value or gain input readings that were never paged.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: mutable record fields are reused directly from packed data
- confidence: sure

## A historical motion projection can cache initial runs for every requested ID
- where: src/engine/history/then.ts:25 (sampleThen)
- scenario: Project a historical frame of a general motion voice over a succession of string IDs that are only inspected in projections. Each ID without a live run is inserted into that live patch's fresh-run cache, whose primitive entries are strong references. Dropping the projection does not free any of them, and the host has no live subjects for those IDs to drop as part of its normal lifetime management.
- evidence: read
- severity: medium
- fix: src/values/motion/motions.ts
- size: function
- cause: read-only sampling uses the live first-run cache
- confidence: sure

## Historical motion sampling silently drops untimed changes already made by the cut
- where: src/engine/history/then.ts:36 (sampleThen)
- scenario: Set a motion subject to 10 without a timestamp before its first probe, then project a historical frame after that call while the subject is still unprobed live. The change is already in the run but is waiting for its first sample to stamp it. A live first probe applies it at that sample's voice time. Historical sampling instead breaks on its missing timestamp, or filters it out if a later change is also pending, and returns the initial value.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: historical replay only applies explicitly timed changes
- confidence: sure

## Paused frames stay seekable far past the configured host-time window
- where: src/engine/history/frames.ts:44 (Frames.push)
- scenario: Set history.ms to 1000, pause at frame A, then sync just once after a minute at rate 0. A is expired by host time, but the expired prefix has fewer than 32 entries. A frame-addressed project or seek still finds A through numbered. If the clock resumes on the following sync, the old run is never subjected to the same-time expiry check again.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: batching expiry also delays removal from the searchable range
- confidence: sure

## Historical motion can change retroactively when a future change is added
- where: src/engine/history/then.ts:34 (sampleThen)
- scenario: Commit a tween retarget at voice time 100, then commit a backdated set at voice time 50. Inserting that older stretch leaves the already committed stretch at 100 intact. Record a frame after both calls at 120. Projecting it uses the intact stretch until an unrelated change is made after the frame. Now sampleThen rebuilds the retained changes sorted by effect time, applies the set first, and recomputes the tween's landing at 100. The same frame returns a different value even though the later change was excluded.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: rebuilding from effect times discards original stretch dependencies
- confidence: sure

## Host history collapses negative and positive zero
- where: src/engine/history/history.ts:46 (same)
- scenario: A patch derives a direction from the sign of a host offset using Object.is(offset, -0). Change the offset from -0 to +0 in a new frame. The equality shortcut suppresses the new host sample, so projection of the new frame can report the previous direction.
- evidence: read
- severity: low
- fix:
- size: line
- cause: strict equality merges distinct signed zeros
- confidence: sure

## Files read

src/engine/history/frames.ts
src/engine/history/history.ts
src/engine/history/pack.ts
src/engine/history/sorted.ts
src/engine/history/then.ts

<!-- done: 14 findings, files read: 5 -->
