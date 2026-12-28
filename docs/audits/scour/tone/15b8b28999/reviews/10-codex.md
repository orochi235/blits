## A refused sound drop still unwires the node
- where: packages/tone/src/sound.ts:119 (Sound.drop)
- scenario: An application patch calls its sound's drop during a mix read. The bound drop correctly throws under the callback rule, but by then the sound is marked dropped, detached, and its parameters reset. After the read, retrying drop does nothing and the original bound voices survive.
- evidence: read
- severity: medium
- fix: packages/tone/src/sound.ts, src/engine/voice/bind.ts
- size: function
- cause: mutates audio state before the mix's read guard
- confidence: sure

## A second sound drop cannot cut voices restored by a seek
- where: packages/tone/src/sound.ts:120 (Sound.drop)
- scenario: Cue a long voice on a sound in a taped mix, drop the sound, seek back to before the drop, then drop it again to end the restored voice on the new branch. The early return skips the bound drop, which explicitly handles restored voices. The voice survives and continues contributing to mix reads.
- evidence: read
- severity: medium
- fix: packages/tone/src/sound.ts
- size: function
- cause: one-shot audio teardown also gates repeatable mix teardown
- confidence: sure

## The driver turns a gridded mix's held values into ramps
- where: packages/tone/src/drive.ts:267 (write)
- scenario: Give a mix an 80 ms grid and cue a linear detune sweep. On audio time 75 ms the mix still shows the 0 ms pose. The driver always supplies trace's sampling-grid option, bypassing its exact grid-step path. With the default driver grid it ramps between the 75 ms and 80 ms samples instead of holding until the 80 ms boundary.
- evidence: read
- severity: medium
- fix: packages/tone/src/drive.ts
- size: function
- cause: explicit sampling grid disables trace's held-cell path
- confidence: sure

## A delayed write while running backward uses the sync's old pose
- where: packages/tone/src/drive.ts:258 (write)
- scenario: In a mix with history and a detune sweep, sync while the mix is running at rate -1, then call write 10 ms later on the audio clock. The driver correctly schedules at the delayed audio time, but clamps the sampled mix time to the earlier sync's mix position, 10 ms farther along the sweep. The single point for reverse playback should be the pose at the actual write time.
- evidence: read
- severity: low
- fix: packages/tone/src/drive.ts
- size: function
- cause: forward-only lower bound reused for reverse playback
- confidence: sure

## A refused cancellation leaves the driver done and the booker active
- where: packages/tone/src/drive.ts:325 (cancel)
- scenario: A patch callback calls driver.cancel during a mix read. The driver's targets and seek listener are released and done is set before the booker's read guard throws. Outside the read, retrying cancel returns immediately, so subsequent syncs can still invoke take and previously booked notes can still play.
- evidence: read
- severity: medium
- fix: packages/tone/src/drive.ts
- size: function
- cause: commits teardown before the booker's read guard
- confidence: sure

## A numeric Tone parameter can be wired to a nonnumeric channel
- where: packages/tone/src/sound.ts:87 (wire)
- scenario: In a mix whose gain channel holds a stereo pair, wire a Tone.Gain with scheduled gain automation. The call typechecks. Wiring claims the scalar parameter and write cancels its automation even though trace cannot extract a scalar from the channel and the driver never schedules a replacement. A nonnumeric channel should not bind that parameter.
- evidence: read
- severity: medium
- fix: packages/tone/src/sound.ts, packages/tone/src/drive.ts
- size: design
- cause: automatic wiring checks the parameter's type alone
- confidence: sure

## A ramp to pause can force about a million projections in one write
- where: packages/tone/src/clock-window.ts:31 (mixGrid)
- scenario: Drive a custom patch with the default 150 ms lookahead and 5 ms grid, then ramp the mix from rate 1 to 0 over 50 ms. The final 5 ms of the window are entirely stationary, so last is zero and the grid becomes the moving span divided into 999,998 intervals. Trace projects the custom patch at nearly a million times per attached subject, although only the first 50 ms of audio need sampling.
- evidence: read
- severity: high
- fix: packages/tone/src/clock-window.ts, packages/tone/src/drive.ts
- size: function
- cause: estimates spacing at the stationary tail of a moving window
- confidence: sure

## Wiring silently skips non-enumerable kit channels
- where: packages/tone/src/sound.ts:85 (wire)
- scenario: Define a kit's detune channel as a non-enumerable own property, as the core channel tests do for opacity. The mix recognizes the channel and folds detune cues, but wire skips it because Object.keys only sees enumerable keys. The oscillator's detune never moves.
- evidence: read
- severity: low
- fix: packages/tone/src/sound.ts
- size: line
- cause: wiring and mix construction disagree on kit keys
- confidence: sure

## Fast sine modulation exceeds the advertised line-fit tolerance
- where: packages/tone/src/lines.ts:35 (lines)
- scenario: Drive a linear-unit parameter with a known sine bend at 4 kHz, for example 128 cycles over 32 ms rendered at 48 kHz. Subdivision stops when a piece reaches 3.90625 microseconds even around a crest, where linear interpolation can miss by about 0.0012 of peak amplitude. The promised tolerance is 0.0002 of peak amplitude for the full sine excursion.
- evidence: read
- severity: low
- fix: packages/tone/src/lines.ts
- size: function
- cause: fixed minimum segment duration overrides the fit check
- confidence: likely

## Files read

packages/tone/src/attempts.ts
packages/tone/src/channels.ts
packages/tone/src/clock-window.ts
packages/tone/src/drive.ts
packages/tone/src/held.ts
packages/tone/src/index.ts
packages/tone/src/lines.ts
packages/tone/src/sound.ts

<!-- done: 9 findings, files read: 8 -->
