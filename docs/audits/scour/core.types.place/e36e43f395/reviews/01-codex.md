## ArcSpec accepts an owner remap that arc rejects
- where: src/types/arc.ts:46 (ArcSpec)
- scenario: Pass a valid owner remap with an active part to mix.arc. TypeScript accepts it because ArcSpec inherits remap, then cueArc throws before cueing the arc.
- evidence: read
- severity: medium
- size: line
- cause: inherited unsupported option
- confidence: sure

## ArcVoice documents the wrong default length for a remapped part
- where: src/types/arc.ts:26 (ArcVoice.duration)
- scenario: Use a 100 ms enter patch remapped to a 200 ms pass without an explicit duration. The documented default puts the end of enter at 100 ms, but lengthOf uses the remapped 200 ms pass to place the boundary.
- evidence: read
- severity: low
- size: line
- cause: default documentation omits remap
- confidence: sure

## An arc's documented in mark can land after enter ends
- where: src/types/arc.ts:47 (ArcSpec.enter)
- scenario: Start an arc at 0 with a 100 ms enter, a longer active part and a 200 ms owner fade-in. The enter ends at 100 ms and active begins, but arcMark reports in at 200 ms. An anchor to in therefore misses the documented enter boundary.
- evidence: read
- severity: low
- size: line
- cause: enter documentation omits the owner fade
- confidence: sure

## The role lane reason can identify the voice that forces its own role off
- where: src/types/outline.ts:105 (OffLane)
- scenario: Probe a single motion voice in a role on an otherwise lane-compatible mix. unfit reports role even though the role has no other member. A tool following the documented explanation looks for a different voice that cannot exist.
- evidence: read
- severity: low
- size: line
- cause: role documentation covers only propagated disqualification
- confidence: sure

## Query documentation omits the sibling restriction and explicit-score escape
- where: src/types/place.ts:22 (Query)
- scenario: Put a voice named beat and an owner on score music, then cue a child of that owner on music with start anchored after beat. The score already matches, but the query stays pending because beat has a different owner. Explicitly adding score: 'music' to the query makes it answer even though the score name did not change.
- evidence: read
- severity: medium
- size: line
- cause: query documentation describes score filtering but omits owner filtering
- confidence: sure

## Numeric placements under an owner use the owner's clock
- where: src/types/place.ts:57 (Placement)
- scenario: Start an owner at host time 1000 at rate 1 and cue its child with anchor: { start: 200 }. The child starts at host time 1200, although Placement describes 200 as a host timestamp.
- evidence: read
- severity: medium
- size: line
- cause: placement documentation omits the owned voice clock
- confidence: sure

## Hit offsets are bounded by the remapped pass
- where: src/types/place.ts:106 (Hit.at)
- scenario: Remap a 200 ms patch to a 100 ms pass and cue a hit at 150 ms. The hit is within the documented patch-duration bound, but cueing throws because validation uses the remapped pass length.
- evidence: read
- severity: low
- size: line
- cause: hit range documentation uses source duration
- confidence: sure

## BookOptions rejects existing handlers that take events without returning a cancellation
- where: src/types/place.ts:162 (BookOptions.take)
- scenario: Define a handler separately as (item: Marked | BookedHit) => { queue.push(item); } and pass it as take. Its inferred return type is void, which is incompatible with Taken | undefined. The runtime already handles the absent result, so callers have to edit or wrap an ordinary scheduling handler just to use it.
- evidence: read
- severity: low
- size: line
- cause: callback return type requires undefined instead of allowing void
- confidence: sure

## Cue accepts both kind and arc fields in a single object
- where: src/types/show.ts:112 (Cue)
- scenario: Assign const cue = { kind: 'pulse', active: { kind: 'glow' } } and use it in a Show. The object is structurally assignable to KindCue, then play selects that branch and throws because active is an arc-only field.
- evidence: read
- severity: medium
- size: design
- cause: cue variants overlap structurally
- confidence: sure

## ArcCue accepts a cue with no parts
- where: src/types/show.ts:97 (ArcCue)
- scenario: Construct a typed show with cues: [{ name: 'pause', hold: 500 }]. The type accepts it with all three part fields omitted, then play throws that the cue names no kind and no enter, active or exit.
- evidence: read
- severity: medium
- size: design
- cause: all required alternatives are optional
- confidence: sure

## ShowHandle hides release on the handles returned for arcs
- where: src/types/show.ts:167 (ShowHandle.cues)
- scenario: Play a show with one open arc, then call handle.cues[0][0].release() to finish its hold. The underlying handle supports release, but the returned Handle type exposes no release or discriminator, so callers have to supply a cast.
- evidence: read
- severity: medium
- size: design
- cause: show handle erases the arc handle type
- confidence: sure

## Json admits numbers that change on a JSON round trip
- where: src/types/show.ts:11 (Json)
- scenario: Pass Infinity as a cue parameter to represent an unbounded limit. The value satisfies Json and reaches the factory as Infinity when played directly, but serialization changes it to null and the same factory receives null after parsing.
- evidence: read
- severity: low
- size: line
- cause: number includes values JSON cannot preserve
- confidence: sure

## Files read

src/types/arc.ts
src/types/outline.ts
src/types/place.ts
src/types/show.ts

<!-- done: 12 findings, files read: 4 -->
