## An invalid live capture skips healthy systems for the entire write
- where: packages/quarks/src/drive.ts:228 (write)
- scenario: A live tuning panel temporarily assigns an unsupported speed generator to one attached system while another system has a valid generator and a positive host rate. The write advances its time cursor and throws before probing either system, so the healthy system permanently misses that frame's emission. Other subject failures are isolated and the first error is rethrown after healthy subjects emit.
- evidence: read
- severity: medium
- size: function
- cause: live capture runs outside per-system failure handling
- confidence: sure

## Scaling a shared trail generator also scales the trail length
- where: packages/quarks/src/authored.ts:46 (Authored.capture)
- scenario: A trail system uses one ConstantValue for startSize and rendererEmitterSettings.startLength. A size voice of 2 doubles both the particle's size and its trail length. The driver should preserve the authored trail length or refuse the alias, as it does for startRotation and startTileIndex.
- evidence: read
- severity: low
- size: line
- cause: alias validation omits the trail length generator
- confidence: sure

## Replacing the last attachment during a birth captures the temporary scaled values
- where: packages/quarks/src/drive.ts:187 (attach)
- scenario: A Quarks birth behavior hands a system over from one attached subject to another by detaching the last subject and attaching the replacement to the same system. With authored speed 5 and an outgoing speed multiplier of 2, attach captures 10 while the outer emit is still applying that multiplier. The outer emit restores 5, but the replacement's next unscaled birth uses 10 and restores 10.
- evidence: read
- severity: medium
- size: function
- cause: last detach deletes an authored snapshot still in use by emit
- confidence: sure

## A nested write during particle initialization changes the outer burst's transform
- where: packages/quarks/src/drive.ts:162 (emit)
- scenario: A Quarks initialize behavior responds to the first particle of a two-particle burst by queuing a one-particle burst on another system and calling the same driver's write. With the emitters at x=1 and x=10, the second particle of the outer burst is transformed using the inner emitter's matrix at x=10. The nested write overwrites both the matrix and emission state still in use by the outer spawn. Refusing a nested write before mutating either would also prevent the wrong births.
- evidence: read
- severity: low
- size: function
- cause: recursive write reuses mutable emission scratch
- confidence: sure

## Burst routing loses an event when a rate callback replaces its attachment
- where: packages/quarks/src/drive.ts:262 (write)
- scenario: A patch sends a three-particle burst and the subject's rate callback switches that subject to a different system by detaching and reattaching it. The draining driver adds the event to its stale pending record and skips that record on emission, so the replacement never receives the burst. If a peer driver drains the same event after the switch, it looks up the current attachment and queues the three particles. A burst for the replacement should survive to its next write regardless of which driver drains it.
- evidence: read
- severity: low
- size: function
- cause: local routing uses the frame snapshot while peer routing uses current attachments
- confidence: sure

## Source emitters can inject object subjects into a string-only mix
- where: packages/quarks/src/source.ts:69 (wire)
- scenario: A host uses mix<string, Emission> and cues a general patch that calls subject.toUpperCase(). The same driver allows source.at and emitter.burst, so write then probes the emitter object through that patch and throws. The documented subject-type restriction can be expressed on the source API, while direct attach with string subjects can stay available.
- evidence: read
- severity: medium
- fix: packages/quarks/src/drive.ts
- size: design
- cause: emitter is cast through unknown to an unconstrained subject type
- confidence: sure

## Files read

packages/quarks/src/authored.ts
packages/quarks/src/carry.ts
packages/quarks/src/channels.ts
packages/quarks/src/drive.ts
packages/quarks/src/index.ts
packages/quarks/src/source.ts
<!-- done: 6 findings, files read: 6 -->
