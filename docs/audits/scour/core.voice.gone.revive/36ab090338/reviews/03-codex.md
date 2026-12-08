## Dropping a subject can lose its send history before a seek
- where: src/engine/voice/gone/revive.ts:160 (pageSends)
- scenario: A stateful patch sends from subject A, the host drops A, and the described voice then expires. The send log is keyed by the old record in the leaving, while paging visits only current keyed subjects. Once the leaving is also paged, unpacking rebuilds its state without the send counts that tell a seek which steps already emitted events. Replaying from before the drop can emit events already sent by the sought frame.
- evidence: read
- severity: medium
- fix: src/engine/history/leave-expiry.ts, src/engine/history/unpage.ts
- size: function
- cause: send logs are flushed only for current subject records
- confidence: sure

## Revived motion patches lose the channel's angle wrapping
- where: src/engine/voice/gone/revive.ts:265 (reviveVoice)
- scenario: Cue a described spring on a degree-valued channel with a 360-degree turn, let the voice retire, then prepare and seek back. Retarget the revived spring from 350 to 10 degrees. The reviver's fresh patch has never received the channel's turn information, so it aims along the long path where the original patch would aim through 360 degrees.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts
- size: function
- cause: revival checks the motion channel without applying its configuration
- confidence: sure

## A revived voice loses its spatial bound
- where: src/engine/voice/gone/revive.ts:266 (reviveVoice)
- scenario: A described voice uses a signal and a ball or finder supplied through within. Prepare and seek to when the voice was active after paging it out. The revived voice has no Bound, so probing a subject outside the declared area can invoke the signal or patch, even though the original voice skipped that read.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: the reviver omits the cue's confine step
- confidence: sure

## A revived voice that stays retired can lose a subsequently dropped motion run
- where: src/engine/voice/gone/revive.ts:140 (pageVoice)
- scenario: Page a described motion voice with a changed subject. Prepare and seek to shortly after it ended, so revival loads it but the seek keeps it in gone. Drop the subject there and let the voice page again. The fresh patch still has ownerId -1 and no paging owner, so the release is skipped and the new voice record replaces the old packed run with no run for that subject. A later seek to when the voice was active loses the changed motion.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: revival restores runs without restoring their paging identity
- confidence: sure

## Pruning after an in-memory rewind can overwrite archived stretches
- where: src/engine/voice/gone/lives.ts:326 (prune)
- scenario: Schedule two sets for different future voice times in one frame. Let the first set's predecessor page and then seek within memory to between the two sets, after that predecessor has paged. Rewind clears the partial-page cache, while the store keeps the earlier entry because its frame predates the cut. When the second set lands and its predecessor pages, the store replaces the first entry under the shared frame key. A subsequent seek to before the first set can no longer recover the initial stretch.
- evidence: read
- severity: medium
- fix: src/values/motion/laws/changes.ts
- size: function
- cause: rewind discards partial page data for frame keys that survive the cut
- confidence: sure

## Motion stretches accumulate while a paused mix ages out its frames
- where: src/engine/voice/gone/lives.ts:278 (outlived)
- scenario: Pause a history-enabled mix at rate zero, then repeatedly sync with advancing host timestamps and set and read one motion subject. Frames at that mix time expire in host time, but every replacement stretch has the same made time. The test against now minus history.ms stays false for all of them, so the motion keeps accumulating stretches for frames no read can reach.
- evidence: read
- severity: medium
- fix: src/engine/voice/stagger/strays.ts, src/values/motion/laws/stretch.ts
- size: function
- cause: stretch expiry consults mix time without checking expired frame numbers
- confidence: sure

## A partial stretch page keeps otherwise collectible subjects alive
- where: src/engine/voice/gone/lives.ts:342 (prune)
- scenario: For each short-lived object subject on a long-running motion patch, schedule two changes in one frame at different future times. Probe until the first predecessor pages while the second change is pending, then let the object go without an explicit drop. The partial-page Map holds the subject strongly. It can no longer be collected through the weak subject registry, and the cache entry is never removed because that subject is never sampled again.
- evidence: read
- severity: medium
- fix: src/values/motion/motions.ts
- size: function
- cause: partial pages use strong subject keys
- confidence: sure

## Files read

src/engine/voice/gone/lives.ts
src/engine/voice/gone/revive.ts

<!-- done: 7 findings, files read: 2 -->
