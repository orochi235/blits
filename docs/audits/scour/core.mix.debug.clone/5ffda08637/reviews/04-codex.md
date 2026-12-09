## A pose clone freezes a length-tracking view when its buffer is encountered first
- where: src/engine/mix/debug/clone.ts:242 (clonedView)
- scenario: A watched pose contains a resizable ArrayBuffer followed by a Uint8Array created over it without an explicit length. The buffer is already in the clone's map when it reaches the view, so it constructs a fixed-length view. Resizing the watched copy's buffer then leaves the view at its old length, unlike the original and unlike the copy made when the view is visited first.
- evidence: read
- severity: low
- size: design
- cause: flexible view reconstruction uses an explicit length
- confidence: sure

## Driver comparison misses changes to bare buffers and DataView output
- where: src/engine/mix/debug/drivercheck.ts:209 (checks)
- scenario: A driver returns its DataView each frame and erroneously writes different bytes on shared transport or while paused. snapshot isolates the bytes, but same sees no enumerable keys on either DataView and treats different contents as equal. A raw ArrayBuffer or SharedArrayBuffer output has the same problem. The fallback snapshot also loses the bytes of an ordinary DataView next to an uncloneable proxy.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/outputs.ts
- size: design
- cause: enumerable-key comparison ignores binary storage
- confidence: sure

## A watched pose's shared bytes can change after capture or between watchers
- where: src/engine/mix/debug/frame.ts:24 (copyPose)
- scenario: A pose includes a Uint8Array on SharedArrayBuffer, as exercised by the debug clone tests. The host updates a byte after probe and before the next sync delivers its watched frame. The watcher sees the new byte. With two watchers, the first can also write through its copy and change what the second receives, because the buffer wrapper was cloned but its storage is shared.
- evidence: read
- severity: medium
- size: line
- cause: pose snapshots preserve native shared storage
- confidence: sure

## Seek checks miss stale output at the actual scrubbed frame
- where: src/engine/mix/debug/drivercheck.ts:280 (checks)
- scenario: A restoring driver caches the displayed pose and invalidates it only when sync advances, leaving the last displayed pose on the first frame the host draws immediately after a seek. The documented scrub path calls frame directly after seek. The checker syncs before calling frame again, so the cache can recover and pass. The two-seek test also skips drawing the destination frame.
- evidence: read
- severity: medium
- size: function
- cause: comparisons start after the next sync
- confidence: sure

## A one-time pause emission can slip through a full rolling log
- where: src/engine/mix/debug/drivercheck.ts:240 (checks)
- scenario: A five-entry rolling log has emitted only identical heartbeat values during normal play, so it looks like a static array after filling. On the first paused frame it erroneously replaces its oldest entry with a different event, then stays still. The baseline sees no observed shift and appended sees no growth, so the checker accepts the mutated log as its pause baseline. A per-frame array is allowed to change on the first paused frame, so the observed shape cannot resolve this case.
- evidence: read
- severity: medium
- size: design
- cause: cumulative output inferred from array contents
- confidence: sure

## The size check flags a bounded one-second cache at sufficiently slow playback
- where: src/engine/mix/debug/drivercheck.ts:310 (checks)
- scenario: Use the one-second mix-time cache from the slow-scene test with rate 0.002 and the default 240 frames. The 18,750-frame warmup cap reaches only 600 ms. Over the following 480 frames the cache gains 480 entries before its first eviction. The checker reports growth even though the cache reaches a stable bound once mix time advances a second.
- evidence: read
- severity: low
- size: function
- cause: measurements begin before the cache can fill
- confidence: sure

## A documented plain-object fold rest can throw when the mix makes its working copy
- where: src/engine/mix/debug/clone.ts:179 (copy)
- scenario: A custom channel folds into a plain rest value such as { points: [0], format: String }, updating points and retaining its formatting callback. Channel.copy is documented as optional for a plain object and checkFoldCopy accepts it. The blank-pose copy calls strict clone, which throws on the callback when the mix first needs the rest. A primitive-only array containing a callback takes the spread path and succeeds.
- evidence: read
- severity: medium
- size: design
- cause: copyability validated by container shape but cloning rejects nested callables
- confidence: sure

## Copying an error in a watched pose breaks aliases to its cause
- where: src/engine/mix/debug/clone.ts:125 (copied)
- scenario: A diagnostic pose returns { detail, error: new Error('failed', { cause: detail }) }, where detail is a plain object. The watcher receives a separate copy of detail inside error.cause because the Error subtree is cloned independently. Updating the copied detail leaves the copied cause stale, even though the pose used one object for both and a native clone of the whole pose would preserve that relationship.
- evidence: read
- severity: low
- size: design
- cause: native subgraph clone cannot reuse the outer identity map
- confidence: sure

## Files read

src/engine/mix/debug/clone.ts
src/engine/mix/debug/drivercheck.ts
src/engine/mix/debug/frame.ts
src/engine/mix/debug/outputs.ts

<!-- done: 8 findings, files read: 4 -->
