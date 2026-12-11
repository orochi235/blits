## Writing a new curve can replace the ramp that leads into it
- where: packages/tone/src/drive.ts:269 (drive.write)
- scenario: In an offline render, schedule a linear sweep, then seek the mix and call write at an audio time midway through a scheduled ramp. The hold truncates the old ramp at that audio time, and the first write schedules a new linear ramp endpoint at the same time with the post-seek value. On an AudioParam this can replace the truncated ramp endpoint and change the earlier sweep. The new value should step at the audio time of the seek while the old ramp plays unchanged up to that time.
- evidence: read
- severity: medium
- size: line
- cause: first point scheduled as a ramp after a hold
- confidence: sure

## The ramp fitter can flatten an entire sine modulation
- where: packages/tone/src/lines.ts:7 (lines)
- scenario: Cue a 40 ms blits sine wave with four cycles on a sum detune channel and write the full pass in one window on a steady clock. The trace can express the pass as one bend. Its endpoints and three quarter probes are all effectively zero, while the sine reaches full depth between them. The fitter accepts the segment immediately and the oscillator loses the modulation.
- evidence: read
- severity: medium
- fix: packages/tone/src/drive.ts, src/engine/trace/trace-plan.ts
- size: design
- cause: equally spaced fit probes alias periodic bends
- confidence: sure

## Decibel subdivision measures a sine's size at its zero crossings
- where: packages/tone/src/drive.ts:252 (drive.write)
- scenario: Cue a 100 ms one-cycle sine with 6 dB depth and zero phase on an oscillator's volume, then write its full pass with 100 ms of lookahead. The start, middle and end are all 0 dB apart from fitting roundoff, so the gain-space size is zero or roundoff-sized despite a 12 dB peak-to-peak swing. A zero size suppresses the interior ramps entirely, and a tiny size asks the fitter to subdivide toward machine precision. The tolerance should follow the actual excursion.
- evidence: read
- severity: medium
- size: function
- cause: tolerance scale ignores off-center peaks
- confidence: likely

## Copying a loaded Tone.Player produces an unloaded player
- where: packages/tone/src/sound.ts:130 (remake)
- scenario: Wire a Tone.Player constructed with a loaded AudioBuffer and call copy. Tone's Player.getDefaults omits the url constructor option and ToneWithContext.get only reads keys in the defaults. The new Player receives no buffer and cannot play the original sample, despite the copy contract for wired nodes.
- evidence: read
- severity: medium
- size: design
- cause: constructor data missing from get()
- confidence: sure

## A sound copy can land on the wrong audio context
- where: packages/tone/src/sound.ts:130 (remake)
- scenario: Construct an oscillator or PolySynth with an explicit Tone.Context, wire it to a driver reading that context's clock, and copy it while a different Tone context is global. ToneWithContext.get omits the context object, and the PolySynth branch also supplies no context. The copy defaults to the global context, so connecting it to the original context's graph fails.
- evidence: read
- severity: medium
- size: function
- cause: copied constructor options omit context
- confidence: sure

## Keeping a dropped Tone node alive also keeps its driver and mix alive
- where: packages/tone/src/sound.ts:37 (latest)
- scenario: Drop a wired sound, retain its node for reuse as the Sound.drop contract permits, and release all references to the sound, driver and mix. The module's latest WeakMap still has a live node key with the sound as a strong value. The sound's methods capture the host and its mix, so that whole graph survives as long as the host retains the node. The supersession check only needs an identity token.
- evidence: read
- severity: medium
- size: function
- cause: weak-key map retains a closure through its value
- confidence: sure

## Driver cancellation can erase a replacement sound's automation
- where: packages/tone/src/drive.ts:280 (drive.cancel)
- scenario: A booked note's cancel callback drops its old sound and hands the host-owned oscillator to an already synced replacement driver, which wires it and writes its new curve. The old driver cleared bound before running the callback, so drop can release the node and allow the new wiring. When the callback returns, the old driver's saved bindings still hold the same targets and cancel the replacement's newly scheduled curve. The old driver's teardown should leave the replacement's automation intact.
- evidence: read
- severity: low
- fix: packages/tone/src/sound.ts
- size: design
- cause: saved bindings outlive target ownership during callbacks
- confidence: sure

## Files read

packages/tone/src/channels.ts
packages/tone/src/drive.ts
packages/tone/src/held.ts
packages/tone/src/index.ts
packages/tone/src/lines.ts
packages/tone/src/sound.ts

<!-- done: 7 findings, files read: 6 -->
