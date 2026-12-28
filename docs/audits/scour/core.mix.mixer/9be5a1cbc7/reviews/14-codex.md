## A sibling's drop can make a live mix project an outdated pose at its own time
- where: src/engine/mix/mixer.ts:987 (project)
- scenario: Put two mixes on a transport with a history tape. Sync and probe a running voice on the first mix, mute it with `over: 0`, then drop the second mix before another sync. The first mix's `project(m.now).probe(subject)` reads the numbered frame from before the mute, while `m.probe(subject)` reads rest. The numeric projection at the first mix's own time should agree with its probe.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: live mix uses the transport's historical drop-frame fallback
- confidence: sure

## A patch can drain events while its read is under way
- where: src/engine/mix/mixer.ts:1140 (drain)
- scenario: A patch closes over its mix and calls `drain()` during `step`. It can consume events already waiting for the host, including ones just sent by the step. If the step then throws, its cleanup can only remove events still in the queue. The callback mutation should throw before the queue changes.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: missing read guard on event queue mutation
- confidence: sure

## A reduced-motion callback can leave a mute half applied and absent from the tape
- where: src/engine/mix/mixer.ts:1118 (muteAs)
- scenario: Sync two live voices with positive fade-out durations on a mix with a history tape. Arm its `reduce` callback to answer false on the next call and throw on the one after that, then call `mute()`. The first voice enters its fade. Starting the second asks the callback again and throws before the composite mute reaches `record`, so the first fade is visible live without its mute call on the tape. The callback should be resolved for the operation before changing the voices.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: per-voice callback evaluation before composite tape record
- confidence: sure

## A patch can join a mix to the transport it is reading
- where: src/engine/mix/mixer.ts:680 (Mixer constructor)
- scenario: A patch's `at` callback lazily creates a companion with `mix(kit, { transport: t })`, where its own mix plays on `t`. The call inserts the companion into the shared clock and score index during the read. Other changes to the same transport, such as dropping a companion, throw from the callback. The creation path should refuse the membership change before joining.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: missing shared transport read guard at construction
- confidence: sure

## Files read

src/engine/mix/mixer.ts

<!-- done: 4 findings, files read: 1 -->
