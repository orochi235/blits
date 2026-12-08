## Unsubscribing a repeated seek listener can change the order of surviving listeners
- where: src/engine/history/tape/onseek.ts:15 (listen)
- scenario: Register f, then g, then f again on one mix. Call the unsubscribe function returned by the last registration. The next seek calls g then f because indexOf removes the first f. It should call f then g because those were the registrations left in place. This can also change which listeners hear the seek when one of them seeks again.
- evidence: read
- severity: low
- fix:
- size: function
- cause: callback identity used instead of registration identity
- confidence: sure

## Replay loses the read boundary when several calls share a frame stamp
- where: src/engine/history/tape/tape.ts:137 (record)
- scenario: In a single synced frame, cue a voice, cue a second voice and ask it to fade at rest, probe the mix, then cue another voice. The second and subsequent entries share both a timestamp and a predecessor timestamp. The last mint overwrites the second entry's early stamp with a late stamp. A read ahead replay stops before the second cue at the supposed read boundary, even though that cue had already happened when the mix was probed. A voice cued and faded at rest just before the probe can therefore first meet its subject after the recorded read instead of during it.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/stamps.ts
- size: design
- cause: per-call metadata stored under a shared timestamp pair
- confidence: sure

## A rate set inside a call during sleep replays too early
- where: src/engine/history/tape/onseek.ts:95 (recordCall)
- scenario: After an inert mix goes to sleep, run m.call('speed', () => { m.rate = 2; }) and sync after a gap. The original gap elapses at the old rate because ramp defers the write to the waking sync. Seek back past the call and replay that interval. The callback runs with replaying set, which bypasses the sleep deferral, so the gap elapses at rate 2 even though the tape also contains the rate change from the waking sync.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts
- size: design
- cause: deferred rate replayed both inside the callback and at wake
- confidence: sure

## A call starts a sibling mix's sleeping fade too early on replay
- where: src/engine/history/tape/onseek.ts:85 (recordCall)
- scenario: On a shared transport, read mix B as inert while it holds a resting voice and mix A keeps playing. Between syncs use A.call to fade B's voice with a positive duration and no explicit time, then sync. The original fade counts from the waking sync. After seeking back and replaying, it counts from the callback's earlier frame because replay disables dozing and the call only carries sleep timing for A. B's voice has already faded by the waking frame.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/tape.ts
- size: design
- cause: sleep timing captured for the call owner only
- confidence: sure

## A transport wake listener can run inside a call and lose its own tape entry
- where: src/engine/history/tape/onseek.ts:62 (call)
- scenario: On a shared transport, register a one-shot transport onWake listener that cues a voice. After a sync, use A.call('reverse', () => { transport.rate = -1; }). The rate write steers and calls transport.woke directly during the callback. The listener's cue is suppressed by the calling guard and gets no tape entry. On forward replay the listener is already unsubscribed and the voice is missing. The transport listener should run after the driver entry is recorded, as mix wake listeners do.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts
- size: function
- cause: the transport wake path bypasses the call's hush
- confidence: sure

## Resuming read ahead after a frame's read shifts its clock
- where: src/engine/history/tape/tape.ts:231 (replay)
- scenario: Project ahead after seeking back across a frame with one cue before its probe and one cue after, using stateless voices without rest fades. Replay stops after the first cue. The next invocation forgets that it already began this recorded frame, treats the late cue's equal host stamp as off the recorded run, and begins another frame a held step later. It fixes the clock back to the frame's recorded mix time at that later host time. A cue in the next recorded frame then starts at a mix time one step early on the shifted pace.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/ahead.ts
- size: design
- cause: recorded-frame identity lost between replay invocations
- confidence: sure

## A cue inside a sleeping mix's own call loses its waking start on replay
- where: src/engine/history/tape/onseek.ts:95 (recordCall)
- scenario: Read an idle mix as inert, then call a callback that cues an unpinned voice with no explicit start. Sync again after a gap. The original cue starts at that waking sync. After seeking behind the call and playing forward without an inert read, the callback cues on an awake mix at the earlier taped frame. The replay wrapper provides wokeTo, but cue checks asleep and never uses that saved start, so the voice has already progressed at the waking frame.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts
- size: function
- cause: callback cue path ignores recorded waking time
- confidence: sure

## Files read

src/engine/history/tape/onseek.ts
src/engine/history/tape/tape.ts

<!-- done: 7 findings, files read: 2 -->
