## Dropping an emitter again after a seek leaves its restored voices playing
- where: packages/quarks/src/source.ts:65 (Emitter.drop)
- scenario: On a history mix, cue a long-lived voice on a source emitter, sync, drop the emitter, then seek back to when the cue was live. Calling `emitter.drop()` again returns immediately, so the restored voice still plays and can send events. The binding's own `drop()` explicitly handles this sequence and would cut the restored voice if called.
- evidence: read
- severity: medium
- fix: packages/quarks/src/source.ts
- size: function
- cause: permanent emitter guard bypasses seek-aware binding cleanup
- confidence: sure

## A refused drop inside a patch detaches the emitter anyway
- where: packages/quarks/src/source.ts:66 (Emitter.drop)
- scenario: A patch on a live emitter calls `emitter.drop()` from its read callback. The call correctly throws when the binding checks whether mix writes are allowed, but the wrapper has already detached the emitter and removed it from the source. The binding still accepts cues, `burst()` now throws, and a subsequent drop between frames cannot clean up its voices.
- evidence: read
- severity: medium
- fix: packages/quarks/src/source.ts
- size: function
- cause: emitter teardown commits before the binding's read guard
- confidence: sure

## A patch burst survives a failed probe on its subject
- where: packages/quarks/src/drive.ts:281 (Driver.write)
- scenario: On a mix with lanes disabled, cue a stateful patch that sends a three-particle burst and a second patch on the same subject that throws during that probe. The failing subject is removed from the pending map, but that same attachment receives the drained burst in its extra queue. After removing the throwing patch, the next write emits the three particles from the failed frame, even though a failed probe is supposed to drop that subject's emission for the frame.
- evidence: read
- severity: medium
- fix: packages/quarks/src/drive.ts
- size: function
- cause: burst routing treats a failed probe like a new attachment
- confidence: likely

## Float carry can miss a particle after a capped frame
- where: packages/quarks/src/drive.ts:278 (Driver.write)
- scenario: Sync a mix with `maxDt: 16` from 0 to 120.2 ms in steps of at most 16 ms. Create a driver with `carry: 'float'` and attach a subject at 62.5 particles per second. Sync at 150 ms and write. The host loop clamps that gap to 16 ms and emits one particle. The driver subtracts 120.2 from the rounded cumulative played value of 136.2, obtains 15.999999999999986 ms, and emits zero.
- evidence: read
- severity: low
- fix: packages/quarks/src/drive.ts, src/engine/time/transport/transport.ts, src/types/mix.ts
- size: design
- cause: a rounded cumulative clock cannot recover the original capped frame delta
- confidence: sure

## A nested write through another driver can change the outer system's birth values
- where: packages/quarks/src/drive.ts:172 (emit)
- scenario: Attach the same system to two drivers before either writes. An outer subject emits with speed multiplier 2, and a particle initialization behavior calls the other driver's `write()` once to emit a queued burst on that system. The inner write restores the original authored speed while the outer emit is still running, so the outer burst's later particles start at the original speed instead of double speed. With live capture on the inner driver, the inner burst instead starts from the outer subject's temporarily scaled values.
- evidence: read
- severity: medium
- fix: packages/quarks/src/drive.ts, packages/quarks/src/authored.ts
- size: design
- cause: emission ownership and authored restoration are local to each driver
- confidence: sure

## Files read

packages/quarks/src/authored.ts
packages/quarks/src/bursts.ts
packages/quarks/src/carry.ts
packages/quarks/src/channels.ts
packages/quarks/src/drive.ts
packages/quarks/src/index.ts
packages/quarks/src/source.ts

<!-- done: 5 findings, files read: 7 -->
