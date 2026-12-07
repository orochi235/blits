## A driver created after the first sync cancels automation at NaN
- where: packages/tone/src/drive.ts:174 (write)
- scenario: Sync a mix, then create a driver, attach a parameter and call write before the next sync. The mix already has a finite current time, but the new booker has never sampled its clock. Its at() returns NaN, and the driver passes NaN to cancelAndHoldAtTime instead of scheduling from the sync or waiting for its first valid clock mapping.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: mix and booker readiness conflated
- confidence: sure

## An explicitly undefined optional target throws on write
- where: packages/tone/src/drive.ts:156 (attach)
- scenario: Attach a target map like `{ gain: maybeGain }` when maybeGain is undefined. An optional target can be absent, but Object.entries retains the undefined entry and the next write calls cancelAndHoldAtTime on it. Omitting the property entirely works.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: undefined entries stored as targets
- confidence: sure

## A throwing cancellation callback leaves the driver and booker partly attached
- where: packages/tone/src/drive.ts:239 (cancel)
- scenario: A future hit's user-supplied cancel callback throws during driver.cancel(). The booker sets its canceled flag before calling it, then exits without unhooking itself or canceling later bookings. The driver exits before holding or releasing any bound targets. Retrying cancel skips the canceled booker's cleanup, leaving the other bookings and booker registration behind.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/book.ts
- size: function
- cause: teardown stops at a callback exception
- confidence: sure

## A hold can skip an exact automation point
- where: packages/tone/src/held.ts:20 (hold)
- scenario: Schedule breakpoints at 1 s and 1.000001 s, then hold exactly at the latter. The first breakpoint is within NEAR, so the loop selects it and removes the second despite the exact match. On a steep segment or a step this preserves the wrong value.
- evidence: read
- severity: low
- fix:
- size: function
- cause: first nearby point wins over exact match
- confidence: sure

## A rate ramp makes the audio sampling grid much coarser than requested
- where: packages/tone/src/drive.ts:188 (write)
- scenario: Start a 150 ms mix-rate ramp from 1 to 0.01 and write a 150 ms window with the default 5 ms grid for a function patch. The average-rate conversion spaces the source samples 2.525 mix ms apart. Near the slow end, the last two source samples are about 26 audio ms apart. The later subdivision interpolates those samples, so it cannot recover a change in the patch that occurred between them. The documented 5 ms spacing is on the audio clock.
- evidence: read
- severity: medium
- fix: src/engine/trace/trace.ts, src/types/trace.ts
- size: design
- cause: uniform mix grid scaled by average rate
- confidence: sure

## A numeric channel ramps across a stretch where it has no value
- where: packages/tone/src/drive.ts:202 (write)
- scenario: Drive a parameter from a numeric `last()` channel with one voice supplying 100 until mix time 30 ms, no writer until 70 ms, then another voice supplying 200. The trace reports NaN for the gap. Skipping those samples and resuming with a linear ramp causes the parameter to start moving before the second voice begins. With no value to apply during the gap, it should hold 100 and apply 200 when the channel has a value again.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: numeric runs bridged across missing samples
- confidence: sure

## Tag and score filters leave unselected voices audible through parameter automation
- where: packages/tone/src/drive.ts:187 (write)
- scenario: Use `tag: 'drums'` or `score: 'drums'` on a driver whose mix also has an unselected voice changing the attached gain. The filter suppresses the unselected voice's bookings, but the trace still includes its contribution and writes the gain change. The option descriptions promise to play only the selected voices.
- evidence: read
- severity: low
- fix: packages/tone/README.md
- size: line
- cause: booking filters documented as voice filters
- confidence: sure

## Sound factories allocate nodes before rejecting a missing kit or cancelled driver
- where: packages/tone/src/drive.ts:147 (synth, polySynth, oscillator, noise)
- scenario: Call `driver.synth()` on a driver configured for attach without a kit, or `driver.polySynth()` after cancellation. The Tone constructor runs first and wiring then throws. The caller gets no node to dispose, and the factory never disposes the resources it created. Both conditions can be checked before construction.
- evidence: read
- severity: medium
- fix: packages/tone/src/sound.ts
- size: function
- cause: allocation precedes wiring validation
- confidence: sure

## Copying a PolySynth subclass returns a base PolySynth
- where: packages/tone/src/sound.ts:96 (remake)
- scenario: Wire an instance of a PolySynth subclass with a public method, then call that method on `sound.copy().node`. The copy is typed as the subclass and promised to have the same class, but remake constructs PolySynth directly. The subclass method is absent and the call throws.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: PolySynth copy hardcodes the base constructor
- confidence: sure

## Files read

packages/tone/src/channels.ts
packages/tone/src/drive.ts
packages/tone/src/held.ts
packages/tone/src/index.ts
packages/tone/src/lines.ts
packages/tone/src/sound.ts

<!-- done: 9 findings, files read: 6 -->
