## Replaying a blend under a span fits each member separately
- where: src/engine/voice/cue.ts:314 (taken)
- scenario: With tape history, cue a two-member blend under a span with order 'together'. Use a custom fit whose result depends on the number of claims, or which accepts the pair and the empty span but throws on a singleton. The live cue joins both members before refitting. After seeking before the cue, replay or projection runs two cue events and refits after the first member alone, invoking a fit the original cue never asked for. Replay should fit the complete blend together.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: batch cue recorded as separate voice cues
- confidence: sure

## A sampled keep splits shared state stored under two owners
- where: src/engine/voice/sample-setting.ts:42 (keepAside)
- scenario: In a patch callback, initialize one keep with a plain object and initialize a second keep with that same object. Have the patch read or update a property through both keeps. Live callbacks get the same object from both keys. A handle read through a function patch's velocity sampler clones each saved value separately, so the keys now return different objects and can produce different values or velocities. The sampled state should preserve the aliases within its private copy.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: saved keep entries cloned independently
- confidence: sure

## A replacement can retire a span child before a throwing fit refuses the cue
- where: src/engine/voice/cue.ts:215 (take)
- scenario: Put two children under a span whose custom fit accepts both, then cue a top-level spring replacing the tag of one child on all its subjects. If the fit throws when asked to fit the surviving child, the replacement cue throws after the donor has already retired and before the new spring has joined. The cue should leave the donor playing when the fit refuses the replacement.
- evidence: read
- severity: medium
- fix: src/engine/voice/replaces.ts
- size: design
- cause: trial scope excludes fits triggered by donor retirement
- confidence: sure

## A child cued on a sleeping mix spends its animation before the wake frame
- where: src/engine/voice/cue.ts:330 (cueStart)
- scenario: Sync a mix with an ordinary forward-running owner and no children, then read inert so the mix goes to sleep. Cue a 100 ms tween under that owner with no explicit start, wait 500 ms, and sync. The owned cue uses the owner's reading at the last sampled frame and join only queues wake placement for unowned voices. The first frame can therefore see a completed tween. An implicit child cue made during sleep should start at the owner's reading on the wake frame.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts
- size: design
- cause: implicit owned cues bypass wake placement
- confidence: sure

## Cue replay uses the last kit's arithmetic for a rebound motion
- where: src/engine/voice/cue.ts:550 (recue)
- scenario: With tape history, cue an unseen spring from 350 to 10 on a 360-degree angle channel and let the voice leave without sampling a subject. Once it has left the active list, cue the same run-free patch on a second mix's linear channel. Seek the first mix to before its spring cue and replay it. The original cue selected the short angular route, but recue registers the patch again without restoring or checking that binding, so it can play the linear route picked by the second mix. Replay should honor the original channel arithmetic and preserve the shared-motion compatibility rule.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/seek.ts, src/values/motion/motions.ts
- size: design
- cause: replay skips motion channel binding
- confidence: likely

## A replacement drops an owned donor's initial speed before its first probe
- where: src/engine/voice/replaces.ts:89 (takeover)
- scenario: With an owner already running, cue a tagged glide with a nonzero initial velocity on one subject under the owner. In the same frame and before probing, cue a top-level spring replacing that tag on the subject. The removal pass finds the donor and takes it out, while the velocity pass discards its unframed read because it has an owner. The documented handoff of a donor that starts at the replacement cue should carry its initial speed converted through the owner's rate.
- evidence: read
- severity: medium
- fix: src/values/motion/easing/velocity.ts
- size: function
- cause: unframed handoff excludes owned donors
- confidence: sure

## Files read

src/engine/voice/cue.ts
src/engine/voice/replaces.ts
src/engine/voice/sample-setting.ts
src/engine/voice/writes.ts

<!-- done: 6 findings, files read: 4 -->
