## Tag edits after drain change the event the watcher receives
- where: src/engine/mix/debug/tap.ts:175 (tap)
- scenario: Cue a voice with a mutable string array as its tags. Drain one of its events on a watched mix, then edit the original array before the next sync. The watch snapshot copies the event record but retains the tags array, so the watcher gets edited tags instead of those present when drain returned. The per-watcher copies are made only at delivery.
- evidence: read
- severity: medium
- size: line
- cause: shallow event snapshot
- confidence: sure

## Host clock changes made by wake listeners escape a hold's queue
- where: src/engine/mix/debug/hold.ts:63 (seekHeld), src/engine/mix/debug/hold.ts:264 (setGrid)
- scenario: Take a hold on a synced mix, then register an onWake listener that sets the mix's rate to 2. Change its grid through the hold, or seek it to another time with a tape. The operation stirs the mix and delivers its wake before the hold leaves its quiet scope. The listener's rate write therefore runs immediately, changing the clock the hold is meant to leave alone until free.
- evidence: read
- severity: medium
- size: function
- cause: internal bypass spans host listener delivery
- confidence: sure

## Watching a mix drops role options from the host's probe
- where: src/engine/mix/debug/tap.ts:151 (tap)
- scenario: Cue voices in two roles, then call `m.probe(subject, undefined, { role: 'foreground', roleWeights })` with an active watcher. The wrapper forwards only the subject and output. The host receives the full blend instead of the foreground blend, and the role weights map is left untouched.
- evidence: read
- severity: high
- size: line
- cause: probe wrapper drops third argument
- confidence: sure

## A watched pre-sync probe stays known after the first sync
- where: src/engine/mix/debug/watch.ts:177 (register, knows)
- scenario: Start watching a mix, probe a subject before its first sync, and sync once with no voice naming that subject. The engine clears the early-read registry, but knows also consults subjectsOf, which still includes the probe from sequence 0 as a recent read at sequence 1. The same subject becomes unknown immediately if the debugger never starts watching, though the documented cutoff is the first sync.
- evidence: read
- severity: low
- fix: src/engine/mix/debug/tap.ts
- size: function
- cause: pre-sync watched reads bypass early-read cutoff
- confidence: sure

## Closing a held mix from a wake listener can wake other members twice
- where: src/engine/mix/debug/hold.ts:333 (hold)
- scenario: Use a shared transport with a listed mix followed by an unlisted mix. Have the listed mix's onWake listener close it during hold acquisition. Closing the last listed member frees the hold and wakes the remaining transport members. The acquisition loop then continues and wakes the unlisted mix again, so its host callback runs twice despite the hold already being freed.
- evidence: read
- severity: low
- size: line
- cause: wake loop checks hold liveness only before iteration
- confidence: sure

## A refused release still destroys the hold and its queued calls
- where: src/engine/mix/debug/hold.ts:284 (free)
- scenario: Queue a host rate write while a hold is active. During a later probe, a patch calls free and catches the error from the transport's read guard. The hold has already been marked freed, and the finally block removes it and empties its queue. The host loses both the pause and the rate write even though rebase rejected the operation.
- evidence: read
- severity: medium
- size: function
- cause: release mutates state before the read guard
- confidence: sure

## A dropped mix can advertise a history reach after its own stopping time
- where: src/engine/mix/debug/watch.ts:151 (register, reach)
- scenario: With 100 ms of transport history, drop one mix at time 200 and keep syncing another member to time 500. The dropped entry still reads its stopped pose at 200, but its reported reach is now 400, a time when the mix is already off the transport. The debugger gets an inverted range for the dropped mix.
- evidence: read
- severity: medium
- size: line
- cause: dropped entry uses live transport reach after history expires
- confidence: sure

## Ordinary forward seeks retain subjects older than the watched frame window
- where: src/engine/mix/debug/tap.ts:85 (ageEach)
- scenario: On a watched mix with a tape, read an object subject during one frame, seek forward twice using the mix's own seek, and leave playback stopped. The first seek delivers the pending frame. Neither seek ages the tap sets, so the old subject remains strongly referenced by the watcher even after it is too old to appear in subjects(). A later sync would clear it, but a debugger can leave the mix at the sought position indefinitely.
- evidence: read
- severity: low
- fix: src/engine/history/seek/entry.ts
- size: line
- cause: ordinary seeks flush deliveries without aging reads
- confidence: sure

## Files read

src/engine/mix/debug/early-reads.ts
src/engine/mix/debug/hold.ts
src/engine/mix/debug/tap.ts
src/engine/mix/debug/watch.ts

<!-- done: 8 findings, files read: 4 -->
