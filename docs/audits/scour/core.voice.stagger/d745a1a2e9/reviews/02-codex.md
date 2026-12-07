## Reviving an unnamed motion without history asks for its stagger twice
- where: src/engine/voice/stagger/delay.ts:51 (delayAhead)
- scenario: Fade a subject out of a motion voice, then retarget it without an explicit time. If its stagger callback now returns 0 on the first call and 100 on the second, the retarget is stamped using 0 and the next probe builds the subject's clock using 100. Revival and the next meeting should use the same answer, even without history.
- evidence: read
- severity: medium
- fix: src/engine/voice/voice.ts
- size: design
- cause: one-shot answers depend on history storage
- confidence: sure

## Dropping a subject before its first probe leaves its reserved stagger in place
- where: src/engine/voice/stagger/staggers.ts:100 (Staggers.leave)
- scenario: With history, retarget a faded-out subject to revive it, reserving a stagger with `hold`. Drop it before probing it again, change the stagger callback's input, then probe. The drop sees no current answer or queued leaving, so the fresh meeting consumes the reservation from before the drop instead of asking again.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: leaving does not invalidate an unconsumed reservation
- confidence: sure

## A stagger answer reserved in a later frame survives a seek to before the reservation
- where: src/engine/voice/stagger/staggers.ts:126 (Staggers.back)
- scenario: Revive a faded-out subject with an untimed retarget, but do not probe it, so its stagger stays in the ahead queue as a reservation. Seek back to a frame where the subject was already faded out and issue a different retarget that forks the tape. Its revival reads the abandoned retarget's reserved delay even if the callback now gives a different answer.
- evidence: read
- severity: medium
- fix: —
- size: design
- cause: speculative reservations and replay answers share the same state
- confidence: sure

## Stagger entries retain dropped subjects beyond the history window if meetings stop
- where: src/engine/voice/stagger/staggers.ts:176 (Staggers.push)
- scenario: In a long-lived voice with a short history window, probe and drop a large batch of object subjects, then keep syncing and probing only subjects that already have records. The stagger list still strongly references the dropped batch long after its history expires. Expiration only runs on a new answer or leaving being appended.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts
- size: design
- cause: history eviction runs only on append
- confidence: sure

## A replayed revival can consume the next drop and skip the delay it needs
- where: src/engine/voice/stagger/staggers.ts:103 (Staggers.leave)
- scenario: Fade out a subject, retarget to revive it, probe for a new delay, then drop it and probe for a third delay. Seek to after the fade and before the revival, with no subject record retained there, and replay. Reviving calls `leave` to save the already-parted state. The queue contains the revival's answer followed by the later drop. `leave` consumes both, so the revival uses the post-drop delay instead.
- evidence: read
- severity: medium
- fix: src/engine/voice/fade.ts, src/engine/history/history.ts
- size: design
- cause: saving an already-parted state consumes a future departure
- confidence: sure

## A pending stagger reservation expires before the subject it was reserved for is probed
- where: src/engine/voice/stagger/staggers.ts:189 (Staggers.shed)
- scenario: With 100 ms of history, retarget a faded-out subject and reserve delay 0. Wait 150 ms without probing that subject, and probe a different new subject on the voice. The second subject's meeting evicts the reservation. Probing the revived subject then calls stagger again and can use a different delay from the one used to stamp the retarget.
- evidence: read
- severity: medium
- fix: —
- size: design
- cause: unconsumed reservations expire like historical entries
- confidence: sure

## Stagger history grows indefinitely while the mix clock is paused
- where: src/engine/voice/stagger/staggers.ts:187 (Staggers.shed)
- scenario: Pause a mix with a finite history window at rate zero, keep syncing it, and repeatedly probe and drop subjects of an unnamed staggered voice. Transport history trims old frames while the clock is held, but the stagger entries all have the same mix time and none expire. They keep accumulating for the duration of the pause.
- evidence: read
- severity: medium
- fix: src/engine/voice/stagger/delay.ts, src/engine/history/history.ts
- size: design
- cause: eviction ignores the retained frame range
- confidence: sure

## Replay treats a NaN stagger answer as a subject departure
- where: src/engine/voice/stagger/staggers.ts:22 (isLeaving)
- scenario: Have an unnamed voice get a finite delay for a subject, drop it, then have the next meeting return NaN. Seek to before the drop and replay. The replay skips the recorded NaN when it remakes the subject and can take a different callback answer, changing the timing from the live run.
- evidence: read
- severity: low
- fix: —
- size: design
- cause: departure sentinel collides with a callback result
- confidence: sure

## Named stray entries retain motion patches after their last voice retires
- where: src/engine/voice/stagger/strays.ts:25 (unplay)
- scenario: Repeatedly play a new motion patch in two named voices, retire one voice naming a long-lived subject, then retire the other. Each first retirement puts the patch into the subject's stray list. The last retirement clears only the patch-wide flag, so the mix retains all of those retired patches until the subject is dropped.
- evidence: read
- severity: medium
- fix: src/engine/mix/mixer.ts, src/engine/voice/drop.ts
- size: design
- cause: named stray registrations have no retirement cleanup
- confidence: sure

## A shared motion loses its clock when its newest voice retires
- where: src/engine/voice/stagger/strays.ts:30 (unplay)
- scenario: Cue the same tween in two voices and let both play, then retire the newer voice while the older one continues. Retirement clears the patch's owner, and unplay only decrements the count. Untimed reads on the patch lose their frame and untimed retargets wait for a later probe. A seek rebuild of the same surviving voice assigns it as the motion owner and restores the frame.
- evidence: read
- severity: medium
- fix: src/engine/voice/fade.ts
- size: function
- cause: owner is cleared without falling back to a surviving voice
- confidence: sure

## Files read

src/engine/voice/stagger/asked.ts
src/engine/voice/stagger/delay.ts
src/engine/voice/stagger/staggers.ts
src/engine/voice/stagger/strays.ts

<!-- done: 10 findings, files read: 4 -->
