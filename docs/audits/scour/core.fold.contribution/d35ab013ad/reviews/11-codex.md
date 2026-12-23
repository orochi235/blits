## A nested step overwrites the outer step's replay send cutoff

- where: src/engine/fold/contribution.ts:556 (tick), src/engine/fold/contribution.ts:237 (contribution)
- scenario: In a fixed step being reconstructed after a seek, read a second subject whose step also needs to run, then call setting.send from the outer step. The outer step's send horizon was set from its recorded step count. The inner step resets the horizon to the seek time, so an outer step stamped before that time can lose a previously unsent event, or one stamped after it can resend a recorded event. The nested read should leave the outer step's send cutoff in place.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts
- size: line
- cause: restores the global seek horizon instead of the caller's horizon
- confidence: sure

## An atRest call from a step can replace that step's subject state

- where: src/engine/fold/contribution.ts:151 (contribution), src/engine/fold/contribution.ts:827 (read)
- scenario: A two-subject patch calls mix.atRest(otherSubject) inside its step, with a guard against recursion, then reads setting.state or calls setting.keep. If the other subject has no rest stamp and the fold visits the same voice, the read primes that voice's shared setting for the other subject. atRest restores the sender identity but does not restore the voice setting, so the outer callback sees the other subject's state and can write to its keep map. It should resume with its original subject and timing.
- evidence: read
- severity: medium
- fix: src/engine/mix/signals/rests.ts
- size: function
- cause: nested rest folds do not save and restore voice settings
- confidence: sure

## A failed state initializer consumes the pending rebuild

- where: src/engine/fold/contribution.ts:41 (rebuild)
- scenario: Cue an indefinite stateful voice backward with loop: true, then probe it and seek its handle. Its initializer throws once on the first probe after the seek. The first attempt already set held.rebuilt to the new generation. The origin of this beginless voice stays at its start, so sentBack does not request another rebuild. The retry uses pre-seek state instead of calling the initializer again.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts
- size: function
- cause: rebuild bookkeeping is committed before the initializer runs
- confidence: sure

## Seeking across unprobed frames invents fixed steps that maxDt skipped

- where: src/engine/fold/contribution.ts:514 (tick)
- scenario: Use lanes: false, stepMs: 10, maxDt: 10 and history snapshots 100 ms apart. Probe a long-lived counter patch when it starts at mix time 0, sync at 10, 20, 30 and 40, and first probe it again at 40. Play takes only the step stamped 40. Advance past 40, then seek to 40 and probe. From the time-0 snapshot, the restore loop treats the syncs at 10, 20 and 30 as samples of that subject and takes all four steps. The restored counter should match the one-step pose originally shown at 40.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts, src/engine/history/history.ts, src/engine/history/seek/seek.ts
- size: design
- cause: replay uses transport sync times as per-subject sample times
- confidence: sure

## A nested subject's send is logged as a send from the outer step

- where: src/engine/fold/contribution.ts:543 (tick)
- scenario: In subject A's fixed-step callback, call probe(B). B's patch sends, and A's callback sends nothing. The global queue grew during A's callback, so A's send log records A's interval as already sent. This can suppress events A would first emit on a later reconstruction, for example if A's patch now reads an updated live host field that enables its own events. A's send count should advance only for a send attributable to A's step.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts, src/engine/mix/mixer.ts
- size: design
- cause: send detection uses growth of the shared event queue
- confidence: likely

## A remapped retarget can jump away from the current value on its first read

- where: src/engine/fold/contribution.ts:259 (contribution)
- scenario: Probe a subject at x = 20, then cue a linear 100 ms keys transition with from: 'current', an end stop of x = 100, and remap: { window: [50, 100] }. The implementation captures 20 as the source-zero base, then immediately evaluates the track at source phase 0.5. The initial result is 60 instead of 20, even if the subject was stationary. The accepted combination should start at the sampled value or be excluded from the public options.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts, src/engine/voice/cue.ts, src/types/voice.ts
- size: design
- cause: current-value capture and remapped playback use different starting phases
- confidence: sure

## Files read

src/engine/fold/contribution.ts
src/engine/fold/step-sends.ts

<!-- done: 6 findings, files read: 2 -->
