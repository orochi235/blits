## Projecting a revival resets a run still shared by another voice
- where: src/engine/voice/stagger/strays.ts:386 (changeAhead)
- scenario: Cue two voices with the same tween and overlapping subjects. Let a subject reach a non-initial value, fade it out of the later voice, then retarget it. The earlier voice still reaches the subject, so live parting preserves its run, and the retarget revives the later voice on that run. After seeking back before the fade, projecting through the retarget instead installs a fresh run for the whole patch and subject. Both voices then read from the initial value rather than the held value.
- evidence: read
- severity: medium
- fix: src/engine/voice/fade.ts
- size: function
- cause: voice revival treated as patch run release
- confidence: sure

## A departing voice registers dropped subject IDs again
- where: src/engine/voice/stagger/strays.ts:85 (unplay)
- scenario: Keep one voice playing a motion patch. For each new string ID, cue another voice on the same patch with that subject, probe it, drop it, and then retire the extra voice. Drop releases the run and removes any stray entry, but retirement adds the ID from the unchanged named list. Both stray indexes retain every dropped ID for as long as the first voice plays.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: retirement indexes the cue list after subject drops
- confidence: sure

## Replaying a sleeping retarget loses the stagger offset needed at wake
- where: src/engine/voice/stagger/strays.ts:332 (changeAhead)
- scenario: On a taped mix, issue an untimed retarget while asleep at voice time 100 for a subject staggered by 150. The live change retains the unclamped subject time of -50. Seek to before the call while its wake is still unrecorded, then project a wake at voice time 200. The tape copy contains only the clamped first time of 0, so the projection dates the retarget at subject time 100, when it should land at 50 and start at the wake. Live tape replay has the same missing offset when it wakes the call on a new sync.
- evidence: read
- severity: medium
- fix: src/values/motion/laws/changes.ts
- size: line
- cause: tape snapshot omits firstUnclamped
- confidence: sure

## Projecting an unwoken retarget applies its revival after intervening calls
- where: src/engine/voice/stagger/strays.ts:329 (changeAhead)
- scenario: Fade one subject out of a motion voice and let the taped mix sleep. Retarget that subject, then immediately fade it out again without syncing. Live, the retarget revives the subject during the call, so the second fade takes it out. Seek back before the retarget while its wake is still unrecorded, then project through both calls to a wake. The projection defers the revival along with the retarget, so the second fade sees an already parted subject and does nothing. The projected wake then revives a subject that should stay faded out.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: deferred wake queues the voice revival with the motion change
- confidence: likely

## Files read

src/engine/voice/stagger/stray-subjects.ts
src/engine/voice/stagger/strays.ts

<!-- done: 4 findings, files read: 2 -->
