## Describing a valid placement with cyclic application metadata throws
- where: src/engine/mix/describe.ts:11 (copy)
- scenario: Pass a placement variable with a valid `start: 100` and an extra enumerable metadata field that points back to the placement. The variable is structurally a valid Placement and cue only reads its placement fields. Describe recurses through the metadata and throws a stack overflow instead of returning the placement data. An extra function field likewise survives the copy as a live reference in an outline intended to be transferable.
- evidence: read
- severity: medium
- fix: src/engine/mix/describe.ts
- size: function
- cause: unrestricted traversal of caller-owned fields
- confidence: sure

## Describing an inherited placement drops the start the voice uses
- where: src/engine/mix/describe.ts:11 (copy)
- scenario: Cue a voice with an anchor that is an instance of a class exposing `get start() { return 100; }` on its prototype. Cue reads the getter and schedules the voice at 100, while describe copies only own enumerable fields and reports an empty anchor instead of the timestamp.
- evidence: read
- severity: low
- fix: src/engine/mix/describe.ts
- size: function
- cause: enumerable-own copy differs from placement field lookup
- confidence: sure

## A dropped mix still accepts position mutations
- where: src/engine/mix/plot.ts:16 (plot), src/engine/mix/plot.ts:47 (place), src/engine/mix/plot.ts:66 (moved), src/engine/mix/plot.ts:77 (put)
- scenario: Plot a subject at the center of an around voice, then call `transport.drop(mix)` and `mix.put(subject, 100, 100)`. The call succeeds and overwrites the caller's position array even though the dropped mix is documented to take no more calls. Replotting, allocating a place and issuing a move notification also proceed after the drop.
- evidence: read
- severity: medium
- fix: src/engine/mix/plot.ts
- size: line
- cause: missing attachment checks on spatial mutators
- confidence: sure

## Replotting live objects accumulates obsolete finalizer registrations
- where: src/engine/mix/plot.ts:42 (plot)
- scenario: Keep a stable set of object subjects alive and repeatedly plot them as their membership or ordering is rebuilt. The existing Places instance resets its tokens and registers each object again without unregistering the previous tokens. Its FinalizationRegistry retains one held value per object per replot until the objects die, so bookkeeping grows even with a fixed live subject count.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/places.ts
- size: function
- cause: replacement discards tokens without unregistering them
- confidence: sure

## Placing a subject after the plotted list can give it an unwritten position
- where: src/engine/mix/plot.ts:50 (place)
- scenario: Plot one subject with a four-element Float64Array containing two positions, then place a second subject without calling put. The second subject gets index 1 and around reads the spare pair as its position immediately, even though the place contract says an index past the plotted list starts with no position. A zero-filled spare pair gives it full weight in a ball centered at the origin.
- evidence: read
- severity: low
- fix: src/engine/history/seek/places.ts
- size: function
- cause: spare position storage counts as an assigned position
- confidence: sure

## Files read

src/engine/mix/describe.ts
src/engine/mix/plot.ts

<!-- done: 5 findings, files read: 2 -->
