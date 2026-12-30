## A nested channel read can recursively restart a fold with a stirred motion
- where: src/gpu/side.ts:289 (refresh)
- scenario: Fold a spring on side A, then fold the same patch on side B, which takes its motion watch. Call A's mix.touch() to refresh shader subject fields. If A's fieldsOf callback reads A.channel(), the frame markers already match but A's mirror still reports stirred from the lost watch. The nested read dispatches again before place() can restore the watch or the outer fields upload can finish, so fieldsOf runs repeatedly until the stack overflows. A nested read should return without restarting the active fold.
- evidence: read
- severity: medium
- size: function
- cause: the in-flight guard only covers a changed registration
- confidence: sure

## Relisting from a motion initializer leaves first stretches cached for removed subjects
- where: src/gpu/mirrors.ts:121 (Mirrors.of)
- scenario: Register a string subject ID and have the spring's from callback replace the registration with an empty list. Mirrors.relist forgets the departing subject before Motions.freshRun has cached its stretch. The constructor then finishes and caches the stretch after the cleanup, and the rebuild clears mirror rows only. Registering that ID again reuses the removed subject's initializer result. Repeating this with new string IDs leaves their stretches in the motion's strongly keyed store even after closing the side.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts
- size: function
- cause: relist cleanup precedes completion of the abandoned fold
- confidence: sure

## A failed repeat fold can still be read as the preceding frame
- where: src/gpu/side.ts:318 (refresh)
- scenario: Successfully call channel('x'), then report an input change on an unrelated live mix, which invalidates GPU folds through the global input count without moving this mix's frame. Have an existing per-subject weight callback now throw on read('x'). That read returns null, but turn() skipped the same-frame attempt and discardSource() leaves Readback.last intact. On the next sync, let the callback succeed and read 'x' again. With a free staging slot, the pending request can copy the earlier successful output as the preceding frame even though the last attempt for that frame failed. The failed attempt should leave no source for the next frame.
- evidence: read
- severity: medium
- fix: src/gpu/readback.ts
- size: function
- cause: failure only invalidates the deferred-copy source
- confidence: sure

## A fold without overflow diagnostics can overwrite flags still waiting to be read
- where: src/gpu/submit.ts:49 (submit)
- scenario: In development, fold one subject's four-axis ordered color channel twice while the first stack-diagnostic map is pending. The second fold leaves its flag at word four marked unread. Switch to an already compiled fold of five ordinary scalar channels, keeping the color channel on the CPU with a CPU-only writer. Its fifth output overwrites word four in the same five-word-or-larger buffer. Switch back before the map settles. StackWarnings.before sees the old unread layout and skips resetting it. The next copy can report a stack overflow from the fifth scalar's nonzero bits even though the color fold never overflowed.
- evidence: read
- severity: low
- fix: src/gpu/stack-warnings.ts
- size: function
- cause: flag preservation ignores intervening writes by kernels without flags
- confidence: sure

## Files read

src/gpu/mirrors.ts
src/gpu/reasons.ts
src/gpu/side.ts
src/gpu/submit.ts

<!-- done: 4 findings, files read: 4 -->
