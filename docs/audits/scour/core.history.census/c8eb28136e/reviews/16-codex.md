## Seeking back before the first keep changes a voice's fade
- where: src/engine/history/census.ts:111 (voiceFields)
- scenario: Cue a 300 ms fade for a patch that first calls setting.keep once elapsed exceeds 250 ms, seek the voice at mix time 100, play to 600, then seek the mix to 150 and play to 200 again. The voice keeps the later keeping flag, so the fade counts from the handle seek and produces a different weight from the original frame at 200. The flag should follow the frame, including when replay crosses the first keep again without probing. The repository's expected-failure seek test covers the backward case.
- evidence: read
- severity: medium
- fix: src/engine/voice/voice.ts, src/engine/history/seek/seek.ts, src/engine/history/tape/copy.ts
- size: design
- cause: rewindable keep state treated as host state
- confidence: sure

## Growing a self-referential output array can corrupt a driver-check baseline
- where: src/engine/history/host-equal.ts:21 (pairOutputPrefix)
- scenario: A driver returns an array containing itself at index zero and appends a number on the next tick. The prefix check seeds the two roots as equal, so index zero passes without comparing their lengths. Baseline reuses the old entry for index zero, which refers to the earlier ArrayFrame. Rebuilding the new frame then produces a root of length two whose first entry points to a different array of length one. The baseline should preserve the new frame's self-reference, so replaying the same driver output can pass.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/baseline.ts
- size: function
- cause: prefix comparison accepts a back-reference to the changing root
- confidence: sure

## A view changing from fixed length to length tracking is treated as unchanged
- where: src/engine/history/host-equal.ts:54 (equal)
- scenario: In an inputs-recorded mix, replace a fixed-length Uint8Array(buffer, 0, 4) host field with Uint8Array(buffer) over the same four-byte resizable ArrayBuffer. A shader or sampler patch can branch on the view's behavior when its buffer grows. Native snapshots of these views preserve their length tracking, but the equality test sees identical offsets, lengths, buffer flags and bytes and skips the replacement in host history. A historical read should see the tracking view after the replacement.
- evidence: read
- severity: low
- size: function
- cause: view comparison omits length-tracking mode
- confidence: sure

## A historical motion sample can inherit a position from a change made after its frame
- where: src/engine/history/then.ts:33 (sampleThen)
- scenario: Cue a linear tween from zero, book a retarget for voice time 100, and sync through 150 without probing the subject. After frame 150, book a set to 80 at voice time 50. Let the next probe commit both changes in voice-time order, then project frame 150. Filtering removes the set because it was made after the cut, but the surviving retarget already took its starting position from that set. The projection should release the retarget from the original tween's position at voice time 100. The same stale predecessor can survive a seek because the motion cut uses the same stretch selection.
- evidence: read
- severity: medium
- fix: src/values/motion/laws/changes.ts, src/values/motion/laws/chain.ts
- size: design
- cause: committed stretches retain predecessor state that the cut excludes
- confidence: sure

## Driver output comparison misses changes in symbol-keyed record data
- where: src/engine/history/host-equal.ts:100 (equal)
- scenario: A driver returns a plain output record with an enumerable symbol-keyed counter and a string-keyed symbol value. The symbol value sends output snapshots through cloneOutput, which preserves the counter. If the counter keeps increasing while rate is zero, sameOutput compares just the string keys and the driver checker misses the change.
- evidence: read
- severity: low
- fix: src/engine/mix/debug/baseline.ts
- size: function
- cause: output equality enumerates string keys only
- confidence: sure

## Files read

src/engine/history/census.ts
src/engine/history/host-equal.ts
src/engine/history/then.ts

<!-- done: 5 findings, files read: 3 -->
