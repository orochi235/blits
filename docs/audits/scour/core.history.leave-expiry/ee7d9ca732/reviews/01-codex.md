## Historical projection recomputes the bounds of an already committed glide
- where: src/engine/history/then.ts:34 (sampleThen)
- scenario: Use a glide with a per-subject bounds callback, commit a push with the original bounds, and record a frame while the glide is moving. Change the bounds and commit another push at a later frame. Project the earlier frame. Filtering out the later push rebuilds the chain from its first stretch and lands the earlier push again. That calls the bounds callback with today's bounds and can change the projected value or velocity even though the original committed segment already contains the correct edges.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: surviving committed segments are reapplied after any cut
- confidence: sure

## A failed leaving pack loses earlier lives' archived send counts on retry
- where: src/engine/history/sent-pages.ts:48 (pageSent)
- scenario: Probe a fixed-step sending patch, drop its subject, and probe again in the same frame so both lives send. Let the first leaving expire while the second life retains its count from that frame. Later drop and expire the second life. If its patch's pack callback throws once, pageSent has already deleted the first life's saved row from the second life's log, but the collected batch never reaches the store. On the next sync the retry pages only the second life's count and overwrites the first life's count under the same store key.
- evidence: read
- severity: medium
- fix: src/engine/history/leave-expiry.ts, src/engine/voice/gone/revive.ts
- size: design
- cause: carry-forward rows are consumed before the write commits
- confidence: sure

## A held clock can age out frames without expiring their subject leavings
- where: src/engine/history/leave-expiry.ts:56 (expireLeavings)
- scenario: Give a mix a history store, probe and drop a batch of subjects from a live voice, then keep syncing with the mix rate at zero and no pending work. Transport ticks age out the earlier frame numbers in host time. Once the mix has stopped moving, the held-sync path only checks gone voices, so the active voice's leaving records remain in the watch map and are never paged or released until the mix moves again. A host leaving the mix paused keeps the entire dropped batch in memory.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts, src/engine/time/transport/transport.ts
- size: function
- cause: leaving expiry is driven by mix moves while held frame expiry is driven by transport ticks
- confidence: sure

## Paging hands one keep owner's state to another if their call order changes
- where: src/engine/history/pack.ts:57 (packHeld)
- scenario: A patch initializes two independent counters with setting.keep, using two stable owner objects. It calls A before B at first, then calls B before A on later samples. Live and in-memory reads use the owner keys and find each counter. After a snapshot has paged out and been restored, the next sample that actually calls the patch gets A's saved counter for B and B's for A, because only the original insertion order survived. The public keep contract keys state by owner and does not require callers to preserve the order.
- evidence: read
- severity: medium
- fix: src/engine/voice/setting.ts, src/types/patch.ts
- size: design
- cause: restored keep state is keyed by call position
- confidence: sure

## Files read

src/engine/history/leave-expiry.ts
src/engine/history/pack.ts
src/engine/history/sent-pages.ts
src/engine/history/then.ts

<!-- done: 4 findings, files read: 4 -->
