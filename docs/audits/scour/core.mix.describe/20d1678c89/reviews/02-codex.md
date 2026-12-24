## The outline omits the generated role shared by blend members
- where: src/engine/mix/describe.ts:85 (outlineOf)
- scenario: Cue two blends of two patches each and inspect describe(). All four members show weight 'blend' and an undefined role when their specs have no role. The fold uses one generated role per blend, so an outline consumer cannot tell which members fold together. OutlineVoice.role promises the generated role.
- evidence: read
- severity: medium
- fix: src/types/outline.ts
- size: design
- cause: outline reads the authored role instead of the effective role
- confidence: sure

## An empty placement is reported as a placement that sets the start
- where: src/engine/mix/describe.ts:41 (placementOf)
- scenario: Cue a patch with start: 500 and anchor: {}, as can happen when an options builder supplies an empty placement. The voice is placed by start alone, but describe() returns anchor: { start: 500 }. OutlineVoice.anchor promises undefined for a voice placed by start alone. With neither a start nor any placement edges, the same path returns an empty anchor object.
- evidence: read
- severity: low
- fix: src/engine/mix/describe.ts
- size: line
- cause: placement presence is tested without checking its edges
- confidence: sure

## Files read

src/engine/mix/describe.ts

<!-- done: 2 findings, files read: 1 -->
