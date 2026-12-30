## Reviving an earlier voice overwrites a later retired voice's motion runs
- where: src/engine/voice/gone/revive.ts:393 (reviveVoice)
- scenario: Cue a described motion voice, probe a subject, and let it finish. Reuse the patch in a later undescribed voice, drop and reprobe the subject with a different starting value, then let that voice finish too. The later voice stays in memory and the patch's owner becomes null. When the reviver returns that same patch for the earlier voice, install unpacks the old run into the later voice's patch. A seek to the later voice's lifetime can now read the earlier run where it should read the later one.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: live ownership check ignores the patch's paging owner and voice id
- confidence: sure

## Archiving a reused motion saves the next voice's unread replacement velocity
- where: src/engine/voice/gone/revive.ts:196 (archiveRuns)
- scenario: Cue a described spring that replaces a moving voice on a named subject, then retire the spring before probing that subject. Reuse the spring in a later replacing cue on the same subject after the first spring voice is gone. The later cue's replace step runs before its ownership handoff calls archiveRuns, so it has already overwritten or cleared the unnumbered loan. When the earlier voice pages out and is revived, the subject starts with the later cue's velocity or with no borrowed velocity, instead of the one the earlier cue took.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts
- size: function
- cause: ownership handoff snapshots the loan after replacement mutates it
- confidence: sure

## Files read

src/engine/voice/gone/revive.ts

<!-- done: 2 findings, files read: 1 -->
