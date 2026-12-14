## A dropped sound stays reachable for as long as its Tone node does
- where: packages/tone/src/sound.ts:122 (wire)
- scenario: Wire a synth, drop the sound, and keep using the synth directly. The module-level latest map still retains the sound through the live synth, keeping the driver and mix reachable even after the host discards them. Dropping should clear that ownership once it has finished restoring the parameters.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: latest owner entry survives drop
- confidence: sure

## Dropping a detached sound leaves newly attached targets running
- where: packages/tone/src/sound.ts:99 (wire, Sound.drop)
- scenario: With a mix whose subject type admits sounds, wire a synth, detach its sound, then use the lower-level attach API to bind that same subject to an external gain parameter. Write a changing gain curve and drop the sound mid-ramp. Drop removes the current binding with unhook and holds only the original synth's parameters. The external gain keeps playing its scheduled curve after its subject was dropped.
- evidence: read
- severity: medium
- fix: packages/tone/src/drive.ts
- size: function
- cause: removal bypasses current binding teardown
- confidence: sure

## The short-curve fit can erase a sine modulation
- where: packages/tone/src/lines.ts:29 (lines)
- scenario: On a Tone oscillator's detune, combine a 0-to-100-cent linear keys stretch with a 50-cent sine wave completing four cycles in the first 32 ms. Write that 32 ms window from the start of the voices. The trace preserves the sine as a bend, but every quarter-point check lands on a whole cycle. The fit accepts the underlying line and misses the full 50-cent excursions between checks. This can erase vibrato modulation even with the default 5 ms grid.
- evidence: read
- severity: medium
- fix: packages/tone/src/drive.ts
- size: function
- cause: quarter-point fit aliases periodic bends
- confidence: sure

## The first ramp can change native automation before the write time
- where: packages/tone/src/drive.ts:269 (drive, Driver.write)
- scenario: In an offline audio render with a native AudioParam, set gain to 0.2 at time 0. At host time 100 ms, first attach that target to a subject whose mix gain is 1, sync and write. With no future automation to cancel, native cancelAndHoldAtTime leaves the earlier set event in place. The first linear ramp then interpolates from that event to 1 at 100 ms, raising gain during the earlier 100 ms. The first value should step to 1 at the write time.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: window start scheduled as ramp endpoint
- confidence: sure

## Copy assumes every wired node constructor accepts its settings object
- where: packages/tone/src/sound.ts:141 (remake)
- scenario: A host wires a Tone.Gain subclass with a constructor taking a bus name and an initial gain as separate arguments. The node passes wire's check and Sound.copy is available. Copy supplies the settings object in place of the bus name and omits the gain argument. The new node has the wrong bus name or throws if the constructor validates it. The generic copy contract has no way to require or supply a compatible constructor.
- evidence: read
- severity: low
- fix: packages/tone/src/drive.ts
- size: design
- cause: unchecked constructor signature
- confidence: sure

## Cancelling an old driver can cut automation on a replacement wiring
- where: packages/tone/src/drive.ts:280 (drive, Driver.cancel)
- scenario: A host returns a take cancellation callback that drops the associated sound, wires its Tone node to an already synced replacement driver, and calls the replacement's write. The old driver has already cleared its binding map, but it still holds the old target list locally. After the callback returns, it holds those targets and cuts the replacement's newly scheduled automation. The old driver should leave automation belonging to the new owner alone.
- evidence: read
- severity: low
- fix: packages/tone/src/sound.ts
- size: function
- cause: stale bindings used after cancellation callbacks
- confidence: sure

## Files read

packages/tone/src/channels.ts
packages/tone/src/drive.ts
packages/tone/src/held.ts
packages/tone/src/index.ts
packages/tone/src/lines.ts
packages/tone/src/sound.ts

<!-- done: 6 findings, files read: 6 -->
