## Dropping an emitter from a patch read leaves it half dropped
- where: packages/quarks/src/source.ts:64 (Emitter.drop)
- scenario: A patch tries to drop its emitter while the mix is probing it → bind refuses the in-read drop as required, but the wrapper has already marked the emitter dropped, detached it, and removed it from its source. Its binding can still cue, and neither a later emitter drop nor a source drop can clean up the original voice. The refusal should leave the emitter usable and allow teardown after the read.
- evidence: read
- severity: medium
- fix: packages/quarks/src/source.ts, src/engine/voice/bind.ts
- size: function
- cause: wrapper mutates before binding checks the read guard
- confidence: sure

## An emitter cannot tear down its voices again after a seek restores them
- where: packages/quarks/src/source.ts:65 (Emitter.drop)
- scenario: Cue a persistent voice on an emitter in a history-enabled mix, drop the emitter, then seek back to a frame before the drop → the voice can play again, but calling drop on the saved emitter returns before the binding can cut it and drop its subject again. The binding explicitly supports dropping voices restored by a seek.
- evidence: read
- severity: medium
- fix: packages/quarks/src/source.ts
- size: function
- cause: wrapper treats drop as permanently complete across a seek
- confidence: sure

## A patch burst survives a failed probe depending on which driver drains the tag
- where: packages/quarks/src/drive.ts:294 (write)
- scenario: Two drivers share a burst tag and a subject. Queue a count-3 patch event for that subject and let one driver's rate callback throw for one write. If the failing driver runs first it deletes the pending entry, drains the event into extra, and emits it on the next write. If the other driver runs first it forwards the burst into extra before the failed write, which snapshots and discards it. A subject's failed frame should drop its emission either way, as the queued burst failure test requires.
- evidence: read
- severity: medium
- fix: packages/quarks/src/drive.ts
- size: function
- cause: failed bindings and bindings outside the frame share a routing fallback
- confidence: sure

## Float carry can miss the frame a capped host loop would emit on
- where: packages/quarks/src/drive.ts:278 (write)
- scenario: With maxDt: 0.1 ms, sync a fresh mix at timestamps 0 through 4 ms, then create a driver with carry: 'float' and attach a subject at 10,000 particles per second. Sync at 5 ms and write. A host dividing the capped frame step by 1,000 owes exactly one particle. The driver subtracts its initial played counter of 0.4 from 0.5, gets 0.09999999999999998 ms, and emits zero.
- evidence: read
- severity: low
- fix: packages/quarks/src/drive.ts, src/engine/time/transport/transport.ts
- size: design
- cause: differencing rounded cumulative time changes the frame step
- confidence: sure

## Attaching a second driver during particle initialization captures another subject's scaled values
- where: packages/quarks/src/drive.ts:202 (attach)
- scenario: Two drivers share one particle system, as in the burst tests. A particle initialization behavior on the first driver's first birth attaches a subject to the second driver. With authored speed 5 and a pose speed of 3, the new attachment captures 15 while the first driver is applying its pose. Later the second driver's neutral burst starts at 15 and its restore writes 15 back to the system. It should start from and restore 5.
- evidence: read
- severity: low
- fix: packages/quarks/src/drive.ts, packages/quarks/src/authored.ts
- size: design
- cause: temporary system mutations are tracked only within one driver
- confidence: sure

## The particles factory accepts an option that prevents every emitter from attaching
- where: packages/quarks/src/drive.ts:66 (Driver.particles)
- scenario: Call particles({ worldSpace: false }), which the constructor option type and README allow, and then call source.at([0, 0, 0]). The factory returns a source, but every at call is refused by the required world-space check. The factory type should require world-space-compatible options.
- evidence: read
- severity: low
- fix: packages/quarks/src/drive.ts, packages/quarks/README.md
- size: design
- cause: factory reuses unrestricted constructor options
- confidence: sure

## Files read

packages/quarks/src/authored.ts
packages/quarks/src/bursts.ts
packages/quarks/src/carry.ts
packages/quarks/src/channels.ts
packages/quarks/src/drive.ts
packages/quarks/src/index.ts
packages/quarks/src/source.ts

<!-- done: 6 findings, files read: 7 -->
