## A bare clock's inverse predicts a past crossing after a ramp has turned backward
- where: src/engine/time/transport/pace.ts:96 (Pace.timeOf)
- scenario: On an empty transport without history, sync at 100, ramp from 1 to -1 over 100 ms, and sync at 180. The clock now reads 116 and will only decrease. Asking when(120) follows the pace inverse and returns about 127.64, the crossing before the turn at host time 150. Since 120 is ahead of now and the current clock will never read it again, the documented forward prediction is Infinity.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts
- size: function
- cause: the future query inverts a ramp from its original anchor
- confidence: sure

## A zero-rate drive strands future tape calls recorded at the current mix time
- where: src/engine/time/transport/drive.ts:62 (driven)
- scenario: On a taped transport, pause at mix time 100, sync at later host timestamps while paused, and record a cue in a later frame at mix time 100. Seek by frame to a paused frame before the cue, then set rate to 0 and continue syncing. The explicit rate write installs a drive because the cue is ahead on the tape. Every sync takes the same-position branch, which never replays the cue, and the drive cannot hand off because the cue remains ahead. Ordinary paused syncs still replay calls when their recorded host time arrives.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/tape.ts
- size: function
- cause: the stationary drive neither advances same-position replay nor hands it back to the paced clock
- confidence: sure

## Waking adds an extra delay to a retarget made before a subject's stagger
- where: src/engine/time/transport/doze.ts:107 (wakeMotions)
- scenario: Use a settled 100 ms linear tween with a stagger of 0 for subject A and 1500 ms for subject B. Start at mix time 0, probe only A, and let the mix sleep at 1000. Retarget the unprobed B from 0 to 10 and wake the mix at 1100. The write's firstAt is already clamped to subject time 0. The wake adds the 100 ms since the write to that clamped time and stamps the retarget at subject time 100. Probe B at its start at 1500 and again at 1550. The tween still reads 0 at 1550 instead of 5 because the subject had no available time to advance before its stagger ended.
- evidence: read
- severity: medium
- fix: src/engine/voice/stagger/strays.ts, src/engine/history/tape/project.ts
- size: function
- cause: the wake advances a timestamp that was already clamped to the subject's start
- confidence: sure

## Files read
src/engine/time/transport/doze.ts
src/engine/time/transport/drive.ts
src/engine/time/transport/pace.ts

<!-- done: 3 findings, files read: 3 -->
