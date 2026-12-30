## A reusable shared-buffer pack corrupts archived patch state
- where: src/engine/history/pack.ts:134 (packHeld)
- scenario: Use the repository's reusable pack-output pattern with a scratch typed array backed by a SharedArrayBuffer. Two subjects leave in one batch with different states. Each call to pack writes the subject's state into the scratch array and returns it. The two archived records share the backing bytes, so the first subject restores with the second subject's state. The copies handed to the store should retain their individual values.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: structured cloning copies the view while retaining its shared backing memory
- confidence: sure

## Restoring a crowd of departed subjects blocks on quadratic duplicate checks
- where: src/engine/history/unpage-voice.ts:108 (unpageVoice)
- scenario: Probe and drop 50,000 distinct numbered subjects on one voice in the same frame, let that frame's leavings page out, then seek back after preparing it. With an empty resident leaving list, restoring the batch still makes about 1.25 billion comparisons because each incoming record scans every record just appended. The synchronous seek blocks the caller even though each leaving already carries its frame, order and subject.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: duplicate detection scans the growing list for each restored leaving
- confidence: sure

## Files read
src/engine/history/leave-expiry.ts
src/engine/history/pack.ts
src/engine/history/unpage-voice.ts
src/engine/history/unpage.ts

<!-- done: 2 findings, files read: 4 -->
