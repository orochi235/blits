## An emitter drop refused during a read still detaches the emitter
- where: packages/quarks/src/source.ts:64 (Emitter.drop)
- scenario: An emitter's patch calls its typed subject's drop during a probe. The wrapper marks the emitter dropped, removes it from the source, and detaches it before bind.drop refuses the mix mutation. The voice survives, cue can still succeed through the open binding, and a later drop outside the read returns without cleaning up.
- evidence: read
- severity: medium
- fix: src/engine/voice/bind.ts
- size: function
- cause: wrapper teardown precedes the mix read guard
- confidence: sure

## A revived emitter voice cannot be dropped again through its emitter
- where: packages/quarks/src/source.ts:65 (Emitter.drop)
- scenario: With history enabled, cue a voice on an emitter, drop it, then seek back to a frame where that voice played. Calling emitter.drop again leaves the revived voice on the mix. The underlying binding deliberately supports cutting revived voices, but the wrapper returns before calling it.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: wrapper suppresses teardown after seek
- confidence: sure

## A tagged burst escapes a failed probe when its driver drains it
- where: packages/quarks/src/drive.ts:294 (Driver.write)
- scenario: Queue a patch send of three particles for a subject whose probe throws on that frame and succeeds on the next. If its driver drains the tag, the failed probe deletes the pending frame and the drain puts the three particles back into extra, so they appear a write late. If another driver drains first, those same particles are already in extra at the start of the failed write and are discarded with the frame, as documented for a failed probe.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: burst routing treats a failed attachment as one awaiting its next write
- confidence: sure

## A second driver can capture another driver's temporary start values
- where: packages/quarks/src/drive.ts:257 (Driver.write)
- scenario: Attach two drivers to one system, with the second using capture: 'write'. A quarks initialization behavior calls the second driver's write once during the first driver's burst. With authored speed 5 and the first driver's speed multiplier 2, the second driver captures 10 and emits its burst at 10 even with a neutral speed pose. The two drivers have separate write guards and authored caches, although both mutate the same generator.
- evidence: read
- severity: low
- fix: packages/quarks/src/authored.ts
- size: design
- cause: temporary generator mutations are coordinated per driver
- confidence: sure

## Files read

packages/quarks/src/authored.ts
packages/quarks/src/bursts.ts
packages/quarks/src/carry.ts
packages/quarks/src/channels.ts
packages/quarks/src/drive.ts
packages/quarks/src/index.ts
packages/quarks/src/source.ts

<!-- done: 4 findings, files read: 7 -->
