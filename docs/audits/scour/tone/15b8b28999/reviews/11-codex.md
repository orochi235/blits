## A sound drop refused during a read can still unwire the sound permanently

- where: packages/tone/src/sound.ts:119 (Sound.drop)
- scenario: A patch calls sound.drop() during projection. The companion marks itself dropped, unhooks and resets its node before bind().drop() refuses the in-read mutation. After the caller catches the error, sound.cue still accepts cues, and a later drop outside the read returns immediately without cutting those voices or dropping the subject.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: teardown begins before the mix's read guard
- confidence: sure

## Cancelling during a read leaves a live booker on a cancelled driver

- where: packages/tone/src/drive.ts:325 (cancel)
- scenario: A patch calls driver.cancel() during projection on a driver with a take callback. The driver marks itself done and detaches before booker.cancel() refuses inside the read. Subsequent syncs can still invoke take, and a retry outside the read returns immediately, leaving the booker registered.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: driver is closed before the booker's read guard
- confidence: sure

## A second sound drop cannot cut voices resurrected by a seek

- where: packages/tone/src/sound.ts:120 (Sound.drop)
- scenario: Cue a sound on a history mix, drop it, then seek to before the drop. The tape brings its voices back as documented. Calling drop() again leaves those voices and the subject present because the wrapper returns before bind().drop(), whose own teardown explicitly handles this case.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: wrapper treats host unwiring and mix voice teardown as one permanent flag
- confidence: sure

## A lookahead that extends past a ramp to zero can sample roughly a million points

- where: packages/tone/src/clock-window.ts:30 (mixGrid)
- scenario: Use an ordinary custom patch and the default 150 ms lookahead and 5 ms grid, then ramp the mix rate from 1 to 0 over 50 ms. The end of the window and the probe 5 ms before it both read the same mix time. The computed spacing falls to length / 999998, so trace.of evaluates the custom patch and the driver schedules roughly a million points in one write, even though the moving portion spans just 50 ms of audio. The grid should resolve the moving portion and hold after the clock stops.
- evidence: read
- severity: high
- fix: packages/tone/src/drive.ts
- size: function
- cause: samples the slow edge on the stationary tail instead of the end of motion
- confidence: sure

## Tone ramps through the steps of a gridded mix

- where: packages/tone/src/drive.ts:266 (write)
- scenario: Use the 100 ms quantized rising channel from test/engine/time/grid.test.ts with the default 5 ms Tone grid. The mix holds 0 until 100 ms, then steps to 100. The driver's explicit trace grid disables exact grid steps, so it schedules a ramp to 100 from its preceding sample at 95 ms and the audio starts rising before the mix changes.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: explicit sampling grid disables the engine's step trace
- confidence: sure

## A null-only channel can claim an audio target it can never drive

- where: packages/tone/src/drive.ts:32 (Targets)
- scenario: A pose with a channel typed only as undefined, the case documented for NumberChannel in docs/decisions.md, accepts an AudioParam for that channel in attach(). NonNullable<undefined> is never and passes the numeric check. Every trace value is nonnumeric so the driver holds the audio parameter without writing values, and another driver cannot attach it while the first binding exists. This channel should be excluded from Targets as it is from NumberChannel.
- evidence: read
- severity: low
- fix:
- size: design
- cause: numeric key filter treats never as a number
- confidence: sure

## Wiring skips a non-enumerable channel that the mix recognizes

- where: packages/tone/src/sound.ts:85 (wire)
- scenario: Declare a detune channel, then make it an own non-enumerable property with Object.defineProperty, as the core regression test in test/engine/fold/channels.test.ts does for opacity. The mix recognizes and folds detune, but wiring an oscillator with that kit silently leaves its detune parameter unwired because Object.keys omits the channel.
- evidence: read
- severity: low
- fix:
- size: line
- cause: wire enumerates fewer own kit names than the mix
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

<!-- done: 7 findings, files read: 8 -->
