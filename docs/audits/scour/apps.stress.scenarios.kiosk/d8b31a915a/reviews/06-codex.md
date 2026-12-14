## A panel pause across a show swap separates the two halves of the crossfade
- where: apps/stress/src/scenarios/kiosk/scenario.ts:53 (show)
- scenario: Open kiosk with the panel and pause the mix at frame 17,400. The browser continues feeding frames, so frame 18,000 fades the old show at the held mix time and schedules the incoming show at the synthetic host time for frame 18,000. Release at frame 18,120. Release rebases the clock, and the incoming voice is already pending roughly ten mix seconds after the old fade began. The old show disappears after 1.2 seconds, leaving a dark wall until the new show starts. Both sides of the handoff should start together.
- evidence: read
- severity: medium
- size: function
- cause: outgoing fade uses the held clock while the incoming cue uses the advancing host clock
- confidence: sure

## Kiosk measures oracle work as part of the workload's step time
- where: apps/stress/src/scenarios/kiosk/scenario.ts:129 (step)
- scenario: Run the documented headless command with `--frames 3101 --window 1`. At frame 3100, the recorded step time includes constructing and closing two mixes, probing both references and the live mix, and counting voices. The benchmark should time workload steps independently of checkpoint verification, as the runner's post-measurement verify hook allows.
- evidence: read
- severity: medium
- size: function
- cause: reference checkpoints run inside the timed step
- confidence: sure

## Bursts are already in progress on their scheduled first frame
- where: apps/stress/src/scenarios/kiosk/scenario.ts:125 (step)
- scenario: In a normal run, reach any frame whose cycle offset equals `burstAt`. The burst is cued before syncing and takes the previous sync time as its start. The first read at the scheduled burst frame therefore sees the gain multiplier at about 1.044 instead of its phase-zero value of 1, and the 600 ms burst expires one frame earlier than its scheduled start implies.
- evidence: read
- severity: low
- size: line
- cause: implicit cue start uses the previous frame's sync time
- confidence: sure

## Files read

apps/stress/src/scenarios/kiosk/pattern.ts
apps/stress/src/scenarios/kiosk/scenario.ts
apps/stress/src/scenarios/kiosk/view.ts

<!-- done: 3 findings, files read: 3 -->
