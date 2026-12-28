## A rate ramp ending in a pause can trigger nearly a million projections in one audio write
- where: packages/tone/src/clock-window.ts:33 (mixGrid)
- scenario: Ramp the mix from rate 1 to 0 over 100 ms with the default 150 ms lookahead and a custom numeric patch. The last 5 ms of the window are entirely paused, so their zero mix-time advance sets the trace spacing to the window's mix-time length divided by 999,998. One write can spend nearly a million reads on a 100 ms moving segment and miss the audio scheduling deadline.
- evidence: read
- severity: high
- fix: packages/tone/src/drive.ts
- size: function
- cause: stationary tail used to compute uniform sampling density
- confidence: sure

## Audio automation smears the steps of a gridded mix
- where: packages/tone/src/drive.ts:267 (write)
- scenario: Run a linear pitch sweep in a mix configured with the documented 1000/12 ms grid. The pose holds between grid boundaries, but the driver always passes its own grid to trace, disabling the exact step-run path. Pitch changes are written as ramps between sampled points and can land late if a boundary falls between those points.
- evidence: read
- severity: medium
- size: function
- cause: sampling override disables exact mix-grid edges
- confidence: sure

## A replayed sound drop leaves the restored voices playing
- where: packages/tone/src/sound.ts:120 (drop)
- scenario: In a mix with history, cue a long sound voice and record sound.drop() in Mix.call. Seek back before the drop, restoring the voice, then play through the call again. The outer dropped flag skips self.drop(), so the restored voice survives the replay. The core binding's own drop expressly checks for voices restored by a seek.
- evidence: read
- severity: medium
- size: line
- cause: unwire idempotence suppresses replayed voice teardown
- confidence: sure

## Wiring reserves parameters for vector channels that can never drive them
- where: packages/tone/src/sound.ts:87 (wire)
- scenario: Use a kit with a vector-valued gain channel and wire a Tone.Gain in that mix. The driver reserves its scalar gain Param despite the documented one-number requirement, blocking another driver's direct numeric attachment and resetting the parameter on drop. The trace always sees a nonnumeric pose value and writes no gain samples.
- evidence: read
- severity: medium
- size: function
- cause: wiring matches target type without checking channel shape
- confidence: sure

## Files read

packages/tone/src/attempts.ts
packages/tone/src/channels.ts
packages/tone/src/clock-window.ts
packages/tone/src/drive.ts
packages/tone/src/held.ts
packages/tone/src/index.ts
packages/tone/src/lines.ts
packages/tone/src/sound.ts

<!-- done: 4 findings, files read: 8 -->
