## Reviving into an idle motion can overwrite a resident voice's run
- where: src/engine/voice/gone/revive.ts:393 (reviveVoice)
- scenario: With 100 ms of memory, let a described spring with a run for "a" at 1 finish at 40 ms. Give a second spring patch a run at 7 by 60 ms and retire it at 150 ms. At 200 ms only the first voice has paged out. Use a store that returns all records and a reviver that returns the second patch for the first descriptor. Prepare and seek to 80 ms. The second patch has no active owner after retirement, so restoring the first voice overwrites the second spring's run and the second voice can read 1 instead of 7.
- evidence: read
- severity: medium
- size: function
- cause: active ownership check ignores retained motion history
- confidence: sure

## Reviving re-asks the cue-time stagger for named subjects
- where: src/engine/voice/gone/revive.ts:414 (reviveVoice)
- scenario: Cue a described voice with subjects ["a", "b"] and a stagger callback whose delays come from the current layout. Probe "a", finish the voice, let it page, and change the layout. Seek back to when the voice was playing and probe "b" for the first time. That subject already received its cue-time stagger when the original voice was created. The restored voice calls the callback again and uses the new layout's delay, while the resident voice would use its original answer.
- evidence: read
- severity: medium
- fix: src/engine/subject/named.ts
- size: design
- cause: cue-time named delays omitted from packed voice
- confidence: sure

## Revived voices that originally shared a motion stop sharing retargets
- where: src/engine/voice/gone/revive.ts:398 (reviveVoice)
- scenario: Cue two overlapping described voices on one spring patch and one sum channel, both reaching "a". Probe, retarget the spring while both voices are live, then retire both and let them page. Have the reviver return that same shared patch for both descriptors. Seek back to before the retarget and play it again from the tape. Restoration gives the voices separate motions, and the retarget replay updates the motion for the recorded owner ID only. In the original play both voices read the same updated run. After restoration one contribution still follows the old target.
- evidence: read
- severity: medium
- size: design
- cause: archive does not preserve simultaneous motion sharing
- confidence: likely

## Files read

src/engine/voice/gone/revive.ts
<!-- done: 3 findings, files read: 1 -->
