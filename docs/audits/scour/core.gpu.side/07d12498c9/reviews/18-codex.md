## An abandoned registration can leave behind a motion's first stretch
- where: src/gpu/mirrors.ts:121 (Mirrors.of)
- scenario: A spring's `from` callback replaces the GPU registration, removing the subject it is initializing. The relist tries to forget the stretch before the callback returns. `freshRun` then caches the old stretch as the abandoned mirror finishes construction. Registering that subject again after changing its starting position reuses the old value instead of initializing it afresh.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts
- size: function
- cause: registration cleanup precedes completion of initialization
- confidence: sure

## A field callback can reenter a dirty fold until the stack overflows
- where: src/gpu/side.ts:288 (GpuSide.refresh)
- scenario: Fold a mix with a spring on one channel and a shader reading a subject field on another. Have the field callback also query the spring with `side.channel()`. After the first successful fold, retarget the spring and call `m.touch()` outside the callback. The next field upload runs the callback before `place()` prepares the dirty mirror and before submission takes its changes. With the same registration and a stirred mirror, the nested query passes the refresh guard and repeats the upload until it throws. A nested query should reuse an available answer or return null while that fold is in progress.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: refresh guards registration replacement but admits same-list reentry while a mirror is dirty
- confidence: sure

## A projection callback can make a live GPU mix fall back for the rest of its frame
- where: src/gpu/side.ts:296 (GpuSide.refresh)
- scenario: Between sync and the first GPU query, sample a projection of mix A whose patch asks for a spring channel from a separate live GPU mix B. B's fold inherits the projection's `reading.live = false`, so eligibility refuses the spring. Back outside the projection, asking B for the channel at the same frame returns the cached null even though the spring can fold live. The projection must not publish a fallback under B's live frame key.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the live GPU fold inherits its caller's projection context
- confidence: sure

## Files read

src/gpu/mirrors.ts
src/gpu/reasons.ts
src/gpu/side.ts
src/gpu/submit.ts

<!-- done: 3 findings, files read: 4 -->
