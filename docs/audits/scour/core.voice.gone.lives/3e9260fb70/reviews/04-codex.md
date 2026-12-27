## A paused owner retimes its departed child's past marks to the pause
- where: src/engine/voice/gone/departed.ts:71 (departedMark)
- scenario: Start an owner at rate 1, let a short child finish at mix time 90, then pause the owner at 100 and let the child's history expire while another child keeps the owner live. An anchor on the short child's end reads 100 after expiry, because the paused clock maps all earlier readings to its pause anchor. The same mark on the retained done voice reads its recorded end at 90.
- evidence: read
- severity: medium
- fix: src/engine/voice/gone/departed.ts
- size: design
- cause: past marks mapped through the current clock segment
- confidence: sure

## A backdated cue cannot use even a retained departure for its next mark
- where: src/engine/voice/gone/departed.ts:77 (departureReach)
- scenario: Without history, let a named voice end at 20 and sync to 50. At 50 cue a continuing follower with `anchor: { start: 15, out: { of: { name: 'source', resolver: 'next' }, mark: 'end' } }`. Pending placement looks from 15, so the source's end at 20 qualifies. The departure still holds that end as an extremum, but the independent cutoff at 50 filters it out and the follower misses its fade. Keeping the source in recent history answers 20 for the same cue.
- evidence: read
- severity: medium
- fix: src/engine/time/resolve.ts
- size: design
- cause: departure cutoff ignores the pending cue's search time
- confidence: sure

## A paged mix keeps every completed voice's departure in RAM
- where: src/engine/voice/gone/departed.ts:77 (departureReach)
- scenario: On a long-running mix with a history store, repeatedly cue and finish a pageable one-shot with the same name, score, tags and writes, syncing long enough to page it each time. Every finite end is eligible for `ahead` because the cutoff stays at negative infinity. The departure index grows by one for every cue even after the store takes the voice, and anchor matching scans the growing set. Archived marks need to be recoverable without a permanent in-memory entry for each cue.
- evidence: read
- severity: medium
- fix: src/engine/time/resolve.ts, src/engine/history/paging.ts
- size: design
- cause: paged history disables departure expiry globally
- confidence: sure

## A failed stretch page is counted again on every retry
- where: src/engine/voice/gone/lives.ts:504 (prune)
- scenario: While a mix is paused, let an older spring stretch become eligible for pruning while a later stretch still uses the same frame key, so that key stays open. If a custom history store throws while writing the page, the cached page already contains the outgoing stretch but the stretch remains in the live list. Each retry concatenates it again. The eventual successful page contains duplicates, and repeated failures can grow the cache for the same stretch. A failed write should leave the open-page cache as it stood before the attempt.
- evidence: read
- severity: low
- fix: src/engine/voice/gone/lives.ts
- size: function
- cause: open page cache committed before the store write
- confidence: sure

## Expiring a finished voice can erase a newer subject release that a rewind still needs
- where: src/engine/voice/gone/release.ts:15 (release)
- scenario: With 100 ms of in-memory tape history, fade a spring voice out by 100 ms, then call `mix.drop(subject)` at 190 ms while its gone voice can still release the spring run. Sync past 200 ms so the gone voice expires, then cue the same spring patch again. Seek to 180 ms and cue the patch on the new branch. The rewind can reach before the subject drop and can see the patch through the later cue, but the voice cleanup erased the run kept at 190 ms, so the subject starts fresh. Release history needs to survive for its own retention window.
- evidence: read
- severity: medium
- fix: src/engine/voice/gone/lives.ts
- size: design
- cause: release records retired by voice age instead of release age
- confidence: likely

## Files read

src/engine/voice/gone/departed.ts
src/engine/voice/gone/lives.ts
src/engine/voice/gone/release.ts

<!-- done: 5 findings, files read: 3 -->
