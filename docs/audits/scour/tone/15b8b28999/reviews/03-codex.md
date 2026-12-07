## Explicitly undefined optional targets crash on write
- where: packages/tone/src/drive.ts:156 (attach)
- scenario: Pass `{ gain: maybeGain }` with an undefined optional target, as accepted by the default TypeScript optional-property semantics. The driver stores it and attempts to hold it on the first write instead of treating the channel as unattached.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: unchecked entries cast
- confidence: sure

## Failed convenience wiring leaks the node it just constructed
- where: packages/tone/src/drive.ts:147 (synth)
- scenario: Call `driver.synth()` without a kit or call it after cancelling the driver. The constructor allocates a Tone graph before wiring throws, and the caller never receives the node to dispose. The other three convenience constructors have the same failure path.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: construction precedes wiring validation and has no rollback
- confidence: sure

## A failed target hold strands a detached sound's ownership
- where: packages/tone/src/drive.ts:163 (detach)
- scenario: Dispose a wired node before detaching it and let the disposed parameter throw on hold. The subject is already removed from the driver, so a retry does nothing and the release that would remove the node's ownership entry is skipped.
- evidence: read
- severity: low
- fix:
- size: function
- cause: ownership release runs only after fallible automation
- confidence: likely

## A driver created after its mix has synced writes at NaN before its own first sync
- where: packages/tone/src/drive.ts:174 (write)
- scenario: Sync a paused mix, replace its driver, attach a target, and call `write()` immediately. The mix has a valid time but the new booker has no clock estimate. Its `at()` returns NaN and the driver passes that to the target's hold instead of using a valid time or waiting for its own first sync.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: mix initialization is used as a proxy for booker initialization
- confidence: sure

## A rate reversal inside the lookahead can erase the forward part of the curve
- where: packages/tone/src/drive.ts:185 (write)
- scenario: Start at rate 1 and ramp to -1 over 100 ms with the default 150 ms lookahead. The mix advances 25 ms before turning but ends 50 ms behind its starting point. The driver clamps the endpoint to the starting point and writes a single held value even for the initial forward 50 ms.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: endpoint comparison assumes a monotonic future clock
- confidence: sure

## Clock-rate ramps make the fallback grid much coarser on the audio clock
- where: packages/tone/src/drive.ts:188 (write)
- scenario: Ramp from rate 0 to 1 over 150 ms and play a custom patch with a peak 15 ms into that ramp. With the default 5 ms grid the first interior sample is 2.5 mix ms ahead, about 27.4 audio ms ahead, so a peak between those samples can disappear. Subdivision interpolates the sampled endpoints and cannot recover the missing patch values.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: the grid uses average clock rate over the whole window
- confidence: sure

## Cancelling can stop before the driver's targets are detached
- where: packages/tone/src/drive.ts:239 (cancel)
- scenario: Return a cancellation callback from `take` that throws while undoing a booked future event. The exception exits before any targets are held or released. A throwing target hold also exits the loop before later subjects are released, leaving their automation and wiring owned by an already cancelled driver.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/book.ts
- size: function
- cause: teardown calls fallible callbacks before mandatory cleanup
- confidence: sure

## Dropping a sound can permanently skip dropping its voices
- where: packages/tone/src/sound.ts:74 (drop)
- scenario: If a Tone parameter throws while a drop is restoring its base, the subject's bound voices are never dropped. The sound already marks itself dropped, so retrying after recovering the target still leaves those voices in the mix.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: irreversible drop flag precedes fallible parameter cleanup
- confidence: sure

## Copying a PolySynth subclass returns an instance of the base class
- where: packages/tone/src/sound.ts:96 (remake)
- scenario: Wire a custom subclass of `PolySynth` that adds a method, then call that method on `sound.copy().node`. The return type promises the subclass but the implementation constructs a plain `PolySynth`, so calling the method throws.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: PolySynth copy hardcodes the constructor
- confidence: sure

## Copying after driver cancellation constructs an unreachable Tone node
- where: packages/tone/src/sound.ts:60 (copy)
- scenario: Keep a sound after cancelling its driver and call `copy()`. It allocates the twin before `host.hook` rejects the cancelled driver. The twin is neither returned nor disposed.
- evidence: read
- severity: low
- fix: packages/tone/src/drive.ts
- size: function
- cause: copy allocates before checking the host can wire
- confidence: sure

## A hold can choose an earlier point when the requested time already matches a scheduled point
- where: packages/tone/src/held.ts:19 (hold)
- scenario: Schedule distinct values at 10 ms and 10.001 ms, then hold at exactly 10.001 ms. Both points pass the 2 µs check, so the loop holds the first value and cancels the second point even though the requested time matches it exactly.
- evidence: read
- severity: low
- fix:
- size: function
- cause: the first nearby point wins over an exact match
- confidence: sure

## A delayed write uses the audio time captured during sync
- where: packages/tone/src/drive.ts:171 (write)
- scenario: Sync when the audio clock is at 2 s, then spend 30 ms preparing the frame before calling `write()`. The driver holds and begins rewriting at 2 s even though audio has already played through 2.030 s. The replacement starts with a past mix value and can overlap automation already rendered.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: cached sync reading doubles as the current scheduling floor
- confidence: sure

## Files read

packages/tone/src/channels.ts
packages/tone/src/drive.ts
packages/tone/src/held.ts
packages/tone/src/index.ts
packages/tone/src/lines.ts
packages/tone/src/sound.ts

<!-- done: 12 findings, files read: 6 -->
