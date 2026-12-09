## Spatial edits leave the current frame's general-path finder results stale
- where: src/engine/mix/plot.ts:68 (moved), src/engine/mix/plot.ts:79 (put)
- scenario: Use the documented `within` finder over host positions with lanes disabled. Probe a subject inside the finder, change its position so the finder would exclude it, call `moved()` or `put()`, and probe again before syncing. The general path reuses the old membership stamped with `mix.frame`, so the voice still contributes. A lane refill calls the finder again and sees the edit.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: spatial mutations leave the finder frame stamp current
- confidence: sure

## Seeking a reversing span exactly to a child's end skips the child's end event
- where: src/engine/mix/move.ts:76 (moveTo), src/engine/mix/move.ts:177 (ahead)
- scenario: Start a span with a finite child at rate 1 and let the child play partway. Turn the span to rate -1, seek the span forward exactly to that child's fitted end, and sync again at the same timestamp. The first visit sees a negative heading, so meetsAt rejects the exact end and visitOne does not finish the child. The forward-settlement pass temporarily turns the span forward but has no held entry for that child, so it never processes the end or refits from it. The next advancing frame takes the child back inside its passes without having resolved played at the end crossed by the seek.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the held list is built before switching to the clocks used for forward settlement
- confidence: sure

## History can record a reversing span's temporary forward rate as its actual rate
- where: src/engine/mix/move.ts:165 (ahead), src/engine/mix/move.ts:194 (ahead)
- scenario: Use a short rolling history and an overrunning span whose fit report changes when a child ends. Turn the span back, seek it forward, and let the next sync arrive after a gap longer than the history window, while the seek still carries the child past its end. Forward settlement refits the span and calls noted under its temporary rate of 1. Noted appends the controls and trims old entries from the front. The finally block starts repairing entries at the old array length, which can now be beyond the new entry. Live play restores the negative rate, but a read back to the landing frame can load the temporary forward controls.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: control history is tracked by an array index that pruning shifts
- confidence: sure

## Registering a new finder subject on a paused mix leaves it invisible across syncs
- where: src/engine/mix/plot.ts:49 (place)
- scenario: Disable lanes, pause the mix with `rate = 0`, and probe a registered subject so a live voice's `within` finder has cached its results. Register a second subject with `place` and add the returned index to the host's finder results. Keep calling `sync` with increasing host times and probe the second subject. The mix time is unchanged and `place` never stirs the mix, so the syncs can all skip `move`. The finder keeps using the old frame's membership and the new subject stays excluded until an unrelated change advances the mix's frame.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: registering an index neither invalidates spatial reads nor marks the paused mix dirty
- confidence: sure

## Files read

src/engine/mix/hosts.ts
src/engine/mix/move.ts
src/engine/mix/plot.ts

<!-- done: 4 findings, files read: 3 -->
