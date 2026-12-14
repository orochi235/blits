## Sources can insert an emitter into a mix whose subject type excludes emitters
- where: packages/quarks/src/source.ts:69 (wire)
- scenario: Create a `Mix<Spot, Emission>` using the test fixture's `Spot { id: string }`, then call `drive(m, { kit: K }).wire(system()).at([0, 0, 0])`. This typechecks, yet the emitter is a subject with no `id`. Cue a patch that reads `subject.id.toUpperCase()` and the probe throws. The source API should refuse mixes whose subject type cannot accept an emitter.
- evidence: read
- severity: medium
- fix: packages/quarks/src/drive.ts
- size: design
- cause: unchecked emitter-to-subject cast in the public source path
- confidence: sure

## Replacing the last attachment during particle birth captures the outgoing subject's scaled values
- where: packages/quarks/src/drive.ts:187 (attach)
- scenario: A system has authored speed 5 and a single attached subject with speed multiplier 3. A quarks behavior's `initialize` hook (the hook used by `packages/quarks/test/fixtures.ts`) switches emission points on the first birth by detaching that subject and attaching its replacement to the same system. The last detach deletes the capture while the generator still holds 15. The new attach captures 15, so subsequent bursts at the replacement with a neutral pose also emit at 15 instead of 5, and restore 15 to the system.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: capture is discarded during an active emission
- confidence: sure

## A burst can vanish when its attachment is added by a rate callback before the drain
- where: packages/quarks/src/drive.ts:262 (write)
- scenario: A patch has just sent a burst for B during sync. During the next write, A's host rate callback attaches B. B is attached by the time the tag is drained, but is absent from the write's pending snapshot. The driver consumes B's event without emitting it or queuing it for the next write. If the callback attaches B to a second driver sharing the tag, the same drain queues the burst there. B should get the burst on the next write when attached to the draining driver too.
- evidence: read
- severity: low
- fix:
- size: function
- cause: local routing consults only the earlier attachment snapshot
- confidence: sure

## Files read

packages/quarks/src/authored.ts
packages/quarks/src/carry.ts
packages/quarks/src/channels.ts
packages/quarks/src/drive.ts
packages/quarks/src/index.ts
packages/quarks/src/source.ts

<!-- done: 3 findings, files read: 6 -->
