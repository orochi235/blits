## A projection can leave a span child waiting after its earliest mark becomes available
- where: src/engine/history/tape/ahead.ts:178 (playTo)
- scenario: In a taped mix, give a queued span child an anchored earliest time 30 ms after a scored bell announcement, as in the paging tests. Record the bell at 200 ms and rewind to before it. Project to a time when the child was playing. Replay makes the announcement on the copy, but moving the copied mix calls place without enabling refloor on the projection. The child's old fit still leaves it waiting, whereas replay on the live mix refits it and starts it after the bell.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/tape.ts, src/engine/mix/move.ts, src/engine/time/place.ts
- size: function
- cause: the move used by projection replay suppresses span refits
- confidence: sure

## An intermediate projection stop forgets voices that depart during the projection
- where: src/engine/history/tape/ahead.ts:68 (playAhead)
- scenario: Record a finite scored lead ending at 100 ms and a follower cued at 120 ms with a start anchored after the lead's end. Keep an unrelated stepping voice active throughout. Rewind to before 100 ms and project past 120 ms. The lead exists in the initial copy and retires at the intermediate end mark, entering that stage's departure index. The next stage copies neither that index nor the gone list. The follower's replayed cue cannot resolve the lead and waits, while the live replay can resolve it. The lead departs during the projection, rather than before it is created.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/placed.ts
- size: function
- cause: restaging transfers active voices only
- confidence: sure

## Copying a mix after an earlier member drops can reverse cross-mix placement order
- where: src/engine/history/tape/copy.ts:25 (standIn)
- scenario: On one transport, create two temporary mixes, then A and B, then drop the temporary mixes. Give A a pending lead waiting for a scored announcement and B a pending follower waiting for the lead's scored start. Announce the mark and ask for the follower's timing before syncing. A joins the copy at slot 0 and is assigned its original slot 2. B joins at slot 1 and is inserted before A, then is assigned slot 3 without reordering. The timing pass visits B before A and sees an unplaced lead. The next live sync places A before B and resolves both starts.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts, src/engine/mix/mixer.ts
- size: function
- cause: original slots are assigned after sorted insertion
- confidence: sure

## Debugger page inspection splits the restored history of a shared motion
- where: src/engine/history/tape/inspect-page.ts:114 (historySource)
- scenario: Cue the same tween patch in two long-lived voices on disjoint named subjects, A first and B second. Retarget A's subject and play far enough for its early stretches to page out. Prepare an old frame on those stretches and inspect A's subject in the debugger. Stretch pages are filed under the motion's latest owner voice, B, including those for A's subject. Inspection clones the motion for B alone and restores the stretch into that clone. A samples the live motion with the stretch still missing, while a normal historical read restores it into the motion shared by both voices.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: motion isolation is keyed by voice ID instead of shared motion identity
- confidence: likely

## Files read
src/engine/history/tape/ahead.ts
src/engine/history/tape/copy.ts
src/engine/history/tape/inspect-page.ts
src/engine/history/tape/placed.ts
<!-- done: 4 findings, files read: 4 -->
