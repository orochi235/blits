## A failed history key lookup leaves a rejected record published
- where: src/engine/voice/records/held.ts:110 (held)
- scenario: Use stored history with an object subject, a target that currently rejects it, and a keyOf callback that throws until a host registry has assigned the object an ID. The first probe throws. Register the ID and try again. The cached rejection bypasses both target and keyOf, so the failed read has become a successful recorded sighting without a history key. A successful retry should complete the meeting and index the key.
- evidence: read
- severity: medium
- fix: src/engine/voice/records/held.ts
- size: line
- cause: rejected record published before fallible key lookup
- confidence: sure

## Paged meeting removals lose the marker for object subjects
- where: src/engine/voice/records/held.ts:190 (trimMeetings)
- scenario: With stored history and keyOf returning numeric IDs, probe and drop several object subjects during a motion voice's stagger. Advance until their meeting removals are paged, then let the dropped objects be collected and their weak key entries finalized. Seek to a stored frame before the drops. The met pages carry null data, so the loader treats their numeric IDs as primitive subjects and restoreVoice inserts them into the motion's met set. Those phantom subjects have no record and landed skips them without deleting them. The restore should discard collected objects as it does for object-marked subject pages.
- evidence: read
- severity: medium
- fix: src/engine/voice/records/held.ts
- size: line
- cause: met pages omit the object-subject marker
- confidence: sure

## Paused history retains an unbounded log of motion meeting removals
- where: src/engine/voice/records/held.ts:181 (trimMeetings)
- scenario: Run a looping motion with a 500 ms stagger and 50 ms of in-memory history. Pause the mix 10 ms after cueing. Keep syncing host frames and probing and dropping the same subject before its stagger starts. Each drop appends a metRead entry. Frames.push discards old frames inside the paused run, but a pre-pause frame remains at the head because mix time never advances beyond the history window. trimMeetings stops at that head sequence, so the same subject's removals grow indefinitely even though only a bounded number of paused frames remain seekable.
- evidence: read
- severity: medium
- fix: src/engine/voice/records/held.ts
- size: function
- cause: expiration assumes discarded frames are a contiguous prefix
- confidence: sure

## Files read

src/engine/voice/records/held.ts
src/engine/voice/records/record.ts

<!-- done: 3 findings, files read: 2 -->
