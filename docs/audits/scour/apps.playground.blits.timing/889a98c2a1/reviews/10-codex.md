## Timing extrapolates past rate writes after the mix has sought back
- where: apps/playground/src/blits/timingClock.ts:57 (reading)
- scenario: In Live, change an owner's rate from 1 to 2 at mix time 1000, then scrub back to 500. A child anchor whose reference and offset extend past mix time 1000 is evaluated with the rate-2 segment still in the WeakMap, even when the restored engine clock projects forward with rate 1.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/player.ts, apps/playground/src/blits/timingLive.ts
- size: design
- cause: rate log is independent of tape restoration
- confidence: likely

## A scheduled mark hides a later live announcement from Timing
- where: apps/playground/src/blits/timingBuilder.ts:108 (Builder.source)
- scenario: Schedule beat at 1000 ms and place a voice with beat. At 200 ms use Events' announce now to announce beat. The default last resolver can start the voice at the new announcement, but Timing stays attached to the authored 1000 ms announcement and shows the edge waiting. The same omission occurs for an explicit last query because its candidate array includes only authored announcements.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/timingLive.ts
- size: design
- cause: announced candidates come from the composition instead of the live mix
- confidence: sure

## Score draws an optional dependency on a voice the default resolver cannot pick
- where: apps/playground/src/blits/scoreLinks.ts:90 (joinedLinks)
- scenario: Tag two successful voices lead and use an after anchor with { tag: 'lead' } on a third voice. Score draws optional links from both tagged voices even though both have been cued and the default last resolver waits only for the later cue. If that cue is still pending, the earlier cue cannot unblock the follower.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/timingBuilder.ts
- size: function
- cause: query candidates are flattened as interchangeable alternatives
- confidence: sure

## A queue turn can stay dark when a child fades before its last pass
- where: apps/playground/src/blits/timing.ts:160 (timingOf)
- scenario: In a queue span, give a 1000 ms first child an out anchor at 300 ms and a 200 ms fade, followed by an ordinary finite child. The queue edge waits on the first child's coast, but the engine explicitly supplies no coast for a voice cut before its pass ends. The follower gets a start from the span fit while the turn edge can never light.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/timingLive.ts
- size: design
- cause: an optional playback mark stands in for the fit boundary
- confidence: sure

## Timing says an owned group may spill even when the fit protects it
- where: apps/playground/src/blits/timing.ts:161 (timingOf)
- scenario: Put a weak nested span after another child in a strong queue span with a duration and instant spill. Timing labels the turn may spill. The fitter excludes children that own other voices from skipping, so that nested span cannot take the advertised spill path. The same predicate in Timing misses the fitter's exclusion for children running backward.
- evidence: read
- severity: low
- fix:
- size: function
- cause: spill label checks priority without skip eligibility
- confidence: sure

## A stagger turn can light for a child that bypassed its predecessor
- where: apps/playground/src/blits/timingLive.ts:271 (lit)
- scenario: In a stagger span with share 0.5 and a tight budget, put a required first child and a weak second child at rank order with no floors. Instant spill can jump the second child at the span start, at the same time as the first child starts. Timing marks the 50%-in edge met as soon as both starts exist because it compares only their start timestamps.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/timing.ts
- size: design
- cause: comparing starts discards both the share and the fit outcome
- confidence: sure

## Timing can miss a reachable offset on a reversing owner ramp
- where: apps/playground/src/blits/timingClock.ts:98 (rampShift)
- scenario: Ramp a plain owner from +1 to −1 over 1000 ms using Live. After it settles at −1, ask Timing to shift a source mark from 100 ms into the ramp by +159.9 owner ms. The target is reached between 490 and 510 ms into the ramp. The search checks 259.9 ms, 419.8 ms, 739.6 ms and later, missing both crossings and returning an unknown time.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: exponential bracketing assumes owner readings are monotonic
- confidence: sure

## Two same-frame owner rate writes rewrite the rate before the frame
- where: apps/playground/src/blits/timingClock.ts:43 (noteClock)
- scenario: At 500 ms pause playback, change an owner from 1 to 2 in Live, then change it to 3 without advancing the frame. The second note removes the first and uses 2 as the incoming rate before 500 ms. When Timing moves a past reference through that part of the owner's clock, it computes a different offset from the engine, which ran at 1 before the frame.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: replacing an equal-time write loses the incoming rate
- confidence: sure

## A ramp starting at rate zero gets no lookahead for a before anchor
- where: apps/playground/src/blits/timingLive.ts:69 (liveOf)
- scenario: Hold an owner at rate zero, then ramp it forward using Live. Give a child a join member that waits on a sibling's projected mark 100 owner ms ahead with by −100. At the ramp's start the engine can place the answer at the current frame. Timing requests no lookahead because the instantaneous rate is zero, so it misses the mark the running ramp will reach and leaves the edge dark.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: zero instantaneous rate suppresses a reachable ramp horizon
- confidence: sure

## Offsets across an owner's Live seek use a continuous clock
- where: apps/playground/src/blits/timingClock.ts:55 (reading)
- scenario: While an owner runs at rate 1, seek its handle 300 ms forward from Live. A child join member waiting on an external scored mark from before the seek with a positive owner-ms offset can reach that offset at the seek. Timing extends the current rate through the seek without the 300 ms advance, placing the member's answer later than the clock used by the engine.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/timingLive.ts
- size: design
- cause: clock reconstruction omits position changes
- confidence: sure

## Files read

apps/playground/src/blits/markNode.ts
apps/playground/src/blits/scoreLinks.ts
apps/playground/src/blits/timing.ts
apps/playground/src/blits/timingBuilder.ts
apps/playground/src/blits/timingClock.ts
apps/playground/src/blits/timingLive.ts

<!-- done: 10 findings, files read: 6 -->
