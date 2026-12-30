## A derived input cannot become a steady weight after it reports
- where: src/engine/mix/signals/signals.ts:292 (input)
- scenario: Wrap a level in `input((s, set) => Math.min(0.8, slider(s, set)), [slider])`, use it to weight a voice frozen after its end, call the wrapper's `touch()`, then sync and probe. The touch marks and stamps the source only. The wrapper is neither reporting nor pure to `checkSteady`, so `mix.inert` stays false indefinitely, even though the wrapper is a documented input, has reported, and can only change with the slider. The same clamp built with the supplied combinators allows the loop to sleep.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: derived inputs are missing from the steady-weight dependency walk
- confidence: sure

## Reusing a dependency array changes which inputs an existing signal observes
- where: src/engine/mix/signals/signals.ts:215 (marked)
- scenario: Put a level A in a mutable dependency array, create a clamping `input` whose reader closes over A, then reuse the array by replacing A with level B and creating a second wrapper over B. The first reader still reads A, but the first wrapper's `touch()` now stamps B. A blend that already sampled the first wrapper this frame can therefore return its old selector after A is updated and the first wrapper is touched. Each input is meant to own its dependency metadata.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: dependency metadata aliases the caller's array
- confidence: sure

## A landed child can put the ticker to sleep while its owner rewinds toward the child's ramp
- where: src/engine/mix/signals/rests.ts:207 (runs)
- scenario: Play a 100 ms tween under an owner. After the tween lands, ramp the child from rate 1 to 0 over 200 ms of owner time. Let the owner advance beyond the ramp's end, set the owner's rate to -1, and sync a frame while the owner is still past that end. The child is landed, and both the child's current rate and ramp destination are 0, so the mix can report inert. Further frames would take the owner's clock back into the child's ramp and eventually back through the tween, changing the pose without another host call.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the direction forecast only considers the forward end of a ramp on a clock that can move backward
- confidence: likely

## Files read

src/engine/mix/signals/rests.ts
src/engine/mix/signals/signals.ts
src/engine/mix/signals/sleepers.ts

<!-- done: 3 findings, files read: 3 -->
