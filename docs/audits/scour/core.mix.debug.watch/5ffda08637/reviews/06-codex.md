## Holding a mix postpones mutations that a read callback must refuse
- where: src/engine/mix/debug/hold.ts:135 (hold)
- scenario: A patch callback calls its own mix's ramp or seek while a debugger holds the clock. The swapped ramp only calls checkRamp, and the swapped solo seek only validates the destination. Both enqueue valid arguments without reaching the original read guard. The callback returns successfully and freeing the hold makes the mutation. A read callback must receive the refusal at the call site, with no mutation queued.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/hold.ts
- size: function
- cause: deferral precedes the read guard
- confidence: sure

## Watching a mix drops the probe's role options
- where: src/engine/mix/debug/tap.ts:151 (tap)
- scenario: A caller probes a mix with `probe(subject, out, { role, roleWeights })`. After a debugger starts watching, the same call returns the full fold and leaves the role weights untouched because the wrapper forwards only the subject and output. Both the host and the watcher should receive the requested role's pose.
- evidence: read
- severity: medium
- size: line
- cause: probe wrapper omits its third argument
- confidence: sure

## Reads of a dropped mix are numbered with the advancing transport's frames
- where: src/engine/mix/debug/tap.ts:278 (recordFrame)
- scenario: Watch a mix on a shared transport, drop it, advance the transport with another mix, and probe the dropped mix. The record uses the later transport sequence with the dropped mix's frozen timestamp and sample time. The frame number should identify the same stopped frame as the other fields, as mix.seq does.
- evidence: read
- severity: low
- size: function
- cause: frame recording uses the live transport sequence
- confidence: sure

## A sync refused inside a read can publish a watched frame and move the hold's clock inputs
- where: src/engine/mix/debug/tap.ts:47 (fit)
- scenario: With a pending watched frame, a patch tries to sync its own mix and catches the documented read-time refusal. The tap publishes the pending frame before the original sync checks the read guard. Under a running hold, the attempt also updates line and host before the refusal, so a later valid host sync can count a different gap. The refusal should leave the pending frame and held clock intact.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/hold.ts, src/engine/time/transport/transport.ts
- size: function
- cause: frame flush and hold arithmetic run before sync guards
- confidence: sure

## Wake listeners can make immediate host clock changes during a held grid edit
- where: src/engine/mix/debug/hold.ts:264 (hold)
- scenario: A host's onWake listener writes a rate after a debugger changes the held grid. setGrid stirs the mix and delivers its wake before returning. The hold is still quiet, so the listener's rate write runs immediately and can advance or stop the underlying clock during the hold. That host write should wait for free, just like a rate write from an onSeek listener.
- evidence: read
- severity: medium
- fix: src/engine/time/grid-set.ts
- size: function
- cause: hush covers host listener dispatch
- confidence: sure

## A watched pre-sync read is still reported as known after the first sync
- where: src/engine/mix/debug/watch.ts:177 (register)
- scenario: Start watching before the first sync, pull a subject with no voices, then sync once without reading it again. forgetEarly clears the early registration, but knows falls back to subjectsOf and finds the subject in the previous watched frame. The documented first-sync boundary should give the same answer with or without a watcher.
- evidence: read
- severity: low
- fix: src/engine/mix/debug/tap.ts
- size: function
- cause: knows includes watched reads across the first-sync boundary
- confidence: sure

## A watch reports nested patch reads as host reads
- where: src/engine/mix/debug/tap.ts:151 (tap)
- scenario: A patch reads a second subject through mix.probe while the host probes the first subject. The nested read is allowed, but the tap records its pose and adds its subject to the host's recent reads. A debugger sees two host probes for the one call, including a pose the host never received. The normal probe already distinguishes reads made inside a callback from host reads.
- evidence: read
- severity: low
- size: function
- cause: tap records nested reads unconditionally
- confidence: sure

## Files read

src/engine/mix/debug/early-reads.ts
src/engine/mix/debug/hold.ts
src/engine/mix/debug/tap.ts
src/engine/mix/debug/watch.ts

<!-- done: 7 findings, files read: 4 -->
