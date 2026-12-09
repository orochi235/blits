## One out-of-order history load can leave every later sync scanning the entire gone list
- where: src/engine/voice/gone/gone.ts:153 (expireGone)
- scenario: Use paged history on a mix that continuously finishes voices and retains thousands in its in-memory window. Prepare an older time and read it back so `unpageMix` appends old voices behind recent ones. The resulting timestamp gap inflates `ix.slack`. Even after the restored voices page out again, later syncs scan all recent voices whenever the stale gap exceeds the memory window. Continued churn keeps at least one unsettled voice in the list, so the condition that resets slack never arrives. Once the old voices leave again, expiration should return to inspecting the expiring prefix.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: expiration keeps an ordering bound derived from removed voices
- confidence: sure

## Expiring one general voice scans all the surviving general voices
- where: src/engine/voice/gone/gone.ts:49 (remove)
- scenario: With paged history, continually finish one pageable voice per frame without a `subjects` list. Once the memory window fills, each sync can page a single voice from the chronological front. `remove` still walks and writes back the entire unsettled general index to remove that one voice. The work grows with every recent voice held in history, even when only one is due to leave.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: general index removal always compacts the surviving suffix
- confidence: sure

## Deferred group cleanup can retain retired subjects indefinitely after the mix goes inert
- where: src/engine/voice/gone/filed.ts:170 (sweep)
- scenario: On a mix without history, cue a finite voice naming tens of thousands of object subjects and probe them while it plays. Its last frame retires the voice and queues its populated long group for cleanup, but the frame's sweep processes only a share. A host such as the site's `loop()` stops syncing when the mix reports inert. Even after the host drops those subjects and discards its references, the group's sparse array holds them strongly until another sync. Cleanup should finish or release those references when the mix goes to sleep.
- evidence: read
- severity: medium
- fix: src/engine/mix/signals/rests.ts
- size: design
- cause: cleanup is deferred across syncs without accounting for sleep
- confidence: sure

## Files read

src/engine/voice/gone/filed.ts
src/engine/voice/gone/gone.ts

<!-- done: 3 findings, files read: 2 -->
