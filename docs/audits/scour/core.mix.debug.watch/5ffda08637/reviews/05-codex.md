## Early primitive reads retain every distinct subject for the lifetime of the mix
- where: src/engine/mix/debug/early-reads.ts:20 (readEarly)
- scenario: A host previews successive batches of string IDs with pull before starting the clock, or on a mix it never syncs. Each ID remains strongly held even after the host drops the batch and after the mix starts. The debugger's early-read bookkeeping has no retirement or bound for primitive keys.
- evidence: read
- severity: low
- fix:
- size: design
- cause: permanent strong set of primitive subjects
- confidence: sure

## A held transport rejects clock-only seeks that it normally accepts
- where: src/engine/mix/debug/hold.ts:97 (pin)
- scenario: Sync a history-free shared transport at 100, take a hold through its mix, and drop that mix. The host then calls transport.seek(0). checkSeek recognizes the now-empty transport's clock-only seek, but pin ignores that result and seekable rejects 0 as older than born. The same transport accepts this seek without a hold, so the hold should defer it for free.
- evidence: read
- severity: low
- fix:
- size: function
- cause: ignored clock-only validation branch
- confidence: sure

## A queued seek can lose the page that made it valid
- where: src/engine/mix/debug/hold.ts:82 (timeKept)
- scenario: Prepare a paged time such as 400, queue a host seek to 400 while held, then prepare a later paged time before freeing the hold. The second prepare replaces the only loaded page. Since reachOf returns the in-memory floor, timeKept falls back to that floor, silently seeking somewhere else despite 400 still being in the store. Preparing another page for the debugger should not retarget a host seek already accepted for 400.
- evidence: read
- severity: low
- fix: src/engine/history/unpage.ts, src/engine/history/paging.ts
- size: design
- cause: deferred seek retains time without retaining its prepared history
- confidence: sure

## Stepping across a recorded jump can overshoot the requested time
- where: src/engine/mix/debug/hold.ts:160 (stepBy)
- scenario: Use a taped transport with seek set to jump, sync through 100, seek to 500, then hold and seek back to 50. A 100 ms step requests 150. The jump's replay boundary is at host time 100, but its stamp's mix time 500 fails the special boundary condition. The fallback sync crosses the boundary anyway and replays the jump, yielding a time beyond 500 instead of stopping at 150.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: fallback sync crosses an excluded jump boundary
- confidence: sure

## An exception settling a pending rebase can strand a newly acquired hold
- where: src/engine/mix/debug/hold.ts:282 (hold)
- scenario: Install a booker whose clock callback throws after setup, call rebase on the synced mix, and take a hold. The initial sync runs the booker's clock after the hold published c.held and installed its swaps. The exception escapes before hold returns a handle or rolls back. The caller cannot free the hold and subsequent hold attempts report that it is already held.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: hold published before a fallible initialization sync
- confidence: sure

## Watching mixes from two copies can overwrite the shared transport's sync hook
- where: src/engine/mix/debug/tap.ts:26 (ctlOf)
- scenario: Attach mixes made by two loaded copies of the same blits release to one Transport and watch both registry entries. The second copy installs a sync wrapper that calls the prototype directly, bypassing the first copy's pending reads. Stopping the first watcher restores the transport's original sync even if the second watcher remains. The hooks should coexist on the same typed public transport.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/hold.ts, src/engine/mix/debug/watch.ts
- size: design
- cause: module-local ownership of transport-wide method swaps
- confidence: sure

## Watched drain records share mutable tags with the host
- where: src/engine/mix/debug/tap.ts:171 (tap)
- scenario: Pass a mutable string array as a voice's tags, send an event and drain it, then update that array before the next sync. The last or only watcher receives the updated tags instead of the tags at drain time because the event record was copied only at the top level. The watcher frame should preserve the drained record while retaining the event payload's identity.
- evidence: read
- severity: low
- fix:
- size: line
- cause: shallow capture of sent event tags
- confidence: sure

## Inspecting a prepared past pose changes the live transport's history
- where: src/engine/mix/debug/watch.ts:177 (register, Watched.read)
- scenario: Prepare a time older than a watched mix's in-memory history and call entry.read(subject, time). The delegated projectAll calls cover on the live transport, consumes the prepared page, loads records into live history, and lowers its floor. The debugger can observe a different entry.reach after reading even though Watched.read promises inspection leaves the mix unchanged.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/project.ts, src/engine/history/unpage.ts
- size: design
- cause: inspection delegates to a projection path that unpages live history
- confidence: sure

## Syncing from a queued seek listener consumes the release rebase at the held timestamp
- where: src/engine/mix/debug/hold.ts:255 (free)
- scenario: Sync a taped mix at 100, take a paused hold, and queue a host seek to 50. Have an onSeek listener sync at host time 200 when free makes that seek. The release has requested a rebase but the sync hook still routes through the freed hold, so the rebase is consumed at synthetic host time 100. A normal sync at 216 then advances by 116 ms instead of the 16 ms since the host's sync at 200.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/tap.ts
- size: function
- cause: freed hold stays active in sync dispatch during queued callbacks
- confidence: sure

## A throwing booker clock leaves a watched frame labeled with the prior host time
- where: src/engine/mix/debug/tap.ts:54 (fit)
- scenario: Watch a mix synced at 100 and let a booker's clock throw during sync(200). Transport.syncAt has already moved the mix and numbered its new frame before Transport.book calls that clock. When the host catches the error and probes that frame, the watcher records now at 200 but timestamp at 100 because fit restored the prior timestamp. The frame reached by the sync should carry its own host input timestamp.
- evidence: read
- severity: low
- fix:
- size: function
- cause: unconditional timestamp rollback after partial sync
- confidence: sure

## Files read

src/engine/mix/debug/early-reads.ts
src/engine/mix/debug/hold.ts
src/engine/mix/debug/tap.ts
src/engine/mix/debug/watch.ts
<!-- done: 10 findings, files read: 4 -->
