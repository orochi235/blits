## Saving a stagger future can reverse two stays of the same subject
- where: src/engine/voice/stagger/staggers.ts:111 (pack), src/engine/voice/stagger/staggers.ts:343 (fork)
- scenario: Use the stagger-seek test's stateful voice and two drops of one subject, with delays of 20 and 40 on the two returns. Seek back before the first drop, replay through the first return, then seek back again before the first drop. `back` correctly places the newly replayed first drop and return ahead of the still-waiting second drop and return. Those newly replayed entries sit at the end of the journal's backing list. If the future is detached by a new branch and then rejoined, or the journal is packed and restored through paging, it is rebuilt in backing-list order. The next return now takes 40 instead of 20.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: serialized backing-list order differs from per-subject replay order
- confidence: sure

## Retiring a shared motion's last voice on one mix erases runs still playing on another mix
- where: src/engine/voice/stagger/strays.ts:51 (unplay)
- scenario: Cue a tween on mix A, then cue the same tween on two voices on mix B. Probe a subject on A and set its run to a visibly different value. Retire the first B voice so B registers the motion as stray, then retire the last B voice. Since B was the motion's clock owner, retirement clears the owner when no B voice remains. `unplay` accepts that null owner and releases every numbered subject. With history disabled, the next A probe starts a fresh run and loses the set value even though A's voice never retired.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: last player check is local to one mix
- confidence: sure

## Projecting an untimed revival starts its tween before the first live sample could start it
- where: src/engine/voice/stagger/strays.ts:275 (changeAhead)
- scenario: Probe a tween subject, fade it out, then revive it with an untimed retarget at voice time 100 and a new stagger of 150. Leave it unprobed, seek to just before the retarget, and project to voice time 200. The revival cannot obtain a frame time because local time at the retarget is −50. `changeAhead` turns the clamped `firstAt` of 0 into a fixed timestamp in the fresh projected run, so a linear 100 ms tween is halfway to the new goal at local time 50. Seek/play forward and make the first live probe at that same time. The pending untimed change stamps itself at 50 and the tween still shows its starting value.
- evidence: read
- severity: medium
- fix: src/engine/history/then.ts
- size: design
- cause: projected revival eagerly stamps an untimed change
- confidence: sure

## Trace-only stagger answers accumulate indefinitely on a history-free mix
- where: src/engine/voice/stagger/delay.ts:107 (delayAhead)
- scenario: Keep a history-free mix with a looping, staggered keys voice. Inspect successive string IDs using `mix.trace(mix.now, mix.now + 100).of(id, channel)` with an eligible analytic plan, and discard each trace. Planning holds answers with `'trace'`, but the history-free fallback stores them in the same permanent primitive-key map as reservations required by live meetings. Because the diagnostic subjects never meet the voice, advancing the clock never releases any of those answers.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: the history-free fallback drops the trace lifetime
- confidence: sure

## A stagger callback that throws during retarget still revives the faded subject
- where: src/engine/voice/stagger/strays.ts:165 (motionOwner.revive)
- scenario: Probe a staggered tween subject and fade it out. Make the stagger callback throw once, and catch the exception from `motion.to(subject, goal)`. A subsequent probe shows the subject again with the old/default goal, even though no retarget was queued. `revive` removed the parting and changed the subject's membership before asking for the delay, so a failed write still undoes the fade.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: revival mutates membership before the stagger callback succeeds
- confidence: sure

## Files read

src/engine/voice/stagger/asked.ts
src/engine/voice/stagger/delay.ts
src/engine/voice/stagger/ledger.ts
src/engine/voice/stagger/staggers.ts
src/engine/voice/stagger/stray-subjects.ts
src/engine/voice/stagger/strays.ts

<!-- done: 5 findings, files read: 6 -->
