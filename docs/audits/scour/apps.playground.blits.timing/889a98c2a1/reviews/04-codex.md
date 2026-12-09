## A fitted clip draws the full pass even when it cues partway through
- where: apps/playground/src/blits/score.ts:81 (clipsOf)
- scenario: Put a 1000 ms one-pass keys voice with seek 250 under a forward span → the engine starts the child at 250 ms and fits its remaining 750 ms, but the score drops seek before building the clip. Its pass phase and loop stops represent a cue from zero, even if the engine's end mark clips the displayed bar. A pass edit also treats the drawn pass count as the authored loop count under a span.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: fitted children treated as if fitting clears their authored seek
- confidence: sure

## Grouping a motion voice into a span-owned blend can silence the entire blend
- where: apps/playground/src/blits/score.ts:234 (applyEdit)
- scenario: Use “Group with” on a top-level motion clip, targeting a member of a valid keys blend under a span → syncBlend copies the target's owner onto the motion voice. The edit passes the blend and cycle guards, but cueAll refuses the motion member under the span and then drops the existing blend members as well. The edit should preserve the playable blend when the new member cannot be cued there.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: regrouping validates shared fields without validating destination span membership
- confidence: sure

## Timing anchors cannot follow later announcements made from the Events panel
- where: apps/playground/src/blits/timingBuilder.ts:104 (Builder.source)
- scenario: Give a running voice an end anchor on “beat,” with an authored beat at 3000 ms. Use Events → announce now to say “beat” at 1000 ms before the voice fades. The engine's default last resolver selects the newly announced beat by announcement order, but the graph keeps reading the authored beat, so the edge still waits at the voice's actual anchored end. Explicit resolver queries also omit all newly announced candidates, including the first live announcement when there were no authored candidates.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/timingLive.ts
- size: design
- cause: announcement candidates fixed to the authored composition, with the fallback pinned to rank zero
- confidence: sure

## A next-resolved exit edge goes back to waiting after the exit happened
- where: apps/playground/src/blits/timingLive.ts:220 (lit)
- scenario: Give a long voice an end anchor with { of: { name: "beat", resolver: "next" }, mark: "start" } and one beat at 1000 ms. Blits starts the fade and commits the exit against that beat. On the next frame after 1000 ms, picked filters out the beat because its time is before live.host, and met marks the edge unmet even though the voice's end mark has passed. An exit already committed should keep the beat it used.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: completed exit dependencies re-resolved from the current frame
- confidence: sure

## A queue edge names out even when the next child starts at coast
- where: apps/playground/src/blits/timing.ts:163 (timingOf)
- scenario: Put a 1000 ms voice with freeze “after” before another child in a queue span, with no explicit exit anchor and no overlap. The next child starts at the first child's pass boundary while the first can still hold its final pose. The graph declares that the turn waits on out, which the first child need not have reached or even have scheduled when the second starts.
- evidence: read
- severity: low
- fix:
- size: function
- cause: queue edge uses a fade boundary as a proxy for the fitted pass boundary
- confidence: sure

## Instant spill is shown as a wait on the preceding span child
- where: apps/playground/src/blits/timing.ts:146 (timingOf)
- scenario: In a 500 ms strong queue span with instant spill, cue an unshortenable required child lasting 1000 ms followed by a weak child. When the required child still overruns the budget, the engine spills the weak child immediately, bypassing the queue. The Timing graph draws a “then” dependency from the required child to the weak child and can light it while the required child is still at its start.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/timingLive.ts
- size: design
- cause: graph treats authored queue order as an unconditional dependency regardless of the fit result
- confidence: sure

## Files read

apps/playground/src/blits/groups.ts
apps/playground/src/blits/markNode.ts
apps/playground/src/blits/score.ts
apps/playground/src/blits/timing.ts
apps/playground/src/blits/timingBuilder.ts
apps/playground/src/blits/timingLive.ts

<!-- done: 6 findings, files read: 6 -->
