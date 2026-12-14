## Keeping a dropped Tone node alive also retains its mix and driver
- where: packages/tone/src/sound.ts:122 (wire)
- scenario: Wire a synth, drop its sound, cancel its driver and keep using the still-connected synth directly, as the API permits. The live node keeps the `latest` WeakMap entry alive. Its value is the sound, whose methods close over the host and binding, keeping the cancelled driver and mix alive for as long as the node lives.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the generation check stores the entire sound as its token
- confidence: sure

## A native AudioParam can ramp through a jump at the beginning of a write
- where: packages/tone/src/drive.ts:269 (write)
- scenario: In a native OfflineAudioContext, schedule writes before rendering as the native target test does. Leave a gap longer than the lookahead, then write again with a changed channel value. Native cancelAndHoldAtTime has no later event to split at the resumed write time. The new first ramp interpolates from the previous window's endpoint through the gap, where the parameter should hold and then step at the resumed write.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: the first sample is scheduled as a ramp endpoint
- confidence: likely

## Quarter-point checks can erase an entire fast sine modulation
- where: packages/tone/src/lines.ts:28 (lines)
- scenario: On a sum channel, cue a straight 440-to-480 Hz keys sweep and a four-cycle sine wave with 20 Hz depth over the same 32 ms window. The trace can represent their sum as one line plus one bend. Both ends and all three quarter checks land at complete sine cycles, so the 32 ms segment passes the straight-line test. The scheduled frequency misses the 20 Hz swing between those checks.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: evenly spaced checks alias periodic bends
- confidence: sure

## Decibel units trigger gain-space subdivision even with Tone conversion disabled
- where: packages/tone/src/drive.ts:222 (write)
- scenario: Attach a Tone Param with `units: 'decibels'` and `convert: false` to a channel sweeping linearly from -12 to 0. Tone forwards the numbers directly to its AudioParam in this mode. The driver nevertheless inserts points shaped for Tone's dB-to-gain conversion, bending the raw line that Tone actually writes.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the conversion check uses the units label alone
- confidence: likely

## Detach can hold the far side of a jump that has yet to play
- where: packages/tone/src/held.ts:20 (hold)
- scenario: Attach a native AudioParam to a looping keys saw with a reset step at 0.1 s, then detach at 0.099999 s while the reset is still scheduled. The future step is within the snap window and the helper cancels at 0.1 s. The reset can play and leave the detached parameter at the new value instead of holding the value it reached when detached. The 2 µs window limits when it happens, but the resulting level persists.
- evidence: read
- severity: low
- fix: packages/tone/src/drive.ts
- size: function
- cause: the hold snaps forward across discontinuities
- confidence: sure

## Copy assumes every wired Tone subclass accepts a settings object as its constructor argument
- where: packages/tone/src/sound.ts:130 (remake)
- scenario: Extend Tone Gain with a constructor taking a bus name and gain options, and normalize the name with `name.trim()` in the constructor. Wiring an instance typechecks and succeeds, as it does for the Gain subclass in the sound tests. Copy sends the object from `get()` as the name and throws instead of making a copy. The public API promises copy for every node it wires and provides no way to supply its construction recipe.
- evidence: read
- severity: low
- fix:
- size: design
- cause: the constructor signature is asserted from the node instance type
- confidence: sure

## Files read

packages/tone/src/channels.ts
packages/tone/src/drive.ts
packages/tone/src/held.ts
packages/tone/src/index.ts
packages/tone/src/lines.ts
packages/tone/src/sound.ts

<!-- done: 6 findings, files read: 6 -->
