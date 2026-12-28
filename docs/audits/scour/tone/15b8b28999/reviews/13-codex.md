## The driver smooths over holds on a gridded mix
- where: packages/tone/src/drive.ts:267 (write)
- scenario: Set a mix's grid to 50 ms and schedule a straight pitch sweep. The mix holds each pitch for a 50 ms cell. The driver always supplies its own trace grid when the clock moves, which disables the trace's exact stepped path. With the default driver grid it ramps into each new pitch across the preceding 5 ms instead of holding until the cell boundary. A coarser driver grid can skip intermediate cells altogether.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: explicit trace grid bypasses stepped traces
- confidence: sure

## A delayed write plays an old position when the mix is running backward
- where: packages/tone/src/drive.ts:258 (write)
- scenario: Run a mix backward at rate -1 with history, sync at mix time 500 ms, and call write 30 ms later while a pitch sweep is active. The audio cutoff uses the current audio clock and the mapped mix time there is 470 ms, but Math.max chooses 500 ms for the one-point trace. The parameter should step to the pitch at 470 ms and hold there.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: forward-only clamp on the trace start
- confidence: sure

## A second sound drop cannot clear voices restored by a seek
- where: packages/tone/src/sound.ts:120 (drop)
- scenario: Cue a sustained voice through sound.cue, drop the sound, seek the mix back with history to before that drop, and call sound.drop again. The tape restores the voice, and the second call returns before reaching the bound subject's drop, which is designed to cut restored voices. The subject and its restored voice remain in the mix even though the host explicitly dropped them on the new branch.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: one-shot teardown guard also suppresses replay-aware subject cleanup
- confidence: sure

## Ramping to a stop can trigger nearly a million patch reads in one write
- where: packages/tone/src/clock-window.ts:32 (mixGrid)
- scenario: Use a custom numeric patch, the default 150 ms lookahead and 5 ms grid, and ramp the mix from rate 1 to 0 over 50 ms. The clock advances 25 mix ms and then sits still for the last 100 audio ms of the window. The last 5 ms probe measures zero, so mixGrid chooses 25 / 999998 ms. The sampled trace then projects the custom patch at nearly a million points for one subject on one write, instead of sampling the moving 50 ms and holding afterward.
- evidence: read
- severity: high
- fix: packages/tone/src/drive.ts
- size: function
- cause: grid spacing measured on the stationary tail
- confidence: sure

## A write at a loop boundary can rewrite the ramp leading into the jump
- where: packages/tone/src/drive.ts:291 (write)
- scenario: Use a native AudioParam in an offline render and drive a looping 100 ms sawtooth from 0 to 20. The first write schedules a ramp to 20 at 100 ms and a step back to 0 there. Sync and write again on the 100 ms boundary. The new trace begins with the reset value 0. Because the previous lookahead covers 100 ms, the driver writes that value as a ramp endpoint at the boundary. A native scheduler that replaces a same-time ramp endpoint now makes the earlier audio lead to 0 instead of 20. The reset should be a step and preserve the incoming ramp.
- evidence: read
- severity: medium
- fix: packages/tone/src/held.ts
- size: function
- cause: overlap treated as continuity at the first trace point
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

<!-- done: 5 findings, files read: 8 -->
