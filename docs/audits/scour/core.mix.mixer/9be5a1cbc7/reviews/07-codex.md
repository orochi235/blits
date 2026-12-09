## Touch wakes listeners before its change is recorded on the tape
- where: src/engine/mix/mixer.ts:825 (Mixer.touch)
- scenario: With a tape, sync and probe at 100 ms. Register an `onWake` listener that immediately syncs at 116 ms and probes. Update a patch's external input and call `touch` while the clock is at 100 ms. The listener runs inside `touch` and advances the clock before `record` stamps the entry, so the tape places the host call in the 116 ms frame.
- evidence: read
- severity: medium
- size: function
- cause: wake dispatched before tape write
- confidence: sure

## Touching a previously probed subject can run a new voice's target before the next probe
- where: src/engine/mix/touch.ts:25 (touch)
- scenario: Probe a subject, cue a voice whose `target` looks up the subject in a host table, then call `touch(subject)`. The cue made the chain stale, so touch relinks it and calls the new target immediately. If the host fills in the table before the first probe of that voice, the probe uses the earlier, cached reach decision. The documented first probe should be what first meets that subject.
- evidence: read
- severity: medium
- size: function
- cause: delta invalidation eagerly relinks the subject
- confidence: sure

## Reading inert on a dropped mix can subscribe it to wake notifications again
- where: src/engine/mix/mixer.ts:778 (Mixer.inert)
- scenario: Freeze a voice with a `level` weight, sync it to rest, and drop the mix from its transport. A host still holding the mix can read `inert`, which registers the dropped mix with the level again. Changing the level can fire that mix's wake listeners and wake the former transport, even though the dropped mix receives no more syncs.
- evidence: read
- severity: low
- size: line
- cause: sleep registration ignores dropped state
- confidence: sure

## A blend can leave its first voice playing when a later member fails axis validation
- where: src/engine/mix/mixer.ts:626 (Mixer.blend)
- scenario: Blend a patch writing a two-axis vector channel with a second patch that writes only opacity. Give the blend `axes` with two valid weights for the vector. Both patches pass the blend's preliminary checks, then the first voice enters the mix and the second throws because it does not write the vector channel. Catching the error leaves the first voice playing, despite the blend's all-or-none validation.
- evidence: read
- severity: medium
- fix: src/engine/fold/vec/axes.ts, src/engine/voice/cue.ts
- size: function
- cause: blend preflight misses constructor validation
- confidence: sure

## A dropped mix's timestamp keeps advancing with its former transport
- where: src/engine/mix/mixer.ts:569 (Mixer.timestamp)
- scenario: Sync a shared transport at 100 ms, drop one mix, and sync the transport again at 200 ms. The dropped mix's `timestamp` reports 200, even though it was last synced at 100. This also disagrees with the dropped mix's own `when` for its drop time, which returns 100.
- evidence: read
- severity: low
- size: line
- cause: timestamp getter ignores captured drop timestamp
- confidence: sure

## A subject-only touch can rewrite the recorded host values for other subjects
- where: src/engine/mix/touch.ts:13 (touch)
- scenario: With `history.inputs`, use a stateless patch that declares and returns `host.x`. Probe two subjects while `x` is 1, then set it to 2 and touch and probe only the first subject. The first now reads 2 and the second still reads 1 in the live frame. After syncing forward, projecting back recomputes both subjects against the overwritten mix-wide host snapshot and gives the second subject 2.
- evidence: read
- severity: medium
- fix: src/engine/history/history.ts, src/engine/history/tape/project.ts
- size: design
- cause: frame-wide host snapshot for subject-local invalidation
- confidence: sure

## Files read

src/engine/mix/mixer.ts
src/engine/mix/touch.ts

<!-- done: 6 findings, files read: 2 -->
