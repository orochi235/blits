## An after callback can run after another callback unsubscribes it
- where: src/types/ticker.ts:61 (Ticker.after)
- scenario: Register a frame callback that tears down a view and invokes the unsubscribe for the view's later-registered paint callback. The frame snapshots the callbacks before dispatch, so the paint still runs against the torn-down view in that same frame. Unsubscribing should prevent a callback whose invocation has yet to begin.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/ticker.ts
- size: function
- cause: dispatch ignores removals from its snapshot
- confidence: sure

## The outside clock can still be ahead of a booking that the booker marks played
- where: src/types/place.ts:213 (BookOptions.clock)
- scenario: Sync the mix and an audio clock at 0 ms, then sync the mix at 100 ms while the audio clock reads 80 ms after a brief suspension. If a mark at host time 95 first enters the booker's list on that sync and late is at least 5 ms, the smoothed mapping puts the mark at audio time 94. The booker instead marks it played and takes it at 80 because it is late on the host clock. The documented outside-clock test would leave it bookable at 94. The late-take rule in the same interface gives the opposite answer.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/book.ts
- size: design
- cause: the playback contract and the host-lateness exception disagree
- confidence: sure

## A show's default duration still schedules an end for a motion that freezes after
- where: src/types/show.ts:146 (Show.duration)
- scenario: Give a show duration 100 and a movement cue freeze 'after' with no length or end. Its kind returns a 500 ms tween. The cue gets length 100 and an end at 100, while Show.duration says the cue gets that length and no end. KindCue.length already states the motion exception for an explicit length, but Show.duration drops it for the default length.
- evidence: read
- severity: low
- fix:
- size: line
- cause: default-duration documentation omits the motion exception
- confidence: sure

## Timing's aggregate playback stretch silently narrows to the requested subjects
- where: src/types/timing.ts:71 (Timing.plays)
- scenario: Cue a 400 ms patch for subjects 0 and 1 with stagger equal to subject times 100 ms. The full playback stretch is 0–500 ms. Calling timing with subjects [0] reports plays.to of 400. TimingOptions describes the filter as computing the requested subjects' times, and Timing.plays promises the first through last subject's playback without saying it only counts the requested subjects.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the aggregate timing documentation omits the subject filter
- confidence: sure

## An idle ungridded member prevents a transport ticker from sleeping between grid boundaries
- where: src/types/transport.ts:69 (Transport.next)
- scenario: Put an idle mix with no grid and a playing mix with its own 100 ms grid on one transport, then add the transport to a ticker. At an in-between timestamp, only the playing mix has another sample pending. The idle member still answers with the current timestamp through nextFrameAt, so the transport demands every frame and the ticker runs its after callbacks between grid samples. Adding the two mixes directly to the ticker filters out the inert one and allows the ticker to sleep.
- evidence: read
- severity: medium
- fix: src/engine/time/grid-set.ts
- size: function
- cause: transport deadline reduction includes inert members
- confidence: sure

## Files read

src/types/outline.ts
src/types/place.ts
src/types/show.ts
src/types/ticker.ts
src/types/timing.ts
src/types/transport.ts

<!-- done: 5 findings, files read: 6 -->
