## Replotting live object subjects accumulates obsolete finalizer registrations
- where: src/engine/mix/plot.ts:42 (plot)
- scenario: A host replots the same live object subjects whenever it replaces its positions buffer. Each call to `Places.set` discards the old tokens and registers the subjects again without unregistering the previous entries. The registry retains a held token per object per plot until collection, so memory grows with the number of plots even if the subject count stays fixed.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/places.ts
- size: line
- cause: registrations outlive the token table they belong to
- confidence: sure

## A subject placed past the plotted list inherits spare buffer data as its position
- where: src/engine/mix/plot.ts:42 (plot)
- scenario: Call `plot([a], new Float64Array([50, 50, 0, 0]))`, then `place(b)`. Index 1 was never plotted, but `Places.has` accepts it based on the buffer length and an `around` signal centered on the origin reads full weight for `b` before any `put`. The public `plot` contract says a newly placed index past the list has no position.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/places.ts
- size: function
- cause: buffer capacity treated as position validity
- confidence: sure

## Replotting can apply a cached finder hit to a different subject
- where: src/engine/mix/plot.ts:42 (plot)
- scenario: With lanes disabled, plot `[a, b]` and cue a finder that writes the index of `a`. Probe `a` to cache the hit at index 0. Replot `[b, a]` and probe again before the next sync. The indices have changed immediately, but `inBound` still uses this frame's previous index stamps, so the finder rejects `a` and accepts `b`. Those stamps applied to the old index table.
- evidence: read
- severity: medium
- fix: src/engine/mix/signals/bound.ts
- size: function
- cause: finder cache keyed by frame without the plot mapping
- confidence: sure

## Putting a new subject into a cell can leave it absent from bounded lane reads
- where: src/engine/mix/plot.ts:86 (put)
- scenario: In one dimension, plot two subjects at 0 with cell size 1 and let a bounded lane build the grid. Replot only the first subject with a two-number buffer and let the grid rebuild. Place the second subject and put it at 0. The grid retained the old `home[1]` value of 0 but its rebuilt order omitted index 1. `Grid.put` sees the matching cell and skips adding the subject to the grid or its strays. A bounded lane misses the placed subject even though the direct distance read sees it at the center.
- evidence: read
- severity: medium
- fix: src/values/geometry/grid.ts
- size: line
- cause: stale cell membership beyond the rebuilt grid's indexed range
- confidence: sure

## Describe drops placement fields supplied by prototype getters
- where: src/engine/mix/describe.ts:11 (copy)
- scenario: Cue a voice with an anchor made from an instance of `class Scheduled { get start() { return 500; } }`. Cue validation and scheduling read `anchor.start` as 500, but `describe().voices[0].anchor` is an empty object because `Object.entries` cannot see the getter. The outline should show the timestamp that actually places the voice.
- evidence: read
- severity: low
- fix: src/engine/mix/describe.ts
- size: function
- cause: property enumeration differs from placement field access
- confidence: sure

## Describe throws on unused cyclic placement metadata
- where: src/engine/mix/describe.ts:11 (copy)
- scenario: A host passes a reusable scheduler record `{ start: 500, scene }` as its placement, and `scene` refers back to the record. The placement is structurally valid and cues normally because the scheduler reads only the placement fields. `describe()` recursively follows the unrelated metadata until it throws a stack overflow, instead of reporting the placement.
- evidence: read
- severity: low
- fix: src/engine/mix/describe.ts
- size: function
- cause: recursive copy traverses fields outside the placement schema
- confidence: sure

## Files read

src/engine/mix/describe.ts
src/engine/mix/plot.ts

<!-- done: 6 findings, files read: 2 -->
