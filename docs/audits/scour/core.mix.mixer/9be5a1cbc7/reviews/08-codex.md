## A touch can be recorded after work its wake listener performs
- where: src/engine/mix/mixer.ts:825 (Mixer.touch)
- scenario: With a history tape, register an onWake listener that schedules a voice immediately when an external patch input changes. After a sync clears the wake flag, change the input and call touch. The cache invalidation calls stir and synchronously invokes the listener before touch records itself. The tape lists the listener's cue before touch, reversing the live order. If the listener probes to choose what to cue, touch is also stamped after that read even though its invalidation was visible to the read.
- evidence: read
- severity: medium
- size: function
- cause: wake notification precedes tape recording
- confidence: sure

## A dropped mix reports host timestamps from subsequent transport syncs
- where: src/engine/mix/mixer.ts:569 (Mixer.timestamp)
- scenario: Sync a shared transport at host time 100, drop one mix, and sync the remaining mixes at 120. The dropped mix still reads its mix time at the drop, but its timestamp jumps to 120 even though its last sync was at 100.
- evidence: read
- severity: low
- size: line
- cause: timestamp bypasses the saved drop timestamp
- confidence: sure

## A dropped mix loses the inverse timestamp for a time it played before reversing
- where: src/engine/mix/mixer.ts:717 (Mixer.when)
- scenario: With history and a tape, sync a shared transport forward through mix time 100, run it backward to mix time 60 and drop one mix. For a retained host timestamp from the forward leg when that mix read 80, time still returns 80. The inverse when(80) returns Infinity because 80 exceeds the drop time, even though the mix already reached it before the drop.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts, src/engine/time/transport/pace.ts
- size: design
- cause: mix-time cutoff assumes a forward-only clock
- confidence: sure

## Reading inert can re-subscribe a dropped mix to weight changes
- where: src/engine/mix/mixer.ts:778 (Mixer.inert)
- scenario: Freeze a voice weighted by a level, sync and probe it to settle, then drop its mix from a shared transport. Drop removes its input subscription. Reading the retained mix's inert property registers it again. Changing the level now fires the dropped mix's wake listener and can wake the shared transport, even with no attached mix using that level.
- evidence: read
- severity: low
- size: line
- cause: sleep registration ignores dropped state
- confidence: sure

## A subject touch can fix a new voice's stagger before its first read
- where: src/engine/mix/touch.ts:25 (touch)
- scenario: Probe a subject, cue a live voice with a stagger callback that takes each unnamed subject's delay from the current layout on first sight, then call touch(subject) to invalidate an older patch's table lookup. The new voice made the old chain stale, so touch relinks it, asks the new voice's stagger and keeps the answer. If the subject's layout changes before the next probe, the voice still plays with the delay from the invalidation call. Its first read should take the delay from the layout at that read.
- evidence: read
- severity: medium
- size: function
- cause: invalidation relinks the chain and meets new records
- confidence: sure

## Rebasing a transport changes a dropped mix's answers about time before the drop
- where: src/engine/mix/mixer.ts:711 (Mixer.time)
- scenario: On an unpaced shared transport without history, sync at 0 and 100, then drop one mix. Its time(80) is 80. Rebase the remaining transport and sync at 1100. The transport now has an offset of 1000, so the dropped mix's same query returns -920 even though the mix was already detached. The inverse when(80) also starts returning 1080, after the drop.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts
- size: design
- cause: pre-drop conversions still consult the live transport clock
- confidence: sure

## Files read

src/engine/mix/mixer.ts
src/engine/mix/touch.ts

<!-- done: 6 findings, files read: 2 -->
