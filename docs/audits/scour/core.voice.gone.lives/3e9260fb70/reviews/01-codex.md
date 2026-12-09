## An archived voice can pick up a later voice's fresh motion run
- where: src/engine/voice/gone/revive.ts:217 (packVoice)
- scenario: Cue described motion voice A, probe a subject, and cue B on the same motion patch while A is playing. End A, drop the subject while B owns the patch, then probe it with a different per-subject starting value. When A pages out, its packed run is B's new life. Preparing and seeking to A with a fresh patch returned by revive restores B's starting value because the drop was recorded under B. A should restore the run it shared before the drop.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts, src/engine/voice/fade.ts, src/engine/history/unpage.ts
- size: design
- cause: the archive snapshots a shared patch at ownership handoff only if the old voice is already gone
- confidence: sure

## Reviving a voice can overwrite a live voice's motion run
- where: src/engine/voice/gone/revive.ts:359 (reviveVoice)
- scenario: End a described motion voice A, cue B on the same patch, and give a subject a new position in B. Let A page out and have history.revive return the existing patch for A. Prepare and project into A's lifetime. Covering the projection unpacks A's old run straight into the live patch and replaces B's run, although B still owns the patch. Probing B at the live time should still see its new position.
- evidence: read
- severity: medium
- fix: src/engine/history/unpage.ts
- size: design
- cause: restored runs are written into a patch already owned by a live voice
- confidence: sure

## A revived replacement loses the velocity loan for an unread subject
- where: src/engine/voice/gone/revive.ts:217 (packVoice)
- scenario: Cue a described spring that replaces a moving tagged voice on a named subject. Let the replacement end and page out without probing that subject in the replacement. Prepare and seek into the replacement's lifetime, using a fresh spring from history.revive, then probe the subject. The spring starts with its configured velocity because it had no numbered run to pack and the velocity borrowed at cue was never saved. Its first stretch should start with the borrowed velocity added, as it would with the original patch still in memory.
- evidence: read
- severity: medium
- fix: src/values/motion/motions.ts
- size: design
- cause: packing numbered runs omits the velocity loans used to construct future runs
- confidence: sure

## Pruning keeps every prior version of a repeatedly revised stretch
- where: src/engine/voice/gone/lives.ts:476 (prune)
- scenario: Use a mix with a finite history window and no store. Commit a spring change at voice time 100, then keep applying corrections with set(subject, value, 0) and probing as the mix advances. Every correction inserts behind the stretch at 100 and insertStretch links the re-released stretch to its previous version through prior. Once the history window passes time 100, prune can remove the older list entries but leaves the entire prior chain attached to the current stretch. Memory grows with the number of corrections even though only the revisions reachable from retained frames are needed.
- evidence: read
- severity: medium
- fix: src/values/motion/laws/chain.ts, src/values/motion/motions.ts
- size: design
- cause: pruning considers stretches in the older list but omits their revision chains
- confidence: sure

## A voice revived from a frozen archive throws on a subsequent handle seek
- where: src/engine/voice/gone/revive.ts:317 (reviveVoice)
- scenario: With an immutable history store, change a described voice's rate once during playback so it has one past clock, then fade it out and let it page. Prepare and seek to a frame after the rate change and before the fade. Restoring the controls at that frame keeps the entire frozen clocks array. Calling the revived handle's seek then tries to append a past clock to that array and throws. The handle should seek and preserve the archive for future reads.
- evidence: read
- severity: medium
- fix: src/engine/voice/gone/revive.ts
- size: line
- cause: the revived voice aliases the store's frozen clocks array
- confidence: sure

## Files read

src/engine/voice/gone/lives.ts
src/engine/voice/gone/revive.ts

<!-- done: 5 findings, files read: 2 -->

