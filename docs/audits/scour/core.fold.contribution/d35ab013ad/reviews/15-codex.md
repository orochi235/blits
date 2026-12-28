## A seek loses historical capped steps if playback advances before the first probe
- where: src/engine/fold/contribution.ts:503 (tick)
- scenario: Use the counter patch and options from the capped-step test in test/engine/history/seek/seek.test.ts. Probe at 0, 40, 70 and 100 ms, taking two steps on each nonzero read, then advance and seek back to 100 ms. Resume forward and advance the sampled time before probing the subject. The pending restored record still starts from its 0 ms snapshot, but the equality with sentTo now fails and the probe runs only two steps. The record should first recover the six steps it had already taken through 100 ms, then apply the cap to the new read.
- evidence: read
- severity: medium
- fix: src/engine/fold/step-batches.ts
- size: function
- cause: historical catch-up gated on probing at the seek time
- confidence: sure

## A handle rebuild erases the capped read schedule for seeks to before the rebuild
- where: src/engine/fold/contribution.ts:53 (rebuild)
- scenario: Set stepMs to 10, maxDt to 20 and snapshot spacing to 200 ms. Probe a counter patch at 0 and 100 ms while syncing every 10 ms. It has taken two steps at 100 ms. Later seek the handle with its default rebuild and probe, then seek the mix back to 100 ms. The old snapshot is available, but its subject's capped batch journal was deleted on rebuild. The fallback treats the intervening syncs as subject reads and reconstructs ten steps instead of two.
- evidence: read
- severity: medium
- fix: src/engine/fold/step-batches.ts, src/engine/history/seek/seek.ts
- size: design
- cause: capped batch history retained only for the latest rebuild
- confidence: likely

## A partially completed capped batch replays steps that the cap skipped
- where: src/engine/fold/step-batches.ts:21 (noteBatch)
- scenario: With stepMs 10, maxDt 20 and snapshots 200 ms apart, probe at 0 and then 100 ms. Have the step callback append its timestamp to state and throw once at timestamp 100 before changing state. The host catches the error and resumes at 120 ms without retrying at 100. Live state contains 90, 110 and 120. Seek back to 120 after advancing. The failed batch recorded only ending tick 9, so replay applies a full two-tick allowance through tick 9 and appends an extra 80.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts
- size: design
- cause: batch journal omits the first successfully executed tick
- confidence: sure

## Capped catch-up after a seek feeds historical steps the final frame's weight
- where: src/engine/fold/contribution.ts:547 (tick)
- scenario: Use a stepped patch that adds setting.weight to a state counter, with a linear 100 ms fade-in, stepMs 10, maxDt 20 and snapshots 200 ms apart. Probe at 0, 50 and 100 ms. The steps at 40 and 50 use the 50 ms frame's weight of 0.5, and the steps at 90 and 100 use weight 1, totaling 3. Seek back to 100 after advancing. The batch boundaries reproduce those four timestamps but every step sees weight 1 from the sought frame, giving 4.
- evidence: read
- severity: medium
- fix: src/engine/fold/step-batches.ts
- size: design
- cause: batch replay restores step boundaries without per-read settings
- confidence: sure

## A delayed retarget converts inherited velocity using the speed before the delay
- where: src/engine/fold/contribution.ts:724 (slopeFor)
- scenario: Move a numeric channel at a steady speed, then cue a from: 'current' keys voice with a 100 ms channel delay. Ramp the handle from rate 1 to rate 3 over 100 ms, starting the ramp before the first probe of the new voice. The channel's delay ends while the handle is running at rate 2. The stored derivative was converted at rate 1, so the channel starts moving at twice its inherited mix-time speed. The documented delayed retarget should start at the inherited speed when the channel leaves its hold.
- evidence: read
- severity: medium
- size: function
- cause: clock speed sampled at base capture instead of channel release
- confidence: sure

## Files read

src/engine/fold/contribution.ts
src/engine/fold/step-batches.ts

<!-- done: 5 findings, files read: 2 -->
