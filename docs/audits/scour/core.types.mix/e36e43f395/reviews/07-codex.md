## Channel makes the scaling rule optional even for channels with a rest
- where: src/types/channel.ts:25 (Channel)
- scenario: Define numeric addition with rest 0, merge and lerp, but omit scale. The object typechecks as a Channel<number>. Cue a contribution of 8 at weight 0.5 and it contributes 8 instead of being faded to 4: the ordinary fold switches to the rest-less band path when scale is missing. The type should enforce the documented pairing of rest and scale.
- evidence: read
- severity: medium
- fix: src/types/channel.ts
- size: design
- cause: rest and scale declared independently optional
- confidence: sure

## Kit accepts class channel getters that kit enumeration ignores
- where: src/types/channel.ts:52 (Kit)
- scenario: Define a class with a prototype getter x that returns sum(), and pass its instance to kit<{ x: number }>. The getter satisfies the mapped type, but namesOf only takes own enumerable keys, so the mix has no x channel and cue refuses a patch writing x. The kit contract should either support those channel properties or prevent this accepted declaration from silently producing an empty kit.
- evidence: read
- severity: low
- fix: src/engine/fold/channels.ts
- size: design
- cause: structural property contract differs from own enumerable key discovery
- confidence: sure

## A mix can promise patches a host and supply undefined
- where: src/types/mix.ts:38 (MixOptions.host)
- scenario: Create mix<Subject, Pose, { gain: number }>(K) and cue a patch with the same host type that returns setting.host.gain. The constructor permits omitted options and host, and Setting.host is declared as H. The first probe throws when the patch reads gain. Require a host for a mix promising a defined H, or expose undefined to its callbacks.
- evidence: read
- severity: medium
- fix: src/engine/mix/mixer.ts, src/types/patch.ts
- size: design
- cause: optional construction input is exposed as a required callback value
- confidence: sure

## Transport's current-time projection can omit a mix that its numbered projection still reads
- where: src/types/transport.ts:104 (Transport.project)
- scenario: With history on a transport, sync and save t.now and t.seq, then drop one of its mixes without syncing again. t.project({ frame: t.seq }).of(mix) can read the mix, but t.project(t.now).of(mix) throws that it is off the transport. The documented drop-frame read is available through only one of the two selectors for the same frame.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/project.ts
- size: function
- cause: numeric current time bypasses the history cut used for numbered frames
- confidence: sure

## Seeking to the drop frame leaves the dropped mix detached
- where: src/types/transport.ts:128 (Transport.drop)
- scenario: With a tape, save t.seq immediately after sync, drop one mix, sync again, then seek({ frame: savedSeq }). The documented drop-frame restore puts the mix back on the transport, but undrop only restores drops whose sequence is strictly greater than the target. The mix misses subsequent syncs and still rejects cues, even though a projection of the selected frame can include it.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts, src/engine/history/seek/seek.ts
- size: function
- cause: the seek and projection cuts disagree at the drop sequence
- confidence: sure

## A fresh pose can share a mutable rest object with the kit
- where: src/types/mix.ts:299 (Mix.pose)
- scenario: Define an object channel whose rest is a mutable class instance, with scale, merge and lerp returning new instances, and with no fold or copy. Calling pose() twice returns the same rest instance in both poses. Changing a field in the first pose also changes the second and the kit's rest, despite pose promising a copy of every rest. Channel.copy is optional for this channel because it has no in-place fold.
- evidence: read
- severity: medium
- fix: src/engine/fold/blank.ts, src/types/channel.ts
- size: design
- cause: the generic copy helper returns class instances by reference
- confidence: sure

## Played loses the part of a replayed sync before a mix is dropped
- where: src/types/mix.ts:416 (Mix.played)
- scenario: On a taped transport with two mixes, drop one at mix time 100. Sync past the drop, seek back to 50, then advance from 50 to 150 in one sync. The restored mix plays up to the taped drop at 100, but its played adds nothing. Two syncs reaching 90 and then 150 instead add 40, even though the mix moves through the same 50 ms before its drop and no maxDt is set.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts
- size: function
- cause: played accrual only visits members still attached at the end of sync
- confidence: sure

## Trace can combine cached values from before touch with fresh values after touch
- where: src/types/trace.ts:73 (Trace)
- scenario: Use the documented Mix.touch pattern for a patch reading an external subject table. Create a trace, call of for subject A, update the table for subjects A and B and call touch() without syncing or cueing. The same trace returns old values for subject A from its per-subject cache and reads the updated table for subject B on its first read. Its documented lifetime permits this sequence, but it does not read one consistent set of values.
- evidence: read
- severity: medium
- fix: src/engine/trace/trace.ts
- size: design
- cause: lazily cached poses with no touch invalidation
- confidence: sure

## Files read

src/types/channel.ts
src/types/mix.ts
src/types/trace.ts
src/types/transport.ts

<!-- done: 8 findings, files read: 4 -->
