## A revived voice can read another voice's runs from an idle reused patch
- where: src/engine/voice/gone/revive.ts:353 (reviveVoice)
- scenario: Cue a general described spring whose `from` reads a host variable set to 1, and finish it without probing subject B. Reuse the spring for a second described cue, set the variable to 9, probe B, then finish and page both voices. Restore the variable to 1 and let history.revive return that spring for both descriptors. Seeking into the first cue leaves B's later run in the shared run table, since the first page carries no row for B and install only writes rows present in a page. Probing B returns the later run's position instead of starting from 1. A prepared projection into the first cue uses a separate motion copy and starts B from 1.
- evidence: read
- severity: medium
- fix: src/engine/history/unpage-voice.ts
- size: design
- cause: patch isolation checks live ownership only, without recognizing idle reuse or other staged revivals
- confidence: sure

## Reusing a patch just before its earlier voice ends can lose the earlier voice's run
- where: src/engine/voice/gone/revive.ts:172 (archiveRuns)
- scenario: Probe a described spring, cue that same patch again just before the first voice ends, and then let the first voice finish while the second keeps playing. Drop the subject during the second cue and probe it again with a different starting value, then let the first voice page out. At ownership transfer the first voice was still in mix.cued, so archiveRuns saved nothing for it. Its page packs the second cue's replacement run, while the drop that preserved the original run is filed under the second cue. A reviver that builds a fresh spring per descriptor then restores the wrong starting value on a seek into the first cue before the second was cued.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts, src/engine/voice/fade.ts
- size: design
- cause: ownership handoff snapshots only voices that have already left
- confidence: sure

## Files read

src/engine/voice/gone/revive.ts

<!-- done: 2 findings, files read: 1 -->
