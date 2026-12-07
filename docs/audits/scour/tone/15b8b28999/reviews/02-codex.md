## Dropping an old sound can restore its stale base over a newer sound's base
- where: packages/tone/src/sound.ts:72 (wire, sound.drop)
- scenario: Wire a Gain at 1, detach the sound, set gain to 0.5, wire it again, and drop the newer sound. The newer drop restores 0.5 and removes its ownership entry. Dropping the old sound now sees no owner and writes 1 over 0.5, even though the newer wiring superseded it.
- evidence: read
- severity: low
- size: design
- cause: ownership check loses the identity of the last wiring
- confidence: sure

## A failed parameter reset leaves a dropped sound's voices alive
- where: packages/tone/src/sound.ts:74 (wire, sound.drop)
- scenario: Wire and cue a Gain, dispose the Tone node, then drop the sound. If the disposed Param throws during hold or reset, the sound has already unhooked and marked itself dropped, but never calls self.drop to end its voices or remove the subject. Repeating drop immediately returns.
- evidence: read
- severity: medium
- size: function
- cause: parameter reset precedes binding cleanup without a finally
- confidence: likely

## Copying a PolySynth subclass returns a base PolySynth typed as the subclass
- where: packages/tone/src/sound.ts:96 (remake)
- scenario: Wire a PolySynth subclass with a custom method and call copy. The result's node is typed as the subclass, but calling the method throws because remake explicitly constructs the base class.
- evidence: read
- severity: low
- size: function
- cause: PolySynth copy path hard-codes the constructor
- confidence: sure

## An explicitly undefined optional target crashes writes and teardown
- where: packages/tone/src/drive.ts:156 (drive, attach)
- scenario: Attach a subject with `{ detune: enabled ? oscillator.detune : undefined }` and disabled input. This is accepted by Targets under the repo's TypeScript configuration, but Object.entries retains the undefined target. The first write calls cancelAndHoldAtTime on undefined instead of skipping the absent target, and detach and cancel hit the same invalid entry.
- evidence: read
- severity: medium
- size: line
- cause: optional entries treated as concrete targets
- confidence: sure

## A driver attached to an already synced mix schedules from NaN until the next sync
- where: packages/tone/src/drive.ts:174 (drive, write)
- scenario: Sync a mix, create its driver, attach a target and write in that frame. The mix has a valid now so write proceeds, but the new booker has never synced and at returns NaN. The finite audio clock reading is then combined with NaN and the target receives a NaN hold time instead of automation for the current frame.
- evidence: read
- severity: medium
- size: function
- cause: no fallback for an uninitialized booker mapping
- confidence: sure

## Tag and score options filter bookings but leave parameter curves unfiltered
- where: packages/tone/src/drive.ts:188 (drive, write)
- scenario: Cue both a tagged +100-cent voice and an untagged +200-cent voice on a subject, then drive it with the tag option. Booked events exclude the untagged voice, but trace projects the entire mix and sends +300 cents to the target. The option promises to play only matching voices. The same split applies to score.
- evidence: read
- severity: medium
- fix: packages/tone/src/drive.ts, src/engine/trace/trace.ts, src/engine/trace/trace-plan.ts, src/types/trace.ts
- size: design
- cause: playback filters are passed only to the booker
- confidence: sure

## A mix rate ramp stretches sampling gaps beyond the configured audio grid
- where: packages/tone/src/drive.ts:188 (drive, write)
- scenario: Ramp the mix from rate 0 to 1 over a 150 ms write window and use a custom patch with the default 5 ms grid. The clock advances quadratically, but the driver asks trace for uniform mix-time samples, so the first audio interval is about 27 ms. The audio-space subdivision then interpolates those same samples and cannot recover patch motion missed between them.
- evidence: read
- severity: medium
- fix: packages/tone/src/drive.ts, src/engine/trace/trace.ts, src/types/trace.ts
- size: design
- cause: average clock conversion used for a nonlinear sampling grid
- confidence: sure

## A linear volume cue produces a nonlinear ramp in decibels
- where: packages/tone/src/drive.ts:232 (drive, write)
- scenario: Cue a straight 0 to -20 dB volume change on a wired synth. Tone's decibel Param converts the ramp endpoint to gain before scheduling the underlying linear ramp, so at the midpoint the gain is roughly 0.55 (-5.2 dB) instead of 0.316 (-10 dB). Straight mix-time runs omit intermediate points that could correct the unit conversion.
- evidence: read
- severity: medium
- fix: packages/tone/src/drive.ts, packages/tone/src/sound.ts
- size: design
- cause: fit assumes parameter units are linear in the underlying automation units
- confidence: likely

## One throwing target can strand a detached node or abort cancellation of later subjects
- where: packages/tone/src/drive.ts:164 (drive, detach and cancel)
- scenario: A wired target throws on hold after its node is disposed, or a custom attached target throws once. Detach deletes the binding before holding and never releases the node's wiring registration, so retrying detach finds nothing. During cancel, the same exception prevents later subjects from being held or released and skips clearing the bindings.
- evidence: read
- severity: medium
- size: function
- cause: target failures bypass structural cleanup and remaining targets
- confidence: sure

## A throwing cancellation callback leaves the cancelled booker registered
- where: packages/tone/src/drive.ts:239 (drive, cancel)
- scenario: A take callback returns a cancel method that throws for an item booked ahead. The driver marks itself done, then booker.cancel marks the booker cancelled and calls that method before clearing or unhooking. The exception also skips driver target cleanup. A second driver cancel can reach target cleanup, but booker.cancel now returns immediately and the mix retains the booker.
- evidence: read
- severity: medium
- fix: packages/tone/src/drive.ts, src/engine/time/transport/book.ts
- size: function
- cause: user cancellation code runs before mandatory teardown
- confidence: sure

## Calling a shortcut or copy on a cancelled driver creates an unreachable Tone node
- where: packages/tone/src/drive.ts:147 (drive, synth, polySynth, oscillator and noise)
- scenario: Cancel the driver and call oscillator or call copy on an existing sound. Construction succeeds before the hook rejects the cancelled driver. The caller receives only the error, while the created node is never disposed. The shortcuts have the same issue if the driver was created without a kit.
- evidence: read
- severity: medium
- fix: packages/tone/src/drive.ts, packages/tone/src/sound.ts
- size: function
- cause: allocation precedes wiring validation without rollback
- confidence: sure

## Short eased curves exceed the stated ramp error bound
- where: packages/tone/src/lines.ts:28 (lines, split)
- scenario: Drive a 1 ms quadratic ease from 0 to 1, such as a short gain transient. The splitter stops at 0.25 ms pieces before checking their fit. At 0.125 ms the first piece gives 0.03125 instead of 0.015625, an error of 0.015625 against the stated bound of 0.0001 times curve size.
- evidence: read
- severity: low
- size: line
- cause: minimum segment duration overrides the fit tolerance
- confidence: sure

## Holding exactly at a scheduled step can discard it
- where: packages/tone/src/held.ts:19 (hold)
- scenario: A target has a ramp point at 1 s and a step at 1.000001 s, and detach requests a hold at the step's exact time. The search picks the earlier point because it is within 2 microseconds, so cancellation discards the step and holds the old value indefinitely.
- evidence: read
- severity: low
- size: function
- cause: first nearby point wins over an exact match
- confidence: sure

## Files read

packages/tone/src/channels.ts
packages/tone/src/drive.ts
packages/tone/src/held.ts
packages/tone/src/index.ts
packages/tone/src/lines.ts
packages/tone/src/sound.ts

<!-- done: 13 findings, files read: 6 -->
