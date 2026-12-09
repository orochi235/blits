## A touch can be recorded after the sync or seek its wake listener initiates
- where: src/engine/mix/mixer.ts:825 (touch)
- scenario: On a mix with a history tape, register an onWake listener that immediately syncs to the next host timestamp and probes. After a sync, change an input used by a patch and call touch. The invalidation has already happened when the listener syncs and reads, but record runs only after the listener returns. This stamps the touch in the new frame, after its read, instead of the earlier frame where the host called it. A listener that seeks instead can even move the tape cursor before the touch is recorded.
- evidence: read
- severity: medium
- fix: src/engine/mix/mixer.ts
- size: function
- cause: wake dispatched before tape record
- confidence: sure

## Closing the debug listing can strand a sleeping ticker
- where: src/engine/mix/mixer.ts:805 (close)
- scenario: Give a frozen voice a level weight and run the mix with a ticker until it sleeps on inert. Call close to remove the debug listing while the ticker still owns the mix, then set the level. close removes the mix's input subscription, so the change never wakes the ticker and its output stays stale. Closing the debug listing is documented to leave the mix playing and should leave the ticker's wake mechanism intact.
- evidence: read
- severity: medium
- fix: src/engine/mix/mixer.ts
- size: line
- cause: debug teardown removes playback subscription
- confidence: sure

## Reading inert after a drop resubscribes the removed mix to inputs
- where: src/engine/mix/mixer.ts:778 (inert)
- scenario: Put a frozen voice with a level weight on mix A on a shared transport, sync, then drop A. Retain A to inspect its last pose and read A.inert. The getter registers A with the level again. Changing the level now fires A's onWake and can wake the transport even though dropping A removed its input subscriptions and it no longer takes part in playback.
- evidence: read
- severity: low
- fix: src/engine/mix/mixer.ts
- size: line
- cause: sleep registration ignores drop state
- confidence: sure

## A dropped mix reports subsequent sync timestamps from its transport
- where: src/engine/mix/mixer.ts:569 (timestamp)
- scenario: Sync a shared transport at 100, drop mix A, then keep syncing mix B on the transport at 200. A.timestamp now reads 200 even though its last sync was 100 and its now and when(A.now) still describe the drop. This also turns a mix dropped before its first sync into one reporting a finite last-sync timestamp when B first syncs.
- evidence: read
- severity: low
- fix: src/engine/mix/mixer.ts
- size: line
- cause: last-sync accessor ignores frozen timestamp
- confidence: sure

## Projecting a dropped mix at its stop can throw despite retained history
- where: src/engine/mix/mixer.ts:703 (project)
- scenario: Sync a history-backed shared transport, drop A, and immediately call A.project(A.now). The request goes through the former transport, which treats its current time as a read ahead and includes only current members. The projection's of(A) throws that A is not on the transport, although Transport.drop documents that a projection at the drop frame can read A. An explicit frame number takes the read-back path and can include it.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/project.ts
- size: function
- cause: current-time projection omits same-frame drops
- confidence: sure

## A later transport rebase changes a dropped mix's earlier time readings
- where: src/engine/mix/mixer.ts:711 (time)
- scenario: Sync the shared transport through 1000 at its default rate, drop A, then rebase the transport and sync it at 1500 without A. A.time(900) previously read 900. It now takes the live transport's 500 ms offset and reads 400, even though A stopped before the rebase. A.when(900) likewise uses the live offset and returns a timestamp after A's drop, where A.time already clamps to 1000.
- evidence: read
- severity: low
- fix: src/engine/time/transport/transport.ts, src/engine/mix/mixer.ts
- size: design
- cause: pre-drop conversion uses the transport's mutable offset
- confidence: sure

## Reusing a fade options object changes a mute already on the tape
- where: src/engine/mix/mixer.ts:810 (mute)
- scenario: With a tape, call mute with a mutable options object containing over: 400. Reuse the object for another fade by setting over to 100. Seek to before the mute and play across it. The recorded closure reads 100 from the caller's object, so the voice disappears 300 ms earlier than on the original run. Handle.fade copies the options before recording.
- evidence: read
- severity: medium
- fix: src/engine/mix/mixer.ts
- size: function
- cause: tape captures caller-owned options by reference
- confidence: sure

## A subject touch can decide a new voice's target before its first probe
- where: src/engine/mix/touch.ts:25 (touch)
- scenario: With lanes disabled, probe a subject, cue a live voice whose target consults a selection set, then touch that subject to invalidate another patch's cached delta. The old chain version makes touch relink, so the new voice tests and caches the selection immediately. Add the subject to the selection before its first probe of the new voice. The probe still excludes it. Touching every subject instead defers target evaluation until the probe, which includes it.
- evidence: read
- severity: medium
- fix: src/engine/mix/touch.ts
- size: function
- cause: invalidation eagerly links newly cued voices
- confidence: sure

## A subject touch can rewrite an untouched subject's recorded host input
- where: src/engine/mix/touch.ts:13 (touch)
- scenario: With history.inputs and lanes disabled, probe A and B through a stateless patch that returns a declared host field x, initially 1. Set x to 2, touch A, and probe both in the same frame. Live A reads 2 and B retains 1. After the next sync, project that frame and probe B. The touch let A's refresh replace the one host snapshot for the frame, so the projection recomputes B with 2. History is supposed to reproduce the declared field the patch read.
- evidence: read
- severity: medium
- fix: src/engine/history/history.ts, src/engine/history/tape/project.ts, src/engine/mix/mixer.ts, src/engine/mix/touch.ts
- size: design
- cause: subject-local invalidation replaces a mix-wide snapshot
- confidence: sure

## Blend accepts a paging descriptor that cannot page any of its members
- where: src/engine/mix/mixer.ts:599 (blend)
- scenario: With a history store and revive callback, repeatedly cue finite blends with spec.as so their retired voices can leave memory. Blend copies as onto each member and passes cue validation. The pager excludes every voice with a blend, so all those retired voices stay in memory past history.ms. The blend API should either implement paging for this option or exclude it from its spec.
- evidence: read
- severity: medium
- fix: src/types/mix.ts, src/engine/mix/mixer.ts
- size: design
- cause: blend accepts a descriptor reserved for pageable voices
- confidence: sure

## Files read

src/engine/mix/mixer.ts
src/engine/mix/touch.ts

<!-- done: 10 findings, files read: 2 -->
