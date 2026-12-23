## Removing a mix can trigger an extra ticker callback with only inert mixes left
- where: src/types/ticker.ts:61 (Ticker.after)
- scenario: Register a frame-driven mix first and an inert mix second. Run one frame, then remove the first mix before the already requested next frame. The boundary scan stopped at the first mix and never recorded the second mix's inert boundary. On the next frame the missing boundary counts as due, so after fires even though every remaining mix is inert and nothing woke the ticker.
- evidence: read
- severity: low
- fix: src/engine/time/transport/ticker.ts
- size: function
- cause: an unrecorded boundary counts as due even for an inert mix
- confidence: sure

## Cancel cannot retract a new booking scheduled at an outside clock that is still standing
- where: src/types/place.ts:257 (Booker.cancel)
- scenario: Sync at host time 0 with an outside clock reading 0 and a mark due at 0. Have take queue it for the outside scheduler and return a cancel callback. Before that scheduler advances, cancel the booker. The initial booking is flagged played at equality, so the cancel callback never runs even though the outside clock has not passed the booking. A booking taken ahead and canceled at that same equality is retracted by playedBy, which checks strict inequality.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/book.ts
- size: function
- cause: initial booking and cancellation apply different playback thresholds
- confidence: sure

## A mix loses its explicit grid if it joins a transport already using that grid
- where: src/types/transport.ts:63 (Transport.grid)
- scenario: Create a transport with grid 100 and join a mix with its own grid explicitly set to 100. Set the transport grid to 0. The mix becomes ungridded instead of falling back to its own 100 ms grid. Creating the mix with grid 100 before setting the transport to 100 preserves its own grid through the same transition.
- evidence: read
- severity: medium
- fix: src/engine/time/grid-set.ts
- size: line
- cause: matching constructor grid is validated but never recorded on the mix
- confidence: sure

## A show nested under a freezing owner still schedules its inherited-freeze cues to end
- where: src/types/show.ts:73 (KindCue.length)
- scenario: Create an owner with freeze after and play a show under it with the show owner's freeze unset. Give a non-motion kind cue length 100 and a patch that runs at least that long. The show owner and cue inherit the outer owner's after freeze, but playKind sees only the immediate show options and schedules an end at 100. Playing the same cue with the show owner's freeze set explicitly to after omits the scheduled end and holds the last frame.
- evidence: read
- severity: medium
- fix: src/show.ts
- size: function
- cause: show placement checks the immediate freeze option instead of effective inheritance
- confidence: likely

## An outline drops an explicit start when the voice anchors only its end
- where: src/types/outline.ts:65 (OutlineVoice.anchor)
- scenario: Cue a voice with start 200 and anchor { end: { after: 'tail' } }, then read describe to draw its planned placement. The outline carries the end anchor but drops the explicit start timestamp, so its placement data is identical to that of a voice with an implicit start and the same end anchor. The legal combination of an explicit start and a placed end needs both to describe the placement.
- evidence: read
- severity: low
- fix: src/engine/mix/describe.ts
- size: line
- cause: the outline copies only the anchor fields of a mixed placement
- confidence: sure

## The Stretch documentation sends callers to an API that returns individual timestamps
- where: src/types/timing.ts:19 (Stretch)
- scenario: A caller looking for a voice's from/to stretch follows the API reference to Mix.marks. That method returns Marked entries with one timestamp each. Mix.timing supplies the documented Stretch values through plays, shows, and subjects.
- evidence: read
- severity: low
- fix: src/types/timing.ts
- size: line
- cause: the type links to the mark listing instead of the timing query
- confidence: sure

## Files read

src/types/outline.ts
src/types/place.ts
src/types/show.ts
src/types/ticker.ts
src/types/timing.ts
src/types/transport.ts

<!-- done: 6 findings, files read: 6 -->
