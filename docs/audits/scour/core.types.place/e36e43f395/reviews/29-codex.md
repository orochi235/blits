## A custom ticker frame timestamp is ignored when a clock is also supplied
- where: src/types/ticker.ts:43 (TickerOptions.raf)
- scenario: A host supplies a frame adapter that reports the render timestamp 100 and a same-origin `now` that reads 106 when the callback runs, as the option recommends for sleeping to grid boundaries. The mix syncs at 106 because `frame` reads `now()` again. The option says the mix syncs at the timestamp handed over by the adapter, so a host using the frame timestamp to align its mix with other animation can be a cell ahead when a grid boundary falls in that gap.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: the frame clock override is undocumented on raf
- confidence: sure

## Preparing by time can load from the store even while that time remains in memory
- where: src/types/transport.ts:81 (Transport.prepare)
- scenario: A transport with a history store is paused long enough to page earlier numbered frames, while newer frames still sit at the same mix time in memory. Calling `prepare(transport.now)` can still invoke the store and inherit its latency or failure. The option says preparing a retained time loads nothing. The paging implementation deliberately loads at a time shared with a paged frame, so the contract needs to disclose the exception for numeric requests too.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the documented paging exception covers only numbered requests
- confidence: sure

## A named show score never reaches its cues
- where: src/types/show.ts:182 (Kind)
- scenario: Play a show with a cue named `intro` and pass `{ score: 'scene' }` as the show owner spec. A voice on a second mix of the same transport anchors after `{ score: 'scene', name: 'intro' }`. It never sees the cue because `play` assigns the score only to the show owner. The cue, any layered boundary, and arc parts use the unnamed score, despite the documented shared score. A booker filtering on `scene` likewise omits the cue's hits.
- evidence: read
- severity: medium
- fix: src/show.ts
- size: function
- cause: score assigned to the show owner only
- confidence: sure

## A show leaves cue names on voices returned for arc pieces
- where: src/types/show.ts:36 (CueBase.name)
- scenario: Reuse a kind that returns a voice named `intro` in an arc's enter piece, and also give a separate cue the name `intro`. A tool grouping the show's marks by cue name receives marks from both the named cue and the arc piece. The contract reserves cue names for cues by taking them off kind-generated voices. `playKind` strips the collision, but `playArc` passes the factory's name through to the arc child.
- evidence: read
- severity: low
- fix: src/show.ts
- size: function
- cause: name collision handling runs only for kind cues
- confidence: sure

## Files read

src/types/outline.ts
src/types/place.ts
src/types/show.ts
src/types/ticker.ts
src/types/trace.ts
src/types/transport.ts

<!-- done: 4 findings, files read: 6 -->
