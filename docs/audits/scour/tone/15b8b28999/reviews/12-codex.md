## A refused sound drop still unwires and resets the node
- where: packages/tone/src/sound.ts:120 (Sound.drop)
- scenario: A cue's patch attempts to drop another wired sound on the same mix during a read. The binding rejects the mix edit, but by then the sound has marked itself dropped, released the wiring and reset its parameters. Its old voices survive, and a later host-side drop returns immediately. The refusal should preserve the wiring and allow the host to drop it after the read.
- evidence: read
- severity: medium
- fix: src/engine/voice/bind.ts
- size: function
- cause: read guard runs after audio teardown
- confidence: sure

## A sound cannot drop its restored voices after a seek
- where: packages/tone/src/sound.ts:120 (Sound.drop)
- scenario: Cue a voice on a wired sound, drop the sound, seek a taped mix back before the drop, then call sound.drop() again. The seek revives the voice and the second drop returns before the binding can cut it. The node can stay unwired while the explicit second drop ends the restored voices.
- evidence: read
- severity: medium
- fix: packages/tone/src/sound.ts
- size: line
- cause: one-shot guard also suppresses subject cleanup
- confidence: sure

## Cancellation refused inside a read leaves a live booker behind
- where: packages/tone/src/drive.ts:326 (Driver.cancel)
- scenario: A weight callback attempts to cancel the driver during a mix read. The driver marks itself done and clears its bindings before Book.cancel refuses the edit. Later syncs can still call take and already-booked items stay queued. Retrying cancel outside the read returns immediately, so the host cannot stop the booker.
- evidence: read
- severity: medium
- fix: packages/tone/src/drive.ts
- size: function
- cause: irreversible driver state change precedes booker read guard
- confidence: sure

## A failed driver creation leaves a seek listener registered
- where: packages/tone/src/drive.ts:145 (drive)
- scenario: Attempt drive(mix) during a patch read and catch the refusal. onSeek has already installed a listener when mix.book rejects the call. No driver is returned and the unsubscribe is lost. Repeating the attempt on the live mix retains a new listener each time.
- evidence: read
- severity: low
- fix: packages/tone/src/drive.ts
- size: line
- cause: listener registered before fallible setup
- confidence: sure

## A normal ramp to pause can schedule nearly a million points per write
- where: packages/tone/src/clock-window.ts:33 (mixGrid)
- scenario: With default 150 ms lookahead and 5 ms grid, ramp the mix from rate 1 to 0 over 100 ms while driving an ordinary custom patch such as a constant-returning patch with a weight callback. The final 5 ms of the window is already paused, so last is zero and the fallback demands about 999,998 samples across the 50 ms of mix progress. The sampled trace and the driver's automation loop do roughly a million operations for one frame instead of sampling the moving part and holding over the paused part.
- evidence: read
- severity: high
- fix: packages/tone/src/drive.ts
- size: function
- cause: grid derived from a stationary tail
- confidence: sure

## A mix's quantized clock plays as ramps between cells
- where: packages/tone/src/drive.ts:267 (Driver.write)
- scenario: Set the mix grid to 20 ms and cue a linear keys sweep. The mix holds its output through each 20 ms cell. The driver always supplies its own trace grid, disabling the trace's exact step path and scheduling a ramp across the two samples surrounding a cell boundary. The parameter should hold the old value until the boundary and step there.
- evidence: read
- severity: medium
- fix: packages/tone/src/drive.ts
- size: function
- cause: unconditional trace grid bypasses quantized step detection
- confidence: sure

## An overlapping write ramps into a newly cued jump
- where: packages/tone/src/drive.ts:294 (Driver.write)
- scenario: Write a native target's linear sweep from 0 to 1 over 100 ms. With the audio clock at 50 ms, sync, cue an immediate additive step of 1 and write again. The hold cuts the old ramp at 0.5, but the first new event is a ramp to 1.5 at the same timestamp because the previous write covered it. Replacing the held ramp endpoint changes the line leading into 50 ms. The old ramp should reach 0.5 and the new value should take effect as a step.
- evidence: read
- severity: medium
- fix: packages/tone/src/held.ts
- size: function
- cause: overlap alone decides whether the first point is a ramp
- confidence: sure

## A known easing can lose its entire local bend between line probes
- where: packages/tone/src/lines.ts:38 (lines)
- scenario: Cue a 40 ms keys transition with a smooth custom easing equal to linear except for a 1% bump between phases 0.30 and 0.45. The trace fit can observe that interval and retain it as a bend. The line writer checks five phases outside the bump and accepts the endpoint chord without subdividing. The result drops the bend and misses the stated 0.01% tolerance by two orders of magnitude.
- evidence: read
- severity: low
- fix: packages/tone/src/drive.ts
- size: design
- cause: fixed probes can miss a local excursion altogether
- confidence: likely

## Copying a loading Player loses the sample being loaded
- where: packages/tone/src/sound.ts:169 (remake)
- scenario: Wire a Tone.Player constructed with a URL and call sound.copy() before the source finishes loading. The loaded-buffer branch is skipped and the copy gets only node.get() and the context. Player keeps the pending load on its buffer and has no readable URL setting for get() to carry across, so the original becomes playable while the copy stays empty.
- evidence: read
- severity: low
- fix: packages/tone/src/sound.ts
- size: design
- cause: copy path has no representation of a pending load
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
