## A child cued on a paused owner counts stateful time before its cue
- where: src/engine/time/origin.ts:208 (origin)
- scenario: Run an owner from mix time 0 to local 100, pause it, and cue a default-start child with a stateful patch and stepMs 10 at mix time 200 while the owner is still paused. Probe immediately. The child's zero maps to local 100 and the historical inverse returns mix time 100. Its fixed-step grid runs ten steps from before the cue, even though the child starts at 200. The same module's startedAt already distinguishes these times for the fade.
- evidence: read
- severity: medium
- fix: src/engine/voice/records/held.ts
- size: function
- cause: plateau origin omits cue time
- confidence: sure

## Marks under two owners use the wrong edge of a remap plateau when the outer owner reverses
- where: src/engine/time/owner.ts:84 (mixTime)
- scenario: Nest a unit-rate owner under an outer owner, with both starting at 0. Remap the inner owner's child time to hold at 100 from inner elapsed 100 through 300, as in the plateau tests in test/engine/time/owner.test.ts. Cue a child with start 100. At mix time 400 reverse only the outer owner. The inner owner's elapsed now runs backward in mix time. Its child's start is first reached at mix time 500, at the far edge of the plateau, but the inverse uses only inner.backs, chooses inner elapsed 100 and reports mix time 700.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: remap inversion ignores ancestor direction
- confidence: sure

## Historical reads extrapolate the newest owned clock past the oldest retained clock
- where: src/engine/time/origin.ts:303 (clockAt)
- scenario: Change a nested span's rate repeatedly while its owner runs forward, until the owned clock chain drops its oldest entries. Read the span historically at a time when its owner was already running but its local time is earlier than the earliest surviving anchor, as a backdated child fade can do. clockAt finds no matching earlier clock and can exhaust the bounded Past list too, so it uses today's rate and anchor. Rewinding the owner to that same local time with unfit uses the oldest surviving owned clock, which is the explicit fallback in replacing. A historical refit can consequently compute a different remaining budget for the same local time.
- evidence: read
- severity: low
- fix:
- size: function
- cause: historical lookup lacks oldest-clock fallback
- confidence: sure

## A frozen child misses an end crossing on a clock its owner has rewound over
- where: src/engine/time/origin.ts:220 (endOrigin)
- scenario: Cue a stateful 100 ms child with freeze after, seek 250, and rate -1 under a unit-rate owner. At mix time and owner time 100 set the child's rate to -2, then probe at mix time 150, when the child reads 50. Reverse the owner there and next probe at 210. Going backward along the owner's clock, the child crosses elapsed 100 at owner time 125 and mix time 175. By the probe unfit has restored the child's first clock and moved the -2 clock to later. endOrigin uses the search that ignores later, so it misses 175 and the frozen state loses the final 25 ms of stepping.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: forward end search ignores displaced owned clocks
- confidence: sure

## A child cued at the entrance to a backward plateau stays pending for a frame
- where: src/engine/time/owner.ts:252 (heading)
- scenario: Use the remap from the backward plateau test in test/engine/time/owner.test.ts, with child time flat at 100 from owner elapsed 100 through 300 and increasing above 300. Run the owner backward to exactly 300, then cue a child at local 100 and probe before another sync. The owner is entering the plateau and will keep reading the child's start, so startsOn should allow the cue to start immediately. The centered speed sample measures the rising side that the owner just left, so heading reports backward and leaves the child pending until the next sync within the plateau.
- evidence: read
- severity: low
- fix: src/values/motion/easing/remap.ts
- size: function
- cause: centered slope includes the departed side
- confidence: sure

## Files read

src/engine/time/origin.ts
src/engine/time/owner.ts
src/engine/time/span-clock.ts

<!-- done: 5 findings, files read: 3 -->
