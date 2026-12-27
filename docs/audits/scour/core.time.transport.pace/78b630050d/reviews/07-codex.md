## A new announcement leaves an idle ticker asleep
- where: src/engine/time/transport/announce.ts:49 (announce)
- scenario: Add an empty mix with a booker to a ticker and let the first frame settle. Then call `mix.announce('beat', { at: timestamp + 100 })` while the ticker is idle. The booker would see the mark on a sync, but the announcement only updates the transport's settled time and tape. It sends no wake, so the ticker never schedules the frame that books the beat.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/announce.ts
- size: function
- cause: announcement does not notify wake listeners
- confidence: sure

## A reverse ramp drops a future host-time announcement
- where: src/engine/time/transport/announce.ts:86 (landAnnounced)
- scenario: On a bare transport, sync at 100, ramp from 1 to -1 over 100 ms, announce a named score mark at host 190, and sync at 170. Mix time is 121 at host 170 and the mark maps to 109 at host 190. Pruning deletes it before host 190, so `marks(190, 190)` loses a future announcement that should still be listed.
- evidence: read
- severity: low
- fix: src/engine/time/transport/announce.ts
- size: line
- cause: expiration requires a future host mark to be ahead in mix time
- confidence: sure

## A throwing inert check stops every mix on a ticker
- where: src/engine/time/transport/ticker.ts:198 (frame)
- scenario: Register a busy mix beside a typed `Ticked` whose `inert` check throws once while querying its underlying state. After both sync, the throw escapes the frame before it can schedule again. The busy mix stops receiving frames, despite the ticker's promise to isolate a throwing mix.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/ticker.ts
- size: function
- cause: inert is evaluated outside the per-mix error guard
- confidence: sure

## Closing during listener registration leaves a wake subscription behind
- where: src/engine/time/transport/ticker.ts:230 (add)
- scenario: Add a typed `Ticked` whose `onWake` subscribes the listener, synchronously requests ticker teardown, and returns its unsubscribe. `close()` runs while the registration is still absent from `unwakes`. When `onWake` returns, `add` inserts the registration into the closed ticker, leaving the listener attached even if `close()` is called again.
- evidence: read
- severity: low
- fix: src/engine/time/transport/ticker.ts
- size: function
- cause: registration is committed after reentrant teardown
- confidence: sure

## An unlimited late-booking window loses announcements between syncs
- where: src/engine/time/transport/announce.ts:77 (landAnnounced)
- scenario: On a mix without history, use the unlimited `late: Number.POSITIVE_INFINITY` policy used by the playground and status-lights guide. Sync at 100 with `ahead: 20`, then announce a beat with the default timestamp and sync at 116. The beat was announced after the first booking pass and should be taken 16 ms late on the second. Pruning ignores the infinite window and removes the beat before the booker runs.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/announce.ts
- size: function
- cause: unlimited booking window is treated as zero
- confidence: sure

## A paused transport retains future marks from dropped mixes
- where: src/engine/time/transport/announce.ts:84 (landAnnounced)
- scenario: Keep a shared transport without history at rate 0. Repeatedly join a temporary mix, announce its next beat well ahead of the current host time, and drop it before that beat. The live transport still keeps every dropped mix's future announcements even though it cannot restore those mixes and its mark queries already exclude them. A dropped handle has its own stopped copy, so keeping the entries on the live transport serves neither reader.
- evidence: read
- severity: low
- fix: src/engine/time/transport/announce.ts, src/engine/time/transport/transport.ts
- size: function
- cause: announcement lifetime ignores slot teardown
- confidence: sure

## Waking a fade overwrites the pending fade saved in history
- where: src/engine/time/transport/doze.ts:83 (wakeVoice)
- scenario: On a history mix, fade a frozen voice over 100 ms while asleep at mix time 1000, then wake at 2000. Seek to the frame where the fade was requested and branch with a taped host write before syncing again at an earlier mix time. The saved controls share the fade object that the original wake changed to `at: 2000, waking: false`. Restoring that frame therefore loses the pending wake, and the new branch still waits for the old start time instead of starting the fade on its own waking sync.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/doze.ts
- size: function
- cause: wake mutates a ramp shared with historical controls
- confidence: likely

## Files read

src/engine/time/transport/announce.ts
src/engine/time/transport/doze.ts
src/engine/time/transport/pace.ts
src/engine/time/transport/ticker.ts

<!-- done: 7 findings, files read: 4 -->
