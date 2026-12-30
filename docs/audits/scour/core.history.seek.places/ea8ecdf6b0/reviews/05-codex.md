## Paused pruning releases a dropped subject that a numeric seek still needs
- where: src/engine/history/seek/places.ts:146 (firstInReach)
- scenario: With 50 ms of taped history, plot `a`, sync at 0 and 100, then pause at mix time 100 and drop `a`. Keep issuing touches and syncs until the paused frames through the drop have expired. The 0 frame still anchors a numeric seek or project to 50. Pruning skips that frame when it looks for somewhere before the drop to land, so it releases `a` and the seek or projection to 50 loses its index. The retained anchor should still show `a` at its plotted position.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/places.ts
- size: line
- cause: cutoff skips the retained predecessor frame
- confidence: sure

## A queued numbered seek can land on a later frame at the same time after paging
- where: src/engine/history/seek/entry.ts:107 (pin)
- scenario: With a store such as the test memory store, record two distinct frames at mix time 20 while paused. Resume the transport, start a debugger hold, and queue a host seek to the earlier numbered frame while it is still resident. Step the hold forward until both frames page out, then prepare their time and free the hold. The saved frame object is absent from memory, so the queued seek falls back to time 20 even though the prepared page still contains the original numbered frame. The numeric seek restores the later frame at 20, including edits the requested frame predates.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/entry.ts, src/engine/history/unpage.ts
- size: function
- cause: resident object identity cannot survive paging
- confidence: sure

## A replacement plot frees an unused index reserved for a rewound tape branch
- where: src/engine/history/seek/places.ts:233 (Places.set)
- scenario: On a taped mix with an empty plot, place `a` at index 0 in a later frame and seek back before that placement. Replace the plot with another empty list backed by an array with spare room, then place `b` on a new branch. The plot never claimed index 0, but clearing all reservations lets `b` take it. Seek back again and switch to the original branch. The rewound `b` now reserves 0, so `a`'s original placement has to replay at another index. An undone placement remains replayable across a replacement plot, and an index the new plot leaves vacant should stay reserved while its branch can replay it.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/places.ts
- size: function
- cause: replacement clears all rewound reservations
- confidence: sure

## Files read

src/engine/history/seek/entry.ts
src/engine/history/seek/places.ts
<!-- done: 3 findings, files read: 2 -->
