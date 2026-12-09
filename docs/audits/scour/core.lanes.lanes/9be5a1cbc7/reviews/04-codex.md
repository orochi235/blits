## A nested probe of the same subject reads an unfinished first fold
- where: src/engine/lanes/meet.ts:192 (foldNow)
- scenario: Probe several subjects with an existing x=1 keys voice, then cue a trailing staggered function voice returning x=2. On one subject's first fold of the new voice, have its patch probe that subject once under a recursion guard. The outer meet has already stamped the subject as seen and the nested probe still qualifies for lanes, so it reads x=1 from the column while skipping the in-flight voice. A complete probe gives x=3.
- evidence: read
- severity: medium
- fix: src/engine/lanes/lanes.ts
- size: function
- cause: first fold is marked seen before its output is ready
- confidence: sure

## A nested first fold can replace the outer patch's contribution weight
- where: src/engine/lanes/meet.ts:195 (foldNow)
- scenario: Use the nested-subject setup in test/engine/lanes/fill-edges.test.ts where a trailing patch on A probes B and both probes meet new lanes. Give B's last newly met voice weight 0.25 and A's calling voice weight 1. The nested fold leaves 0.25 in the shared Arg.WEIGHT. When A's callback returns x=2, foldDelta reads that slot and adds 0.5 instead of 2.
- evidence: read
- severity: medium
- fix: src/engine/lanes/keys/fill.ts
- size: function
- cause: nested first fold overwrites shared fold arguments
- confidence: sure

## Numbering a subject inside a patch can lose the outer probe's lane stamp
- where: src/engine/lanes/lanes.ts:320 (Lanes.prepare)
- scenario: Fill the initial 64 subject slots and then cue a trailing staggered function voice at weight 1. On its first lane fold for an existing subject, have its patch probe a new 65th subject once. Numbering the nested subject replaces the per array, but the outer prepare writes its lane probe and fill stamps into the old array. The outer pose includes the new voice, yet its handle's weightOf can fall back to the new record's initial weight of 0.
- evidence: read
- severity: medium
- fix: src/engine/lanes/lanes.ts
- size: line
- cause: probe stamp uses a buffer captured before user code
- confidence: sure

## A vector with both an angle and a quaternion can fail to report rest
- where: src/engine/lanes/lanes.ts:447 (Lanes.rests)
- scenario: Use a channel made with vec([angle(), quat()]) and two full-weight function voices that each contribute a zero angle and the same 180-degree quaternion [0, 0, 1, 0]. Their composition is [0, 0, 0, -1], equivalent to the identity. After warming the lanes on several subjects, call atRest as the first read of a new frame. The lane's angle-axis shortcut compares the quaternion components individually and returns false, while the general path treats the quaternion as resting at either sign.
- evidence: read
- severity: medium
- fix: src/engine/lanes/lanes.ts
- size: function
- cause: angle-axis shortcut skips signless vector-member comparison
- confidence: sure

## Files read

src/engine/lanes/lanehost.ts
src/engine/lanes/lanes.ts
src/engine/lanes/lanevoices.ts
src/engine/lanes/meet.ts
<!-- done: 4 findings, files read: 4 -->
