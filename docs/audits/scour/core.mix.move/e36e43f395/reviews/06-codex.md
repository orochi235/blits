## A child loses the incoming half of its rate ramp when its owner rewinds
- where: src/engine/mix/move.ts:468 (turn)
- scenario: While an owner runs forward, ramp a long-running child from rate 1 to -1 over 200 ms and sync the owner's clock past the turn at local 100 ms. Seek the owner back to local 50 ms. The child's rewritten ramp returns its peak elapsed value (50 ms after its starting position) and rate 0 throughout the time before the turn. At local 50 ms the original ramp reads 37.5 ms after its starting position and rate 0.5. An owner scrub therefore shows the wrong child pose for the incoming half of the ramp.
- evidence: read
- severity: medium
- fix: src/engine/time/origin.ts, src/engine/voice/voice.ts
- size: design
- cause: the turn replaces the active clock without restoring its incoming segment on owner rewind
- confidence: sure

## A skipped frame can lose the completion of a voice that freezes
- where: src/engine/mix/move.ts:241 (visitOne)
- scenario: Start a 100 ms voice with freeze 'after', sync to elapsed 80, then ramp from 1 to -1 over 120 ms. The clock reaches elapsed 110 at the turn and returns to 80 at the end of the ramp. An intermediate sync at the turn resolves played true; a single sync at the end of the ramp leaves played pending despite the same completed pass. The pre-turn exit check excludes freezing voices and the remaining check only sees the final clock position and direction.
- evidence: read
- severity: medium
- fix: src/engine/mix/turn-exit.ts
- size: function
- cause: a pass boundary crossed before a turn is considered only for nonfreezing exits
- confidence: sure

## Announced marks expire before a booker with unlimited lateness can take them
- where: src/engine/mix/move.ts:66 (moveTo)
- scenario: On a mix without history, use the documented late: Infinity option with ahead 20, sync at 0, announce a mark for host time 100, and next sync at 150. With this booker alone, bookedFrom returns the current mix time, so the move removes the mark before the transport calls the booker. The booker should take the mark once with lateBy 50.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/announce.ts, src/engine/time/transport/transport.ts
- size: function
- cause: announcement retention ignores bookers with unlimited lateness
- confidence: sure

## Position updates can refill lanes while keeping a stale spatial bound
- where: src/engine/mix/plot.ts:68 (moved)
- scenario: Plot a subject at x=0, cue a voice weighted by mix.around with a ball centered at x=0 and radius 2, and probe it. Move both the subject's plotted x and the ball's x to 10, call moved, and probe again without syncing. The position changes, but the cached bound still uses the old center because moved leaves the frame stamp unchanged. The voice can be excluded before around reads its live inputs, even though the subject is still at the center. The put path likewise refills without invalidating the bound snapshot.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: spatial mutation leaves frame-keyed bound caches current
- confidence: sure

## An anchor on a mark announced before the first sync starts one sync late
- where: src/engine/mix/move.ts:63 (moveTo)
- scenario: On a fresh mix, call announce('go') without an explicit timestamp, cue a voice with anchor.start set to { with: 'go' }, then sync at 0. Placement sees the announcement's unset timestamp and leaves the voice pending. The same move then stamps the announcement with time 0 but never repeats placement, so a probe in the first frame misses a voice whose start mark is already at that frame.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: anchor placement precedes stamping untimed announcements
- confidence: sure

## Registering a booker can leave a ticker asleep past its first booking
- where: src/engine/mix/hosts.ts:74 (book)
- scenario: Announce a future mark on an otherwise idle mix and let the ticker sync once and go to sleep. Register a booker whose lookahead includes the mark. Registration changes neither the mix's wake state nor its inert answer, so the ticker requests no frame and never delivers the mark unless unrelated activity wakes the mix. Future bookable marks need to keep the ticker running until the booker can see them.
- evidence: read
- severity: medium
- fix: src/engine/mix/mixer.ts, src/engine/time/transport/transport.ts
- size: design
- cause: booker registration and outstanding bookings do not participate in ticker liveness
- confidence: sure

## Files read

src/engine/mix/hosts.ts
src/engine/mix/move.ts
src/engine/mix/plot.ts

<!-- done: 6 findings, files read: 3 -->
