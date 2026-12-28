## An emitter drop refused during a pose read still detaches the emitter
- where: packages/quarks/src/source.ts:64 (Emitter.drop)
- scenario: A patch read reaches an existing emitter's drop method, for example through a captured emitter reference. The binding rejects the mix mutation before cutting any voices, but the wrapper has already detached the emitter, removed it from the source, and marked it dropped. The emitter's voice can still play and cue still works through the open binding, while a later drop from host code returns early and cannot finish teardown. The refused drop should leave the emitter intact for a later legal drop.
- evidence: read
- severity: medium
- fix: src/engine/voice/bind.ts
- size: function
- cause: Wrapper teardown precedes the binding's read guard.
- confidence: sure

## A second emitter drop cannot cut a voice revived by seeking
- where: packages/quarks/src/source.ts:65 (Emitter.drop)
- scenario: On a taped mix, cue an emitter voice, drop the emitter, and seek back to a frame before the drop where the voice was active. Calling drop on that same emitter again returns immediately, leaving the revived voice and its mix subject active. The underlying binding explicitly supports cutting these revived voices on a repeated drop.
- evidence: read
- severity: medium
- fix: packages/quarks/src/source.ts
- size: function
- cause: The wrapper treats detachment as permanent proof that no cued voice is live.
- confidence: sure

## Changing driver write order changes whether a failed subject's burst survives
- where: packages/quarks/src/drive.ts:293 (Driver.write)
- scenario: Two drivers share a burst tag. A patch queues a burst for a subject on the second driver, whose host rate callback throws on this write and works on the following write. If that driver drains the tag itself, the failure removes its pending entry and the subsequent drain stores the event in extra, so it emits after recovery. If the other driver drains first, the same event arrives in extra before the failed write and is consumed and discarded with the failed entry. A subject's failed frame should drop its emission consistently.
- evidence: read
- severity: medium
- fix: packages/quarks/src/drive.ts
- size: function
- cause: Missing pending entries conflate failed subjects with bindings that have yet to be processed.
- confidence: sure

## A queued patch burst on a second driver survives seeking before its send
- where: packages/quarks/src/drive.ts:299 (Driver.write)
- scenario: Attach the same subject to two drivers on a taped mix with one burst tag. Let a patch send three particles at a later frame and call only the first driver's write, so it forwards the event to the second. Seek to before the send and call the second driver's write before playing forward again. It emits those three particles at the earlier frame, and playback can send the same burst again. Particles already born stay, but the second driver's event was still pending and should be discarded with pending mix events from the discarded future.
- evidence: read
- severity: medium
- fix: packages/quarks/src/bursts.ts
- size: design
- cause: Forwarding collapses timed patch events into the same number as untaped host bursts.
- confidence: sure

## A nested driver can capture another driver's temporary start values as authored
- where: packages/quarks/src/drive.ts:257 (Driver.write)
- scenario: Share a system with authored speed 5 between two drivers, with the second using capture at write. The first driver's speed pose is 2. A custom Quarks birth behavior calls the second driver's write once to emit its queued burst with a neutral speed pose. That write captures the first driver's temporary 10 and gives its own particle speed 10 instead of 5. The write guard and authored state are local to one driver, even when the system is shared.
- evidence: read
- severity: low
- fix: packages/quarks/src/authored.ts
- size: design
- cause: The scope of temporary generator mutation is wider than the scope of the write guard.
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
