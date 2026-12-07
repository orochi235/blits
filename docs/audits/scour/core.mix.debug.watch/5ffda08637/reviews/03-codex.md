## Pre-sync reads retain every distinct primitive subject for the life of a mix
- where: src/engine/mix/debug/early-reads.ts:16 (readEarly)
- scenario: An app probes string keys while preparing batches offscreen before its first sync. Each distinct key is permanently inserted into a strong Set, with no cap or cleanup even after the mix starts and those batches are gone. No watcher needs to be installed to incur the retention.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: unbounded strong set of primitive reads
- confidence: sure

## A watch rereads pull column getters after the host's pull has finished
- where: src/engine/mix/debug/tap.ts:144 (tap)
- scenario: A host passes a column getter that hands out the next buffer from a pool. Pull writes to the first buffer, then the tap reads the getter again and reports a copy of the second buffer. A getter that rejects a second read instead makes a successful pull throw only while watched.
- evidence: read
- severity: medium
- fix: src/engine/lanes/pull/pull.ts
- size: function
- cause: reread of column properties
- confidence: sure

## Reentrant registry changes can be delivered out of order across copies
- where: src/engine/mix/debug/watch.ts:84 (tell)
- scenario: Two bundled copies share the registry. A listener handling an add from copy A creates a mix in copy B. B sends its add immediately through its own idle dispatcher, so a later listener receives the second mix's add before the first mix's add, contrary to registry dispatch ordering.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: shared listeners with per-copy dispatch state
- confidence: sure

## Watch callbacks can free a hold before its in-progress step or seek moves the clock
- where: src/engine/mix/debug/hold.ts:174 (hold)
- scenario: A mix has a pending watched probe. Its watcher calls the current handle's free() when the debugger calls step(50) or seek(20). The method checks live() before delivering the frame, then moves the clock through the now-freed handle, after control and queued changes have already gone back to the host.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: hold liveness checked before invoking user callbacks
- confidence: sure

## A hold step can overshoot when it crosses a recorded rate change
- where: src/engine/mix/debug/hold.ts:125 (stepBy)
- scenario: Record a rate change from 1 to 2 at mix time 100, then take a hold and seek back to 50. A step of 100 computes the host target using rate 1. The sync replays the rate change in the gap and uses rate 2 for its remainder, landing at 200 instead of the requested 150.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/ahead.ts, src/engine/time/transport/transport.ts
- size: design
- cause: inverse clock calculation ignores tape changes during the step
- confidence: likely

## A hold's seek lets onWake clock changes through immediately
- where: src/engine/mix/debug/hold.ts:56 (later)
- scenario: An onWake handler changes the mix rate while a held seek restores a frame. seekUntold calls transport.unhush(), which fires the handler before seekHeld exits its quiet block. The handler's rate change runs immediately and the hold's hush can suppress its recording. The host change should wait for free(), as it does when made by an onSeek handler.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/entry.ts
- size: function
- cause: seek hush covers host wake callbacks
- confidence: sure

## A held frame seek loses its time fallback for prepared, paged frames
- where: src/engine/mix/debug/hold.ts:81 (pin)
- scenario: Prepare an old paged frame outside the in-memory frames and queue a host seek to its number during a hold. Then use the hold to seek further back, cutting that frame from the pager. Free tries the vanished frame number and reports a deferred error instead of seeking to the original mix time as documented.
- evidence: read
- severity: medium
- fix: src/engine/history/unpage.ts
- size: function
- cause: frame time captured only from in-memory history
- confidence: sure

## A probe snapshot can show a pose written by the previous frame's watcher
- where: src/engine/mix/debug/tap.ts:134 (tap)
- scenario: The host reuses its probe output object and seeks directly between reads. On the first probe after seeking, the tap obtains the new pose, then readyFrame delivers the previous frame before copying the pose. A watcher that independently holds the host output object can change it during delivery, and the new record captures those changes instead of the pose computed by the probe.
- evidence: read
- severity: low
- fix:
- size: line
- cause: pose copied after invoking user callbacks
- confidence: sure

## A pull snapshot can report array entries that the pull never read
- where: src/engine/mix/debug/tap.ts:150 (tap)
- scenario: With lanes disabled, a patch replaces the first entry of a two-subject host array while evaluating the second entry. The first row already holds the original subject's pose. The tap rereads the changed array after pull and labels the first row with the replacement, which it also remembers as a subject the host read.
- evidence: read
- severity: low
- fix: src/engine/lanes/pull/pull.ts
- size: function
- cause: subject list reconstructed after evaluation
- confidence: sure

## Dropped mixes retain expired watched subjects
- where: src/engine/mix/debug/tap.ts:70 (ageEach)
- scenario: Watch a mix on a shared transport, probe a batch of object subjects, then drop the mix while keeping it and its watch available for inspection. Later syncs flush its pending frame but never age the tap's strong read sets. Even after subjects() stops listing those reads, the subjects remain retained until another read or teardown.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts
- size: design
- cause: read aging excludes dropped mixes
- confidence: sure

## A pending rate from before the hold can overwrite a newer host rate on free
- where: src/engine/mix/debug/hold.ts:94 (hold)
- scenario: A sleeping mix has a pending rate of 2 that the host requested for its next sync. Take a hold, have the host request rate 3, then sync once while held. Transport.unheld() clears the old pending rate and calls the swapped ramp, which queues rate 2 behind rate 3. Free applies both in that order and leaves the obsolete rate 2 active.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts
- size: function
- cause: applying a pre-hold pending ramp reenters the host queue
- confidence: sure

## A rejected hold seek splits the current watched frame
- where: src/engine/mix/debug/hold.ts:174 (seek)
- scenario: On a synced taped mix, probe a subject and call hold.seek with a time older than history. checkSeek only checks whether the transport can seek in general, so flushEach delivers the pending frame before seekUntold rejects the target. A second probe followed by a valid sync delivers another record for the same frame, although the rejected seek never began a frame.
- evidence: read
- severity: low
- fix:
- size: function
- cause: target validation occurs after frame delivery
- confidence: sure

## Drained event tags remain aliased to the host until frame delivery
- where: src/engine/mix/debug/tap.ts:160 (tap)
- scenario: The host cues a voice with a mutable string array as tags, drains an event, then edits its own array before syncing. The tap shallow-copies the event, so the watcher sees the edited tags rather than those present at drain. With one watcher, it also receives the original tags array by identity.
- evidence: read
- severity: low
- fix:
- size: line
- cause: drain snapshot shares the tags array
- confidence: sure

## Reading a listed mix before its first sync throws at the default time
- where: src/engine/mix/debug/watch.ts:169 (register)
- scenario: A debugger receives the registry add for a new mix and calls entry.read(subject) to inspect its initial pose. The default is the mix's NaN clock and project rejects it, even though a normal pre-sync probe returns an initial pose.
- evidence: read
- severity: low
- fix:
- size: function
- cause: uninitialized clock passed to finite-time projection
- confidence: sure

## Files read

src/engine/mix/debug/early-reads.ts
src/engine/mix/debug/hold.ts
src/engine/mix/debug/tap.ts
src/engine/mix/debug/watch.ts

<!-- done: 14 findings, files read: 4 -->
