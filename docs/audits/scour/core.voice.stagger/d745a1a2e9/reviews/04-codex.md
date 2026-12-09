## Seeking back forgets a revival's reserved delay before replay can reuse it
- where: src/engine/voice/stagger/staggers.ts:217 (back)
- scenario: On a taped mix with an unnamed staggered motion voice, fade out a subject and then revive it with an untimed motion retarget after its delay can run out. Do not probe it again before seeking back to before the retarget. The retarget already asked for and reserved the delay, but the seek deletes the reservation by frame number. Replay keeps the taped retarget timestamp and asks stagger again on revival. If the callback now returns a different delay, the next probe uses a different subject clock from the one used to stamp the retarget.
- evidence: read
- severity: medium
- fix: src/engine/voice/stagger/strays.ts
- size: design
- cause: seek discards a recorded revival answer with no later meeting to recover it from
- confidence: sure

## An unused stagger reservation pins an expired journal in a long-lived mix
- where: src/engine/voice/stagger/staggers.ts:277 (prune)
- scenario: Repeatedly cue a short motion voice with an unnamed stagger callback on a mix with history, probe a subject, fade it out, retarget it to revive it, and let the voice retire without probing that subject again. Each revival adds a reservation to the journal's strong map. Sync prunes the old meeting and leaving entries, but never visits the reservation. The mix ledger sees a nonzero size and retains that journal and its subject after the voice and its history have expired, once per retired voice.
- evidence: read
- severity: medium
- fix: src/engine/voice/stagger/ledger.ts, src/engine/voice/gone/gone.ts
- size: design
- cause: reservations have no retirement cleanup
- confidence: likely

## A retarget invalidates only one voice when several share a motion patch
- where: src/engine/voice/stagger/strays.ts:141 (unshow)
- scenario: With lanes disabled, cue the same tween into two overlapping voices, with a sum channel, and probe one subject at a time when both voices contribute. Set that subject's value on the tween and sync again at the same timestamp. The newer voice owns the motion, so only its cached delta is queued for invalidation. The older voice still returns its pre-change delta because its probe timestamp and seek stamp match. Both contributions should see the updated shared motion on the new frame.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: cache invalidation follows the motion's clock owner rather than all voices reading its state
- confidence: sure

## Files read

src/engine/voice/stagger/asked.ts
src/engine/voice/stagger/delay.ts
src/engine/voice/stagger/staggers.ts
src/engine/voice/stagger/strays.ts

<!-- done: 3 findings, files read: 4 -->
