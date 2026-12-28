## Restoring a pause drops snapshots that belong between retained snapshots
- where: src/engine/history/unpage-voice.ts:137 (unpageVoice)
- scenario: With history.every set to 0, use a patch whose sample advances a counter held by setting.keep. Take a snapshot before a pause and another early in the pause, sync without probing through enough held frames to expire the second snapshot's frame, then probe again. remember pages the early paused snapshot from between the pre-pause seed and the new snapshot. Resume syncing without probing until a retained frame between the two paused samples pages, then prepare and project that numbered frame. before drops the archived paused snapshot because it follows the still-resident seed, so the projection starts from the pre-pause counter instead of the latest counter as of the requested frame.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: prefix-only merge for a middle eviction
- confidence: sure

## An archived announcement can return after a seek cuts it from the same frame
- where: src/engine/history/unpage.ts:165 (cut)
- scenario: On a transport with a store, drop one mix and then announce a mark on another in the same frame. Advance until the mark pages, prepare that frame, and seek back to it. The seek ends before the drop and removes the later announcement using stays. Branch from there without replaying the announcement. The store cut retains the mark because its frame number equals the cut, and a later prepare and restore can install it on the new branch, where it was never announced.
- evidence: read
- severity: medium
- fix: src/types/history.ts
- size: design
- cause: archive cuts lack the in-frame announcement boundary
- confidence: likely

## Files read

src/engine/history/leave-expiry.ts
src/engine/history/pack.ts
src/engine/history/unpage-voice.ts
src/engine/history/unpage.ts

<!-- done: 2 findings, files read: 4 -->
