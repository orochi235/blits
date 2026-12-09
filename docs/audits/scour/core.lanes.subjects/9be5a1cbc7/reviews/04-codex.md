## Growing the subject table during a first-meeting callback loses the outer probe's stamps
- where: src/engine/lanes/subjects/lanesubjects.ts:83 (grow)
- scenario: With 64 slots in use, probe an existing subject that has a filled lane pose and is meeting a newly active stateless function lane that can fold onto that pose. Its first patch call probes a new subject on the same mix, allocating slot 64 and replacing the per-subject array. Lanes.prepare captured the previous array before calling meet, so it stamps LANE_PROBE and LANE_FILL into the discarded array after the callback returns. The pose uses the lane, but weightOf and subsequent fill decisions still see the subject's older probe stamps.
- evidence: read
- severity: medium
- fix: src/engine/lanes/lanes.ts
- size: line
- cause: probe stamps use an array reference held across a callback that can grow it
- confidence: sure

## A failed first relink after seeking makes a retry reuse future role state
- where: src/engine/lanes/subjects/lanesubjects.ts:47 (renew)
- scenario: Probe a subject whose role has a remembered discrete-channel band and whose chain head belongs to a recently cued voice that precedes the role. Seek back to before that voice was cued and before the band's change, then let a state callback throw once during the first relink. The parked head still holds the future roles map. Renew clears the seek marker before the callback, and relink's catch leaves the carried head in place. On retry renew returns false and relink can copy the carried roles map to the new head. FoldRoles prefers that map over the restored lead record's bands, so a weight between the on and off thresholds can select the future discrete value.
- evidence: read
- severity: medium
- fix: src/engine/voice/records/chain.ts
- size: function
- cause: seek marker consumed before relinking succeeds
- confidence: sure

## Files read

src/engine/lanes/subjects/bits.ts
src/engine/lanes/subjects/grow.ts
src/engine/lanes/subjects/lanesubjects.ts
src/engine/lanes/subjects/owed.ts

<!-- done: 2 findings, files read: 4 -->
