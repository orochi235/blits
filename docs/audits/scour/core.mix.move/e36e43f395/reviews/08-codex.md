## Moving a plotted subject can leave an off-lane voice missing from its probe
- where: src/engine/mix/plot.ts:68 (moved), src/engine/mix/plot.ts:79 (put)
- scenario: With lanes enabled and no history, cue a laned voice and an all-subject voice with a time remap and `weight: mix.around(ball)`. The remap keeps the second voice off lanes. Probe a numbered subject outside the ball, then move it inside with `put`, or edit `xy` and call `moved`, and probe again before the next sync. Both mutations refill lane data but leave `mix.frame` unchanged. The off-lane reach mask still excludes the subject, so the probe can omit the voice until a sync. The new position should be used on the next probe as it is after `plot`.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: position edits leave the frame-keyed bound caches valid
- confidence: sure

## An anchor misses the first sync for a mark announced before it
- where: src/engine/mix/move.ts:63 (moveTo)
- scenario: Before the first sync, call `mix.announce('go')` with the default timestamp and cue a voice anchored to `{ with: 'go' }`. On that sync the anchor resolver still sees the announcement's NaN timestamp. The mark receives its timestamp only after placement, so the voice is still pending when the caller probes the first frame. It should start on that sync, when the mark lands.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/announce.ts
- size: function
- cause: anchor placement precedes announcement timestamp assignment
- confidence: sure

## A voice's last marks can disappear before the booker sees them
- where: src/engine/mix/move.ts:568 (leave)
- scenario: On a mix without history, cue a 100 ms voice with no fade. Use a booker with `ahead: 5` and `late: 30` and sync at 80 and 110. The end mark is outside lookahead at 80. The sync at 110 drops the retiring voice from the mark index before booking runs, so the booker never receives the end mark even though it is only 10 ms late.
- evidence: read
- severity: medium
- fix: src/engine/mix/hosts.ts, src/engine/marks/listed.ts
- size: function
- cause: retired voice marks are removed before the booking scan
- confidence: sure

## Unlimited late booking drops host announcements before scanning them
- where: src/engine/mix/move.ts:66 (moveTo)
- scenario: Use a standalone mix without history and the playground event booker's `late: Number.POSITIVE_INFINITY`. At sync 80, with `ahead: 5`, a mark announced for host time 100 is outside lookahead. Sync at 110. The pruning cutoff ignores the infinite late allowance and discards the mark before the scan, so the booker never takes it despite accepting arbitrarily late items.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/announce.ts
- size: design
- cause: announcement retention excludes the supported infinite lateness window
- confidence: sure

## A scheduled instant fade can move an arc's end past its natural end
- where: src/engine/mix/move.ts:262 (visitOne)
- scenario: Give an arc a natural end at 200 ms. At sync 150, schedule `h.fade({ at: 250, over: 0 })`, then sync directly to 260. The due fade runs before arc settlement and retires the arc at 250, so its recorded end moves and `played` resolves false. With a sync at 210 first, the same arc ends at 200 and resolves `played` true. The natural end should win on either frame schedule.
- evidence: read
- severity: medium
- fix: src/engine/marks/arcs.ts, src/engine/voice/fade.ts
- size: function
- cause: instant scheduled fades retire arcs before natural-end arbitration
- confidence: sure

## A child can miss its natural exit when its owner reverses between syncs
- where: src/engine/mix/move.ts:240 (visitOne), src/engine/mix/move.ts:267 (visitOne)
- scenario: On a mix without history, start an owner and its 80 ms child at sync 0. Ramp the owner's rate from 1 to -1 over 400 ms. With a sync at 150, the owner's clock reads 93.75 ms and the child retires. If the next sync is instead at 300, the owner's clock has passed the child's end and come back to 75 ms. The child still contributes because exit detection only looks across a turn in the child's own ramp. It should already have retired on either frame schedule.
- evidence: read
- severity: medium
- fix: src/engine/mix/turn-exit.ts
- size: design
- cause: natural-exit detection ignores turns inherited from owners
- confidence: sure

## Announcements accumulate without a bound while the mix clock is paused
- where: src/engine/mix/move.ts:66 (moveTo)
- scenario: With no history, keep syncing a rate-0 mix and announce a mark on each incoming host event. For example, a booker with a 100 ms late allowance only scans a short host-time window. All the old announcements still map to the same paused mix time as the cutoff, so none expire even if a mix moves to settle an anchor. A host that remains paused can accumulate marks and scan them indefinitely after their booking window closes.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/announce.ts, src/engine/time/transport/transport.ts
- size: design
- cause: mix time cannot distinguish elapsed host time across a pause
- confidence: sure

## Files read

src/engine/mix/hosts.ts
src/engine/mix/move.ts
src/engine/mix/plot.ts

<!-- done: 7 findings, files read: 3 -->
