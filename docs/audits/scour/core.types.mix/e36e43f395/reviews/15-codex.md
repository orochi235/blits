## A mix can promise a required host to its patches while constructing none
- where: src/types/mix.ts:42 (MixOptions.host)
- scenario: Construct a mix with an explicit host type such as `{ speed: number }` and pass only a name. Cue a function patch that reads `setting.host.speed` without declaring `reads`, which is optional. Both calls typecheck, but probing the active patch throws because the host is undefined. The constructor should require a host when the mix's callback type promises one.
- evidence: read
- severity: medium
- fix: src/engine/mix/mixer.ts, src/lean.ts
- size: design
- cause: optional constructor host paired with a required callback host
- confidence: sure

## A mix without history reports an unlimited horizon after its transport drops it
- where: src/types/mix.ts:527 (Mix.horizon)
- scenario: Attach one mix to a transport without history, sync, and drop the mix. The retained mix handle's horizon changes from NaN to -Infinity because it still reads the original transport's horizon and that transport is now empty. Its horizon should still be NaN because the mix has no history. Joining another mix to the transport can change the dropped mix's answer again.
- evidence: read
- severity: low
- fix: src/engine/mix/mixer.ts
- size: line
- cause: mix horizon delegates to the original transport's bare-clock fallback
- confidence: sure

## Transport.prepare documents mix-time expiry for pages that expire while paused
- where: src/types/transport.ts:76 (Transport.prepare)
- scenario: Prepare an older paged frame, keep the transport at rate 0 without reading that frame, and continue syncing for more than history.ms of host time, long enough for paused frame paging to run. The loaded page expires and seeking to the frame needs another prepare even though no mix time passed. The method documentation should include expiry while paused, which paging-recovery.test.ts explicitly exercises.
- evidence: read
- severity: low
- size: line
- cause: documented expiry omits the host-clock bound
- confidence: sure

## A historical transport projection exposes a mix before its join
- where: src/types/transport.ts:122 (Transport.project)
- scenario: On a transport with history and tape, sync and save the frame number, advance the clock, then join a second mix. Seek to the saved frame and has(second) is false as documented. Project that frame and of(second) still returns a pose reader for the second mix because projection copies every retained member without checking the join at the requested frame. A projection of the earlier frame should agree with the membership reported by seeking there.
- evidence: read
- severity: low
- fix: src/engine/history/tape/project.ts, src/engine/time/transport/joined.ts
- size: function
- cause: projection uses current member storage as past membership
- confidence: sure

## Files read

src/types/mix.ts
src/types/transport.ts

<!-- done: 4 findings, files read: 2 -->
