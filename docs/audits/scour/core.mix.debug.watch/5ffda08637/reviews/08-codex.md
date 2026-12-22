## A debugger grid change can be written into the host tape
- where: src/engine/mix/debug/hold.ts:264 (hold.setGrid)
- scenario: On a taped mix, seek back with the hold to leave calls ahead, then set a debugger grid and step or run past the last recorded call. The grid write first takes the overlay path in setGrid. The sync later commits the overlay through commitGrids after the last call plays. During that commit the hold still wraps setGrid, so it queues the commit as a host call. The temporary overlay is released, and free plays the queued grid write with no future left to mute it, recording the debugger's grid on the tape. The debugger's grid write should stay off the tape.
- evidence: read
- severity: medium
- fix: src/engine/time/grid-set.ts
- size: design
- cause: debugger and host grid overlays share the same deferred commit path
- confidence: sure

## Watching a mix changes role-specific probes into whole-mix probes
- where: src/engine/mix/debug/tap.ts:151 (tap)
- scenario: A host calls probe(subject, undefined, { role: 'foreground', roleWeights }) on a mix with foreground and background voices. Without a watch the result contains the foreground blend and fills the supplied weights map. Installing a watcher drops the third argument, so the host gets the whole blend and its map is left untouched. The watched record also contains the wrong pose for that call.
- evidence: read
- severity: high
- fix: src/engine/mix/debug/tap.ts
- size: line
- cause: omitted probe options in wrapper
- confidence: sure

## A probe on a dropped mix reports the live transport’s frame number
- where: src/engine/mix/debug/tap.ts:278 (recordFrame)
- scenario: Keep a watcher on a shared mix, drop the mix, advance the transport while another member plays, and probe the dropped mix to inspect its stopped output. The frame record combines the stopped sample and timestamp with the advancing transport's sequence number. Its number names the wrong frame and keeps changing on repeat reads of the same stopped mix. The mix's public seq comes from its detached clock.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/tap.ts
- size: line
- cause: frame identity taken from the transport after detachment
- confidence: sure

## A paused history hold retains subjects across arbitrarily many host frames
- where: src/engine/mix/debug/tap.ts:281 (recordFrame)
- scenario: Leave a watched mix with history paused in a debugger hold. Let the host keep syncing and probe an object for the current selection each frame as the user changes selections. The idle hold reuses the history sequence number. Each sync delivers and clears the pending frame, but each new read adds to the same seen set because seenAt still matches seq, and age never expires it. The debugger keeps every selection strongly reachable and lists them all as recent instead of retaining only subjects from the last two watched host frames.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/tap.ts
- size: design
- cause: watched frame lifetime uses the idle history sequence instead of the host frame boundary
- confidence: sure

## Holding a clock lets a patch schedule a forbidden ramp
- where: src/engine/mix/debug/hold.ts:135 (hold)
- scenario: A patch callback that tries to call its mix's ramp during a probe is refused by Transport.ramp's read guard. With the same mix held, the replacement validates only the rate and duration and queues the ramp. Freeing the hold outside the probe makes the rate change from the patch. Taking a hold should preserve the restriction on clock changes from read callbacks.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/hold.ts
- size: function
- cause: deferred wrapper bypasses the read guard at call time
- confidence: sure

## Wake listeners can change the host clock immediately during debugger grid edits
- where: src/engine/mix/debug/hold.ts:264 (hold.setGrid)
- scenario: Register an onWake listener that sets the host mix rate when notified, take a hold, and change its grid after the clock has synced. The grid edit stirs the mix and releases the wake from setGrid while the hold is still quiet. The listener's rate setter reaches the wrapped ramp, which bypasses the queue while quiet, so the mix's own rate can change during the hold and the change misses the tape. Host changes from the wake listener should wait for free.
- evidence: read
- severity: medium
- fix: src/engine/time/grid-set.ts
- size: function
- cause: hold hush remains active while delivering host wake callbacks
- confidence: sure

## A dropped mix can advertise a history reach later than its stopping time
- where: src/engine/mix/debug/watch.ts:151 (register, reach getter)
- scenario: Put two mixes on a transport with 100 ms of in-memory history, drop one at time 200, and advance the remaining mix to time 500. The dropped entry can still read its stopped pose at 200. Its reach returns the live transport's cutoff of 400, an impossible lower bound for the dropped mix's own clock. The stopped sample remains reachable after the live transport has shed every earlier frame of that mix.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/watch.ts
- size: line
- cause: live transport history cutoff used without considering the stopped sample
- confidence: sure

## Files read

src/engine/mix/debug/early-reads.ts
src/engine/mix/debug/hold.ts
src/engine/mix/debug/tap.ts
src/engine/mix/debug/watch.ts

<!-- done: 7 findings, files read: 4 -->
