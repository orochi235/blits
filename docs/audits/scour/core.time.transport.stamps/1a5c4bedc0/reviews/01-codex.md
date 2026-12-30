## Forking a sleeping fade rewrites its wake on the saved branch
- where: src/engine/time/transport/doze.ts:50 (cutWakes)
- scenario: Start a fade while asleep at 1000, sync to wake it at 2000, then seek to 1500 and announce a mark to fork the tape. The restored ramp shares its Woke object with the original fade entry. Forking overwrites that object's wake with 1500, and waking on the new branch overwrites it again. Select the saved future and replay the fade from before its call. Its entry now reads the fork's wake instead of 2000.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/tape.ts
- size: design
- cause: mutable wake metadata shared across branches
- confidence: sure

## A replayed fade can wake on its call frame while the mix clock is paused
- where: src/engine/time/transport/doze.ts:133 (wakeVoice)
- scenario: Begin a fade in a sleeping frame at rate 0 and wake it with a later sync at the same mix time. Seek to a frame before the fade call and replay the call. The replay gives the original sleep frame a fresh sequence number greater than the old sleep sequence in Woke. The guard treats the fade as awake on the call frame, even though the replay has yet to reach the sync that woke it.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/tape.ts
- size: design
- cause: replay frame compared with original frame numbering
- confidence: sure

## A seek to an earlier frame at the same host time keeps a mix that had not joined
- where: src/engine/time/transport/joined.ts:113 (joinedHere)
- scenario: Sync a taped transport at 100 twice with no taped calls between the frames, then add a mix directly after the second sync. Seek to the first frame by its frame number. Both frames have the same host time and tape cursor, so has still reports the new mix as present. A frame before the join should exclude it.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: join position omits frame order
- confidence: sure

## Stamp metadata grows without bound on a bounded tape without eviction notices
- where: src/engine/time/transport/stamps.ts:174 (prune)
- scenario: Use the bounded, nonbranching tape from test/taperate.test.ts's eviction test through a TapeMaker that omits the optional onEvict hook. Keep a root call and repeatedly seek back to it and record one replacement call. The oldest tape entry never advances, so eviction and pruning never remove the replaced future's Made objects. The tape stays at two entries while stamp metadata grows with every replacement.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/tape.ts
- size: design
- cause: fallback cleanup only tracks the tape floor
- confidence: sure

## The frame cap can suppress the first sync after the clock goes backward
- where: src/engine/time/transport/ticker.ts:184 (frame)
- scenario: Run a 30 fps ticker with a clock supplied by now. A busy mix syncs at 0 and 50, leaving the cap's grid at about 33.33. If the next frame reads 45 after the clock is rewound, the cap measures about 11.67 against the grid and skips it. The ticker should sync at 45 and restart the grid because its last actual sync was at 50.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: cap tests rollback against the grid instead of the last sync
- confidence: sure

## A mix that removes itself during its last sync can lose that frame's after callback
- where: src/engine/time/transport/ticker.ts:208 (frame)
- scenario: Register a Ticked that stays active until its sync publishes its final state and calls the remove from add. On that final frame, with no wake pending and all other mixes inert, the loop excludes the removed registration from the draw check. after never sees the final change even though the mix synced on a frame where it could show something new.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: draw eligibility checked after registrations can be removed
- confidence: sure

## Closing a ticker can invoke a wake unsubscribe twice
- where: src/engine/time/transport/ticker.ts:273 (ticker)
- scenario: Add a Ticked with an onWake unsubscribe that runs shared teardown, which also calls the remove returned by add. When close calls the unsubscribe, that remove still finds the registration and calls the same unsubscribe again. The documented remove should do nothing once close has started.
- evidence: read
- severity: low
- fix:
- size: line
- cause: remove checks registration without checking closed state
- confidence: sure

## Files read

src/engine/time/transport/doze.ts
src/engine/time/transport/joined.ts
src/engine/time/transport/stamps.ts
src/engine/time/transport/ticker.ts

<!-- done: 7 findings, files read: 4 -->
