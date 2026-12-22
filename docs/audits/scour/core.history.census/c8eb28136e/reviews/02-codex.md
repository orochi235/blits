## Rewinding before the first keep call leaves the voice on the stateful fade path
- where: src/engine/history/census.ts:91 (voiceFields.keeping)
- scenario: The patch in the seek suite starts keeping state after 250 ms of voice time, with a 300 ms fade-in and a handle seek at mix time 100. After playing and probing through 600, seek to 150 and sync through mix time 200 again. The retained keeping flag makes the fade count from the rebuilding seek, so the gain differs from the original probe at 200. The flag should reflect the first keep call when replay crosses it, including replay without probes.
- evidence: read
- severity: medium
- fix: src/engine/voice/voice.ts, src/engine/history/seek/seek.ts, test/engine/history/seek/seek.test.ts
- size: design
- cause: first keep transition has no historical position
- confidence: sure

## The census describes only the read-back ownership of places and last poses
- where: src/engine/history/census.ts:243 (mixFields.lastPoses), src/engine/history/census.ts:311 (mixFields.places)
- scenario: With history enabled, place a subject after a recorded frame, then project that frame and the current time. For the earlier frame, backTo creates a places view to hide the later placement and mirror shares lastPoses. At the current time standIn shares places and copyAhead replaces lastPoses with a Masked store. The table gives the opposite ownership for both fields on the current-time path. Even on read-back, backTo returns the original places object when no placement needs undoing.
- evidence: read
- severity: low
- fix: test/engine/history/census.test.ts
- size: design
- cause: one copy policy for two projection paths
- confidence: sure

## The stale marker promises that a lane decision goes unread even though describe reads it
- where: src/engine/history/census.ts:72 (voiceFields.laneDecision)
- scenario: Probe a voice on a mix with lanes so it records a lane decision, seek to an earlier frame that retains the voice, and call describe before lanes decide again. The outline reads the retained decision directly. Clearing the field as allowed by the stale marker would instead report why as new, so the marker's promise and the documented last-decision behavior give different answers about whether the value can be discarded.
- evidence: read
- severity: low
- fix: test/engine/history/census.test.ts
- size: design
- cause: retained diagnostic state classified as unread
- confidence: sure

## Files read

src/engine/history/census.ts

<!-- done: 3 findings, files read: 1 -->
