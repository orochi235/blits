## A dropped mix still accepts new seek subscriptions
- where: src/engine/history/tape/onseek.ts:32 (onSeek)
- scenario: Drop a mix from a shared transport and then call its onSeek with a new listener. Registration succeeds despite Transport.drop promising that the dropped mix takes no more calls. A seek that puts the mix back can deliver notifications to the registration made while it was detached.
- evidence: read
- severity: low
- fix: 
- size: line
- cause: missing attachment check on subscription
- confidence: sure

## A retained unsubscribe function keeps the removed callback alive
- where: src/engine/history/tape/onseek.ts:15 (listen)
- scenario: A long-lived controller retains a seek or wake unsubscribe function after invoking it, for example as a field it may dispose again. The function still holds the registration and its callback, including any objects captured by the callback. It also holds the listener array and indirectly retains its other callbacks if the mix or transport is otherwise unreachable.
- evidence: read
- severity: low
- fix: 
- size: function
- cause: unsubscribe leaves its captured references intact
- confidence: sure

## Replaying a standalone late change can move it into the frame's historical read
- where: src/engine/history/tape/tape.ts:165 (record)
- scenario: Read a frame with probe, then change a voice's weight or fade it in the same frame. Seek back before that frame and sync to replay the call. A project of the replayed frame can include the new controls even though a project of the original frame shows the controls in effect when it was read. The live replay sets the phase in replayedBeforeRead, while noteControls still uses looked, which tick reset when replay began the frame.
- evidence: read
- severity: medium
- fix: src/engine/history/history.ts, src/engine/voice/drop.ts, src/engine/voice/records/held.ts
- size: function
- cause: two sources for the frame's read phase
- confidence: sure

## A new branch can overwrite a saved branch's sleeping fade time
- where: src/engine/history/tape/tape.ts:148 (record)
- scenario: Start a fade while the mix sleeps at 1000, let it wake at 2000, and record a call on that run. Seek to 1500 and record a replacement call. cutWakes writes 1500 into the same Woke object that the saved fade's inSleep wrapper uses. Seek back before the fade, pick the saved branch, and replay it. The fade can count from 1500 instead of its recorded wake at 2000.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/doze.ts
- size: design
- cause: mutable wake time shared by different tape futures
- confidence: likely

## A fade can consume a sibling branch's stagger entries before its own next call is due
- where: src/engine/history/tape/tape.ts:447 (replay)
- scenario: On a staggered voice, start a subject fade before the fork that completes at 140. Make a branch whose first call is at 150 and let the fade complete there. From the same fork, make a second branch that drops and probes the subject at 130, recording the new delay in its journal. Seek back, pick the 150 branch, and sync to 140 without probing. The due check returns before selectBranch, so the completing fade consumes the 130 branch's queued leaving via Staggers.leave. Picking and replaying the 130 branch again can then spend the saved delay at its drop and ask stagger again.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/stagger-branches.ts, src/engine/history/history.ts
- size: function
- cause: journal writes can precede branch selection
- confidence: likely

## Files read

src/engine/history/tape/onseek.ts
src/engine/history/tape/stagger-branches.ts
src/engine/history/tape/tape.ts

<!-- done: 5 findings, files read: 3 -->
