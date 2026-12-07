## Wiring an earlier announcement can anchor to a later one
- where: apps/playground/src/blits/wire.ts:113 (wired)
- scenario: Display two announcements named "beat" on the same score at 100 and 300 ms. Drag the first announcement to another voice's start port. The edit drops the occurrence encoded in the source node and creates a default last query, so the voice starts at 300 ms instead of 100 ms. The drag should preserve the selected source or be rejected if the query cannot identify it.
- evidence: read
- severity: medium
- size: function
- cause: announcement occurrence discarded
- confidence: sure

## Wiring an announcement can silently select a same-named voice
- where: apps/playground/src/blits/wire.ts:79 (placed)
- scenario: Announce "beat" at 100 ms and cue an unowned voice named "beat" on the same score at 300 ms. Drag the announcement to a different voice's start. The generated name query matches both and picks the later-cued voice, so it starts at 300 ms. A drag should preserve the selected announcement or reject the ambiguous connection.
- evidence: read
- severity: medium
- size: function
- cause: mark query shares the voice-name namespace
- confidence: sure

## A same-named announcement on a different score cannot be wired
- where: apps/playground/src/blits/wire.ts:76 (placed)
- scenario: Drag the only announcement "beat" on score "music" to the start of a voice named "beat" on score "visual". The name equality check rejects the connection even though an explicit score query can select the announcement without matching the destination voice.
- evidence: read
- severity: medium
- size: line
- cause: self-reference check ignores source type and score
- confidence: sure

## Timing joins add local offsets directly to host timestamps
- where: apps/playground/src/blits/timingLive.ts:98 (lit)
- scenario: Put a voice inside an owner running at rate 2 and give it a nested join that includes a sibling mark at host time 200 ms with a +100 ms offset. The engine applies that offset in the owner's time, yielding host time 250 ms at normal transport speed. The inner join's outgoing edge stays dim until 300 ms because the diagram adds 100 directly to the host timestamp.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/timing.ts, apps/playground/src/blits/timingBuilder.ts
- size: design
- cause: local offset applied on host clock
- confidence: sure

## A latest query in a timing join waits for candidates the engine already skips
- where: apps/playground/src/blits/timingLive.ts:116 (lit)
- scenario: Give a latest-by-tag query one candidate with a known start and another candidate whose start is still pending on an unannounced mark. Use the query in a join. Once the known start passes, the engine can answer with that start, but the query-to-join edge stays dim because the diagram requires a timestamp from every candidate.
- evidence: read
- severity: medium
- size: function
- cause: latest waits for unknown candidates
- confidence: sure

## Blend-wide cue errors leave other uncued members looking valid
- where: apps/playground/src/blits/cueGroups.ts:219 (cueMembers)
- scenario: Give a two-member blend a syntax error in its shared signal. Neither member cues, but only the first member receives a field error. The other member is still eligible as a candidate in timing diagrams that filter by faulted IDs. A rejected blend should mark every omitted member as faulted, as cueMembers already does when a member's own spec fails.
- evidence: read
- severity: medium
- size: function
- cause: shared failures attributed only to lead
- confidence: sure

## A voice ID can overwrite a span fit step's fault counter
- where: apps/playground/src/blits/cueGroups.ts:188 (keep)
- scenario: Load a span with ID "intro" and a code fit step at index 0, followed by a voice with ID "intro span.fit.0". The voice's aggregate fault entry replaces the step counter under the same key. The fit editor then shows the voice's faults or hides faults the fit step raised.
- evidence: read
- severity: low
- fix: apps/playground/src/app/FitSteps.tsx
- size: design
- cause: synthetic and user IDs share one key space
- confidence: sure

## Wiring rejects a valid connection through an any fallback
- where: apps/playground/src/blits/wire.ts:87 (placed)
- scenario: Give voice A a start anchor of any of B's start or an announced beat, then drag A's start to B's start. The engine permits the dependency because A can start on the beat and release B. The edit's cycle check treats every any branch as mandatory and refuses the wire.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/anchor.ts
- size: function
- cause: any branches treated as unconditional dependencies
- confidence: sure

## A live next query can light the previous beat while waiting for the next one
- where: apps/playground/src/blits/timingLive.ts:125 (lit)
- scenario: Start a long voice at 0 ms, announce beats at 100 and 300 ms, and give its end an outer join with a next-beat member offset by +1000 ms. At host time 150 ms the engine reevaluates the still-open end against the next beat at 300 ms. The query-to-join edge is already lit from the 100 ms beat because the graph searches from the voice's start.
- evidence: read
- severity: medium
- size: function
- cause: active next query uses start as cutoff
- confidence: sure

## A nested any join lights before its answer is settled
- where: apps/playground/src/blits/timingLive.ts:102 (lit)
- scenario: Put an any join inside an outer join. Give the any join a branch on a beat at 100 ms and a branch 500 ms before the start of a voice that still has no start time. At 100 ms the engine keeps waiting because the unresolved branch could still answer earlier. The edge from the inner join to the outer join already lights from the known beat.
- evidence: read
- severity: medium
- size: function
- cause: unknown branch lead ignored
- confidence: sure

## Importing a large fit pipeline can throw during composition compilation
- where: apps/playground/src/blits/fit.ts:23 (fitOf)
- scenario: Import a valid composition JSON file with one span and a generated fit array of 250,000 condense steps. The loader accepts the unbounded array, but spreading all compiled fits into one call can exceed the JavaScript engine's argument limit. This runs before cueAll's cue error handler, so the compilation throws instead of reporting a span error or evaluating the pipeline.
- evidence: read
- severity: low
- size: function
- cause: unbounded argument spread
- confidence: likely

## Files read

apps/playground/src/blits/blend.ts
apps/playground/src/blits/cueGroups.ts
apps/playground/src/blits/fit.ts
apps/playground/src/blits/markNode.ts
apps/playground/src/blits/same.ts
apps/playground/src/blits/timingLive.ts
apps/playground/src/blits/wire.ts

<!-- done: 11 findings, files read: 7 -->
