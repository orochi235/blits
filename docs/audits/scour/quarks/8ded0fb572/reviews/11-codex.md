## A refused emitter drop still detaches the emitter
- where: packages/quarks/src/source.ts:64 (Emitter.drop)
- scenario: A patch read calls its emitter's drop. The mix refuses the binding's drop during the read, but the emitter has already been marked dropped, removed from the source, and detached. Its voice can still play, its bursts now throw, and a later drop from the host returns without cleaning up the mix. The refusal should leave the emitter intact.
- evidence: read
- severity: medium
- fix: src/engine/voice/bind.ts
- size: function
- cause: detach and local teardown precede the binding's read guard
- confidence: sure

## A second source drop misses voices revived by seeking
- where: packages/quarks/src/source.ts:80 (Source.drop)
- scenario: On a taped mix, cue a voice through a source's emitter, advance, drop the source, then seek back to where the voice was playing. Drop the source again. Its emitter was removed from live on the first drop, so the revived voice stays in the mix. The underlying binding handles repeated drops after a seek, but the source never calls it again.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: source discards bindings that can still own replayed voices
- confidence: sure

## A tag burst for a failed probe fires on a later frame
- where: packages/quarks/src/drive.ts:294 (Driver.write)
- scenario: Queue a two-particle burst through the driver and send a three-particle burst under its tag for the same attached subject. If that subject's probe throws on the write that drains the event, the driver drops the two queued particles but puts the three drained particles into extra. When the probe works again, those three particles appear late. A failed probe is documented to drop that subject's emission for the frame.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: burst routing treats a failed probe like an attachment absent from the write snapshot
- confidence: sure

## A second driver can capture another driver's temporary start values
- where: packages/quarks/src/drive.ts:257 (Driver.write)
- scenario: Two drivers share a particle system with authored speed 5. The first emits with speed scale 2. A one-shot particle initialization callback writes the second driver, configured with capture 'write', with a queued burst and a speed scale of 3. The second write runs while the first has installed speed 10, captures that as authored, and emits at 30 instead of 15. The nested-write guard only detects reentry into the same driver.
- evidence: read
- severity: low
- fix:
- size: design
- cause: temporary system mutations and write guards are tracked per driver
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
