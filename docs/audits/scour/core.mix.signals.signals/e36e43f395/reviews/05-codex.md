## An atRest-only sample hides a same-frame input change
- where: src/engine/mix/signals/rests.ts:47 (restsNow)
- scenario: With lanes disabled, cue a patch writing 10 to a sum channel at weight level(0). Sync, call atRest without probing, set the level to 1, then ask atRest again. The first atRest deposits the same stamp as a host probe, so the second returns true although a current fold would produce 10. The documented exception for answering about an older pose applies when a probe gave that pose to the host.
- evidence: read
- severity: medium
- fix: src/engine/mix/mixer.ts, src/engine/mix/probe.ts
- size: design
- cause: rest query and host probe share an indistinguishable cache entry
- confidence: sure

## Slew and lag ignore an explicit starting value on an instant direction
- where: src/engine/mix/signals/follow.ts:106 (slew), src/engine/mix/signals/follow.ts:160 (lag)
- scenario: Cue a voice weighted by slew(level(1), { from: 0 }) or lag(level(1), { from: 0 }) in normal motion and probe a new subject. The first sample is 1 because the default rise duration makes snaps win over firstSight's 0. The options specify that from sets the starting sample except when dt is infinite.
- evidence: read
- severity: low
- size: function
- cause: immediate tracking takes precedence over finite-dt initialization
- confidence: sure

## Restoring a blend splits its selector state across members
- where: src/engine/mix/signals/blend.ts:177 (blended), src/engine/mix/signals/blend.ts:219 (shareKept)
- scenario: Give a history-backed two-member blend a selector that increments a counter in setting.keep, as in test/blending.test.ts. Read both members through several frames, then seek back to a frame where both have a snapshot. Restoration clones each member's kept entries independently. Probe on the new branch with the first member still present, then remove it. The survivor resumes from its own restored counter, missing the advances since the seek. Both members should continue from one selector state per subject.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/seek.ts
- size: design
- cause: member records clone shared selector state separately and rediscover it only on initialization
- confidence: likely

## An unrelated input change steps a blend selector again
- where: src/engine/mix/signals/blend.ts:150 (blended), src/engine/mix/signals/blend.ts:204 (laneRead)
- scenario: With lanes off, use the setting.keep counter selector from test/blending.test.ts and probe once after sync. Set a level used by another mix, then probe the blend again at the same frame. The global input counter invalidates both selector caches even though the selector has no input dependency. It increments a second time and produces another blend weight despite the once-per-subject-per-frame selector contract.
- evidence: read
- severity: medium
- size: design
- cause: selector cache invalidation uses the global input counter
- confidence: sure

## A blend can copy a member patch's private state after a nested read
- where: src/engine/mix/signals/blend.ts:177 (blended), src/engine/mix/signals/blend.ts:226 (shareKept)
- scenario: Use the same patch as two alternatives, with each member keeping its own counter under a patch-owned key. Start with only the first member weighted so only it initializes that counter. On a later frame the selector reads another mix whose stateful signal initializes state, then initializes one selector-owned keep of its own. The global keep count increased by two, but only one entry was added to the first member. shareKept takes the last two entries on that member, including its patch counter. When the second member becomes weighted it uses the first member's counter instead of initializing its own.
- evidence: read
- severity: medium
- size: function
- cause: global keep count is treated as a local record's appended entry count
- confidence: sure

## A met motion subject can count as landed before its stagger starts
- where: src/engine/mix/signals/rests.ts:120 (landed)
- scenario: Cue an unnamed tween from 0 to 10 with a stagger callback returning 200 ms for the subject. Probe that subject in the first frame, before the delay ends. The subject is in voice.met, but landed skips it until its origin and motionLanded sees an empty run table, so the handle can report true while the subject has yet to move toward the target.
- evidence: read
- severity: medium
- size: line
- cause: met subjects whose origin is in the future are skipped
- confidence: sure

## Files read
src/engine/mix/signals/blend.ts
src/engine/mix/signals/follow.ts
src/engine/mix/signals/reading.ts
src/engine/mix/signals/rests.ts
src/engine/mix/signals/signals.ts

<!-- done: 6 findings, files read: 5 -->
