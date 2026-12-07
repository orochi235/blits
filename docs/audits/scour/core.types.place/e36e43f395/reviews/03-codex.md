## ArcSpec accepts an owner remap that arc always rejects
- where: src/types/arc.ts:46 (ArcSpec)
- scenario: Pass a valid owner clock remap to mix.arc along with an enter part. The call type-checks, then cueArc throws before creating the arc. The arc's public type should exclude remap just as it excludes freeze.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: ArcSpec inherits OwnerSpec.remap
- confidence: sure

## ArcVoice duration is documented using patch time even for remapped parts
- where: src/types/arc.ts:26 (ArcVoice.duration)
- scenario: A 100 ms one-pass enter patch remapped to 300 ms with no explicit duration holds the enter for 300 ms and moves the arc's in mark there. The documented default tells callers to expect 100 ms. The default uses the remapped pass length when present.
- evidence: read
- severity: low
- fix:
- size: line
- cause: duration documentation omits remapped pass length
- confidence: sure

## The role lane reason omits the motion that can cause it directly
- where: src/types/outline.ts:105 (OffLane)
- scenario: Cue a motion on a numeric channel in a role with no other members. After lane qualification it reports `why: 'role'` directly from unfit, while the public explanation points to another member that does not exist. The explanation should cover the motion member itself.
- evidence: read
- severity: low
- fix:
- size: line
- cause: role reason documents only propagation to peers
- confidence: sure

## An arc's in mark can fall after its enter part ends
- where: src/types/arc.ts:47 (ArcSpec.enter)
- scenario: Give an arc a 100 ms enter and an owner fade.in of 200 ms. An anchor to its in mark resolves at 200 ms with ordinary playback, although the enter hands off at 100 ms. The documented mark needs to account for the owner fade.
- evidence: read
- severity: low
- fix:
- size: line
- cause: enter documentation omits the owner fade floor
- confidence: sure

## An implicit-score query skips matching voices under a different owner
- where: src/types/place.ts:21 (Query)
- scenario: Put an intro under one owner and a title under another, both on score "main" in the same mix. The title's start anchor `{ after: { name: 'intro' } }` can wait indefinitely. The documented same-score lookup omits the sibling-only scope. Explicitly supplying `score: 'main'` widens the lookup even though the score itself is unchanged.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: query documentation omits the implicit owner scope
- confidence: sure

## Placement describes owned timestamps as host timestamps
- where: src/types/place.ts:56 (Placement)
- scenario: An owner starts at host time 1000 at rate 1. Its child with `anchor: { start: 1200 }` starts at host time 2200 rather than 1200. The documented host-clock rule needs to specify the owner's clock for owned voices.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: placement documentation omits the owner clock
- confidence: sure

## Hit.at uses the remapped pass length as an exclusive bound
- where: src/types/place.ts:106 (Hit.at)
- scenario: A 400 ms patch remapped to a 200 ms pass rejects a hit at 250 ms, which the documented patch-duration bound permits. A hit at exactly 200 ms is also rejected. checkPatch passes the remapped length to inPass, which tests a strict upper bound.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: hit documentation names the source duration and leaves the exclusive boundary implicit
- confidence: sure

## A moved booking can be canceled without being taken again at the same sync
- where: src/types/place.ts:154 (BookOptions.take)
- scenario: A mark is booked for host time 100 with an ahead window of 100 ms. Before the mark comes due, a rate change moves it to 300. At sync time 50 it falls outside the booking window and the old booking is canceled, but no new take happens until 300 enters the window. The callback contract promises another take at the same sync for a moved booking.
- evidence: read
- severity: low
- fix:
- size: line
- cause: rebooking documentation omits the lookahead window
- confidence: sure

## ShowHandle erases the release method of an arc cue's handle
- where: src/types/show.ts:167 (ShowHandle.cues)
- scenario: Play a show whose first cue has an open hold and an exit. The documented arc handle is returned in `show.cues[0]?.[0]`, but calling `release()` through that expression fails type-checking. A caller that knows the cue is an arc needs an assertion to use the advertised operation.
- evidence: read
- severity: medium
- fix: src/show.ts
- size: design
- cause: cue result arrays erase the handle type associated with each input cue
- confidence: sure

## The Cue union accepts a kind mixed with arc parts and also accepts empty arc cues
- where: src/types/show.ts:112 (Cue)
- scenario: A typed show can contain `{ kind: 'idle', exit: { kind: 'leave' } }` because the union includes both keys, or `{ name: 'idle' }` because all ArcCue fields are optional. play throws while checking either cue. The public shape should exclude mixed cues and require at least one part for an arc cue.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: overlapping union branches and no required arc part
- confidence: sure

## KindCue accepts an explicit end for a cue that freezes after
- where: src/types/show.ts:74 (KindCue.freeze)
- scenario: `{ kind: 'idle', freeze: 'after', end: 1000 }` is assignable to KindCue, but play throws before scheduling the show. A KindCue with `length` and `end` is likewise assignable and explicitly rejected. The timing fields should express the combinations play accepts.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: independent optional properties allow mutually exclusive timing options
- confidence: sure

## Show parameters can silently change value after a JSON round trip
- where: src/types/show.ts:11 (Json)
- scenario: A kind cue uses `params: { speed: Infinity }` to represent an unbounded speed, or obtains NaN from a numeric calculation. Both satisfy Json and reach the factory as numbers when played directly, but reach it as null after stringify and parse. The JSON contract should qualify which numeric values can round-trip or reject unsupported values.
- evidence: read
- severity: low
- fix:
- size: line
- cause: number includes non-finite values
- confidence: sure

## Files read

src/types/arc.ts
src/types/outline.ts
src/types/place.ts
src/types/show.ts

<!-- done: 12 findings, files read: 4 -->
