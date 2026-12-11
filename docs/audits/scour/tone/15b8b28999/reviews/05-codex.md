## A decibel sine sweep can schedule millions of ramps in one write
- where: packages/tone/src/drive.ts:252 (write)
- scenario: Cue one 100 ms sine cycle with a 12 dB depth on a Tone decibel signal and write a 100 ms lookahead from its start. The beginning, midpoint and end of the wave are all at 0 dB. The trace's inside-edge reads leave only about 10⁻⁸ of gain variation at those three samples, so the subdivision tolerance is about 10⁻¹² even though gain peaks near 4. Fitting the curve at that tolerance takes millions of tiny ramps in one frame instead of fitting to 1/10,000 of the actual swing.
- evidence: read
- severity: high
- fix:
- size: function
- cause: gain scale ignores the bend's peaks
- confidence: sure

## Quarter-point fitting can erase a sine modulation completely
- where: packages/tone/src/lines.ts:28 (lines)
- scenario: On a linear-unit frequency target, sum a straight 220-to-440 Hz ramp and a 20 Hz depth sine wave with four cycles over the same 32 ms. With a 32 ms lookahead starting at the cue, the exact trace hands down one bent stretch. Every quarter sample is a full cycle from the start, so all three samples match the chord within tolerance and the driver schedules a straight sweep. Between those samples it misses the full 20 Hz modulation.
- evidence: read
- severity: medium
- fix: packages/tone/src/drive.ts
- size: design
- cause: fixed fit samples coincide with the wave's zero crossings
- confidence: sure

## Keeping a dropped Tone node alive also retains its old driver and mix
- where: packages/tone/src/sound.ts:121 (wire)
- scenario: Wire an oscillator, drop the sound, discard the sound and its driver, and keep using the oscillator directly in Tone, as the API allows. The live oscillator still keys a `latest` entry whose value is the sound. The sound's methods close over the host and retain the driver, mix, and any other subjects that driver still holds. The ownership check only needs an identity token that cannot retain those objects.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: latest-owner bookkeeping retains the whole sound
- confidence: sure

## A PolySynth copy can land in the wrong audio context
- where: packages/tone/src/sound.ts:134 (remake)
- scenario: Wire a PolySynth constructed with an explicit Tone context different from the global context, then copy it and connect the copy to the original context's bus. The reconstruction passes the voice class, polyphony, volume and voice settings but omits the synth's context, so it uses the global context and the cross-context connection fails.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: reconstructed options omit the audio context
- confidence: likely

## Factory methods can inject a Sound into a mix whose subject type excludes it
- where: packages/tone/src/sound.ts:114 (wire)
- scenario: Drive a `Mix<string, Levels>`, use `tone.synth().cue(...)`, and give an ordinary mix voice a subject predicate that calls `subject.startsWith('lead')`. All calls typecheck, but the sound is passed into the mix as a string via an unchecked cast. When the voice is matched against the attached sound during a write, the predicate receives an object and throws. The factory should only be callable when the mix can accept its sound as a subject.
- evidence: read
- severity: medium
- fix: packages/tone/src/drive.ts
- size: design
- cause: wiring casts the sound to an unconstrained subject type
- confidence: sure

## A sound cue accepts a target predicate that every bound cue rejects
- where: packages/tone/src/sound.ts:11 (Sound.cue)
- scenario: Reuse a typed voice spec with `target: () => true` by passing it to `sound.cue`. The signature admits the predicate, then `bind` adds the sound as `subjects`, and the mix refuses a cue containing both fields. The public bound-cue type should exclude the predicate along with the subject list.
- evidence: read
- severity: low
- fix: src/engine/voice/bind.ts
- size: design
- cause: bound-cue options still expose the alternate subject selector
- confidence: sure

## Resuming from pause can undersample a curve on the audio clock
- where: packages/tone/src/drive.ts:215 (write)
- scenario: Resume a paused mix by ramping its rate from 0 to 1 over 4 s, with the default 5 ms grid and a custom patch sampled by trace. The first 5 ms of audio cover 0.003125 ms in mix time. The requested trace grid is floored at 5/128 ms in mix time, so the first interior sample falls about 17.7 ms after resume. The driver bridges that stretch with ramps from those sparse reads, missing changes that a 5 ms audio grid would pick up.
- evidence: read
- severity: medium
- fix: packages/tone/src/clock-window.ts
- size: function
- cause: minimum mix-time spacing overrides the audio-time spacing at slow rates
- confidence: sure

## Detaching one subject can cancel another subject's automation
- where: packages/tone/src/drive.ts:166 (attach)
- scenario: Hand a parameter over from subject A to subject B by attaching B to the same gain target, writing, then detaching A. Both attachments are accepted. The write schedules both curves on one parameter and A's detach cancels B's newly scheduled lookahead as well. A target-conflict check or an explicit ownership transfer is needed to prevent the accepted call sequence from interfering with the new owner's automation.
- evidence: read
- severity: medium
- fix: packages/tone/src/sound.ts
- size: design
- cause: attachment ownership is checked only by subject
- confidence: sure

## Files read

packages/tone/src/channels.ts
packages/tone/src/drive.ts
packages/tone/src/held.ts
packages/tone/src/index.ts
packages/tone/src/lines.ts
packages/tone/src/sound.ts

<!-- done: 8 findings, files read: 6 -->
