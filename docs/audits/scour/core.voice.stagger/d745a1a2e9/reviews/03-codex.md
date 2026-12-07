## Reviving a faded subject can consume its next lifetime's stagger during replay
- where: src/engine/voice/stagger/staggers.ts:100 (Staggers.leave)
- scenario: With history, probe a subject, fade it out instantly, revive it by retargeting its motion, probe it for a new delay, then drop it. Seek back before the fade and replay. The fade consumes its original leaving marker. The revival calls unpart, which calls leaveVoice because the fade already removed the record. That second leave consumes the next lifetime's saved delay along with the later drop marker. The revived probe can ask stagger again and start at a different time.
- evidence: read
- severity: medium
- fix: src/engine/voice/fade.ts
- size: function
- cause: recording the end of an already-ended meeting advances the replay queue
- confidence: sure

## A NaN stagger answer is replayed as a departure
- where: src/engine/voice/stagger/staggers.ts:22 (isLeaving)
- scenario: A stagger callback reading a missing numeric field returns NaN on the first meeting. After a drop and seek back, take discards that recorded answer as a departure and may use the next meeting's delay or call the callback again. The history path accepts the number when recording it and should replay that same answer.
- evidence: read
- severity: low
- fix: 
- size: function
- cause: NaN serves as both callback result and departure marker
- confidence: sure

## A held stagger answer is discarded when history is disabled
- where: src/engine/voice/stagger/delay.ts:39 (delayAhead)
- scenario: With no history, retarget a subject that faded out of a motion voice. The revival asks stagger to stamp the change in subject time, passing hold=true. The next probe calls stagger again, so a callback reading a mutable delay can make the change land at a different point in that subject's animation. The probe should use the delay already used to stamp the change.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: one-meeting reservation tied to availability of seek history
- confidence: sure

## Dropping an unprobed revived subject leaves its reserved delay for the next lifetime
- where: src/engine/voice/stagger/staggers.ts:100 (Staggers.leave)
- scenario: With history, probe a motion subject, fade it out, revive it with a retarget, then drop it before probing. The retarget reserved a new delay with hold. The drop sees the previous departure as last and finds no departure in the queue, so it leaves the reservation in place. Probing the same subject again takes the dropped lifetime's reservation instead of asking for its new delay.
- evidence: read
- severity: medium
- fix: 
- size: design
- cause: pending live reservations share the replay queue and have no cancellation on drop
- confidence: sure

## One stagger reservation before the first sync prevents all later history eviction
- where: src/engine/voice/stagger/staggers.ts:184 (Staggers.shed)
- scenario: With history, cue a motion with a dynamic stagger, fade a subject out instantly and retarget it before the first sync. The revival reserves a delay at mix.now, which is NaN. Even after the first probe spends that reservation, shed stops at its NaN timestamp on every write. Continued probes and drops accumulate history for the lifetime of the voice.
- evidence: read
- severity: medium
- fix: src/engine/voice/stagger/delay.ts
- size: function
- cause: an unordered timestamp blocks prefix eviction
- confidence: sure

## Paused playback accumulates stagger history beyond the host-time window
- where: src/engine/voice/stagger/staggers.ts:184 (Staggers.shed)
- scenario: Pause an active staggered voice with rate=0, keep syncing as host time advances, and cycle through subjects with probe and drop. HistoryOptions.ms bounds the retained frames at that fixed mix time by host time. Every stagger entry has the same mix timestamp, which stays newer than memoryFrom, so all the dropped subjects and answers stay in the ledger while the mix is paused.
- evidence: read
- severity: medium
- fix: src/engine/voice/stagger/delay.ts, src/engine/history/history.ts, src/engine/time/transport/transport.ts
- size: design
- cause: eviction considers mix time alone
- confidence: sure

## The last stagger history batch survives indefinitely on an idle voice
- where: src/engine/voice/stagger/staggers.ts:176 (Staggers.push)
- scenario: In a long-lived staggered voice, probe and drop a large batch of transient subjects, then sync indefinitely without meeting new subjects on that voice. Even once the history window has advanced past every drop, the ledger still strongly holds the entire batch. Its only eviction path runs on a new entry, and the voice can remain live indefinitely.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts
- size: design
- cause: history expiration only runs on insertion
- confidence: sure

## A long-lived subject keeps retired motion patches alive through the stray index
- where: src/engine/voice/stagger/strays.ts:21 (unplay)
- scenario: Keep a subject alive while repeatedly cueing a fresh motion patch on two disjoint named subject lists. Retire the voice that names the persistent subject first, then retire the other voice. The first retirement adds the patch to the subject's stray array. The last retirement clears playing and strayAll, but the array keeps the patch and its state until the subject is dropped. Repeating this accumulates retired patches as long as the subject stays in use.
- evidence: read
- severity: medium
- fix: src/engine/mix/mixer.ts, src/engine/voice/drop.ts
- size: design
- cause: per-subject stray arrays hold strong patch references after the last voice exits
- confidence: sure

## Files read

src/engine/voice/stagger/asked.ts
src/engine/voice/stagger/delay.ts
src/engine/voice/stagger/staggers.ts
src/engine/voice/stagger/strays.ts
<!-- done: 8 findings, files read: 4 -->
