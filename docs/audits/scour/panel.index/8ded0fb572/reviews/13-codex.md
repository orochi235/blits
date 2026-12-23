## A role-only probe can replace the full pose on the plots
- where: packages/panel/src/samples.ts:16 (sampleOf)
- scenario: The host probes a subject to draw it, then uses the documented `probe(subject, out, { role: 'arm' })` to read one role for a physics hand-back in the same frame. The debug tap records both poses without their roles. The panel takes the last pose and skips the full-pose fallback, so it plots the arm-only blend against whole-mix voice weights.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/tap.ts
- size: function
- cause: role-only probes enter the full-pose frame records
- confidence: sure

## A second wire subscriber starts with empty plots for a paused subject
- where: packages/panel/src/wire.ts:86 (wireSource)
- scenario: Pause on a picked subject with sample history, then attach a second Panel to the same wire source. Its subscription replays the current pick and clock, but receives neither the initial sample reset nor any later samples already sent to the first Panel. Its plots stay empty until another frame arrives, even though the first Panel already has the current plot data.
- evidence: read
- severity: medium
- size: design
- cause: the subscriber snapshot omits the sample window
- confidence: sure

## Subscribing the same listener twice gives it different lifetimes on the two sources
- where: packages/panel/src/wire.ts:95 (wireSource.subscribe)
- scenario: Two consumers independently subscribe the same shared event handler and retain their unsubscribe functions. Removing the first consumer removes the wire's only registration and the second stops receiving events. Agent sources keep each registration alive until its own cleanup.
- evidence: read
- severity: low
- size: function
- cause: registrations are keyed by callback identity
- confidence: sure

## Marks disappear on the return leg of a ramp into reverse
- where: packages/panel/src/marks.ts:32 (marksOf)
- scenario: With taped history and an active mix at rate 1, announce a host mark 750 ms ahead and ramp to rate -1 over 1000 ms. The mark reads 187.5 mix ms ahead of now on the return leg and belongs on the plot. The clock first reads the same mix time 250 host ms into the ramp, so comparing the mark timestamp to `mix.when(at)` rejects it as if the clock had stopped.
- evidence: read
- severity: medium
- size: function
- cause: first crossing used to detect a stopped clock
- confidence: sure

## Files read

packages/panel/src/ids.ts
packages/panel/src/index.ts
packages/panel/src/marks.ts
packages/panel/src/mount.tsx
packages/panel/src/pose.ts
packages/panel/src/protocol.ts
packages/panel/src/samples.ts
packages/panel/src/store.ts
packages/panel/src/styles.ts
packages/panel/src/wire.ts

<!-- done: 4 findings, files read: 10 -->
