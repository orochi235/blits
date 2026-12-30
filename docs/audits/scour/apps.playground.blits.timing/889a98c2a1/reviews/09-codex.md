## Timing keeps a second owner clock outside the mix
- where: apps/playground/src/blits/timingClock.ts:35 (noteClock)
- scenario: Change a group's rate in the Live controls and scrub with the debug panel. Timing integrates its own rate-write timeline to light dependencies. The mix already owns those controls and their history. CLAUDE.md requires demos to use the mix's clock and checkers to ask the engine for answers.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/player.ts, apps/playground/src/blits/timingLive.ts
- size: design
- cause: separate rate history and clock inversion
- confidence: sure

## An owner rate reversal can make a reachable offset appear unreachable
- where: apps/playground/src/blits/timingClock.ts:96 (rampShift)
- scenario: Use the Live controls to ramp a running owner from rate 1 to -1 over 1000 ms. From a mark 400 ms into the ramp, the local clock has advanced another 9.9 ms at ramp times 490 and 510. At or after ramp end, the search checks host distances 9.9, 19.8, 39.6, 79.2 and 158.4 from that mark, stepping over the entire interval between the crossings. It returns undefined and leaves the dependency dark after the offset has been crossed.
- evidence: read
- severity: medium
- size: design
- cause: inversion assumes monotonic owner readings
- confidence: sure

## Timing retains every increasing-time Live rate change for a handle
- where: apps/playground/src/blits/timingClock.ts:43 (noteClock)
- scenario: Keep a composition open and change a group's rate repeatedly while playing. Every write later than the previous one is retained for as long as the build lives, even after the mix lets go of older history. Each later write also copies the accumulated timeline, and an offset read integrates across it repeatedly.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/player.ts, apps/playground/src/blits/timingLive.ts
- size: design
- cause: unbounded per-handle rate timeline
- confidence: sure

## A ramp written to a pending owner is timed from the write instead of the owner's start
- where: apps/playground/src/blits/timingClock.ts:65 (reading)
- scenario: While a group scheduled to start at 1000 ms is pending, ramp it from rate 1 to 3 over 1000 ms using Live at time 0. Have a child wait on a sibling's start at group time 0 plus 300 ms inside an all join. Handle.ramp starts the ramp when the pending group opens. Timing integrates it from host time 0, so it lights the member at about 1100 ms, while the group actually reads 300 ms at about 1242 ms.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/player.ts
- size: design
- cause: pending clock writes use the host's current reading
- confidence: sure

## A Live owner seek leaves offsets on the old continuous clock
- where: apps/playground/src/blits/timingLive.ts:57 (shift)
- scenario: With an owner running at rate 1, an explicitly scored source marks an event at host 100 ms. Its child waits inside an all join for that event plus 500 owner ms. At host 200 ms use Live to seek the owner to elapsed 500 ms. The engine reads the historical event at owner time 100 and reaches the target reading 600 at host 300. Timing still adds 500 to host time 100 and leaves the join member dark until host 600.
- evidence: read
- severity: medium
- size: design
- cause: constant-rate conversion ignores owner seeks
- confidence: likely

## A name-only anchor displays the wrong announcement after a Live reannouncement
- where: apps/playground/src/blits/timingBuilder.ts:109 (Builder.source)
- scenario: Make a future voice wait in an all join on an unscored name such as beat, with a positive offset so it stays pending. Announce beat twice using Events → announce now before the voice starts. The engine's default last resolver uses the second announcement and pushes the answer later. The placeholder reads time-order rank 0 and lights the join member at the first announcement plus the offset. When beat was already authored in the composition, the graph likewise stays bound to that authored occurrence.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/timingLive.ts
- size: design
- cause: mark node fixes an occurrence before Live announcements
- confidence: sure

## Query nodes never consider marks made with Events → announce now
- where: apps/playground/src/blits/timingBuilder.ts:120 (Builder.source)
- scenario: Give a voice a start anchor `{ with: { name: "beat", resolver: "first" } }` with no authored beat, then use Events → announce now for beat. The engine hears the announcement and starts the voice. The graph's query node has an empty candidate list and its edge remains dark while the voice node shows playing.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/timingLive.ts
- size: design
- cause: query candidate list is limited to authored announcements
- confidence: sure

## Timing advertises instant spill for children that the fitter forbids spilling
- where: apps/playground/src/blits/timing.ts:161 (timingOf)
- scenario: Add a second, nested span to a budgeted queue whose spill mode is instant and whose priority is strong. With the default weak child hints, Timing labels the turn into that second span “may spill.” The fitter gives children that hold other voices canSkip=false, so instant spill cannot take that turn away. The same misleading label occurs for a backward-running voice.
- evidence: read
- severity: low
- size: function
- cause: spill classification omits fitter eligibility
- confidence: sure

## A spilled stagger turn lights before the predecessor reaches its share
- where: apps/playground/src/blits/timingLive.ts:271 (met)
- scenario: Use a 500 ms stagger budget with share 0.5. Give the first child a single 1000 ms pass at required priority and the second child weak priority, with instant spill. The second child is jumped at the start instead of waiting 500 ms for its turn. The dashed turn checks only that its start is at or after the first child's start, so it lights for the skipped dependency.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/timing.ts
- size: design
- cause: stagger turn compares only the two starts
- confidence: sure

## The README gives the wrong rule for lighting an offset into a join
- where: apps/playground/src/blits/timingLive.ts:267 (met)
- scenario: Follow the Timing documentation at apps/playground/README.md:347 with an all member that waits for beat plus 500 ms. At beat plus 200 ms, the README's rule says the member is met because its source mark has passed and the offset is ignored. The graph correctly keeps it dark for another 300 ms because answerAt applies the offset.
- evidence: read
- severity: low
- fix: apps/playground/README.md
- size: line
- cause: documentation predates offset-aware lighting
- confidence: sure

## Latest and earliest queries compare host timestamps while the transport runs backward
- where: apps/playground/src/blits/timingLive.ts:246 (picked)
- scenario: Play a transport backward after host time 700 ms. Two already-authored announcements on the same tag fall at host 800 and 1000 ms. The engine's latest resolver compares their mix readings and picks the one at host 800, where the mix reads higher. Timing compares host timestamps and picks 1000, leaving a latest query's edge into an all join dark at host 900 even though its answer has passed. Earliest uses the opposite comparison and has the same clock mismatch.
- evidence: read
- severity: medium
- size: function
- cause: host-order comparisons for mix-time resolvers
- confidence: sure

## Files read
apps/playground/src/blits/markNode.ts
apps/playground/src/blits/scoreLinks.ts
apps/playground/src/blits/timing.ts
apps/playground/src/blits/timingBuilder.ts
apps/playground/src/blits/timingClock.ts
apps/playground/src/blits/timingLive.ts

<!-- done: 11 findings, files read: 6 -->
