## A numbered projection includes an immediate subject fade made after the frame was read
- where: src/engine/history/tape/project.ts:215 (copyBack)
- scenario: With history enabled, sync and probe a subject while its voice contributes. Then call the handle's `fade({ subject, over: 0 })` in the same frame. Projecting that frame by number excludes the subject through the copied `parted` entry, even though the original probe included it. The fade restoration takes the frame sequence and accepts entries stamped with that sequence regardless of when the frame was read.
- evidence: read
- severity: medium
- fix: src/engine/voice/fade.ts, src/engine/subject/subject.ts
- size: design
- cause: subject parting records lack before-read ordering
- confidence: sure

## Assess omits the confidence for a channel named __proto__
- where: src/engine/history/tape/doubt.ts:11 (doubts)
- scenario: Define an own channel named `__proto__`, which the pose fold explicitly supports, and assess a projection. Assigning the string `exact` through the inherited prototype setter creates no own property. Reading the channel's confidence gives the object prototype instead of a doubt value.
- evidence: read
- severity: low
- size: line
- cause: inherited prototype setter on result object
- confidence: sure

## Reading a saved frame runs a stateful patch from its post-probe state
- where: src/engine/history/tape/project.ts:274 (recall)
- scenario: Adapt the `setting.keep` counter in the numbered projection test to increment by 1 and emit its count. With `history.every: 0`, the original probe emits 1 and saves the counter at 1. Project that numbered frame. Recall copies the already-incremented counter while clearing the cached probe and delta, so the projected probe increments again and emits 2.
- evidence: read
- severity: medium
- fix: src/engine/history/history.ts, src/engine/fold/contribution.ts
- size: design
- cause: post-probe snapshots omit the result needed for an exact-frame read
- confidence: sure

## Read-ahead restaging loses departed voices needed by later anchor queries
- where: src/engine/history/tape/ahead.ts:62 (playAhead)
- scenario: Record a cue whose start anchor names a finite voice that ended in an earlier frame within history. Include a separate looping stepped voice so the projection stops and restages at the named voice's end before replaying the follower's cue. Live cue resolution can find the named voice in history. The projection's old stage puts it in its departed index, but the replacement copies only cued voices, so replaying the follower's cue leaves its anchor unresolved.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/copy.ts
- size: function
- cause: replacement mixers discard the departed mark index
- confidence: sure

## A read ahead skips known events for a patch that keeps state in its sampler
- where: src/engine/history/tape/ahead.ts:88 (carries)
- scenario: Start a patch whose sampler increments a per-subject `setting.keep` counter, as in the numbered projection test, and probe it once. Announce a mark between now and the projection time. With no separate stepping patch or weight signal, the projection skips the mark and advances the counter once. Syncing and probing at the announced mark and the destination advances it twice.
- evidence: read
- severity: medium
- size: line
- cause: carry detection omits voices already recognized as stateful
- confidence: sure

## A later paused-frame rest erases a contribution from an earlier numbered frame
- where: src/engine/history/tape/project.ts:275 (recall)
- scenario: Pause the mix clock with a fade-at-rest voice. Probe a frame where a recorded host field makes the patch emit a non-rest value. In a later paused frame at the same mix time, change the field and force a new read, for example using the handle seek from the numbered-frame test, so the patch rests. Project the earlier frame by number. Recall overlays the later record's rest timestamp on the older state, and the fold skips the voice even though the earlier frame showed it.
- evidence: read
- severity: medium
- fix: src/engine/history/history.ts, src/engine/fold/contribution.ts, src/engine/subject/subject.ts
- size: design
- cause: rest validity uses time without the frame sequence
- confidence: sure

## An input on an owner is rated held even when its recorded value was replayed
- where: src/engine/history/tape/doubt.ts:63 (doubtOf)
- scenario: Put a child under an owner weighted by `level` with `history.inputs: true`. Probe an earlier frame at a positive level, change that level and probe again, then project the earlier frame. The fold reads the owner's earlier recorded weight through the owner's subject record. Assess still labels the contributing child's channel `held` solely because the owner has an input signal.
- evidence: read
- severity: medium
- size: function
- cause: owner confidence checks ignore the owner's replayed inputs
- confidence: sure

## Fixed-step history reconstruction applies the destination's host fields to the whole gap
- where: src/engine/history/tape/project.ts:211 (copyBack)
- scenario: Use `stepMs: 10` and `history: { ms: 1000, every: 200, inputs: true }` with a patch whose step adds a declared host field to its state. After the initial snapshot, probe every 10 ms and change the field from 1 to 2 at 30 ms. Read back at 40 ms after advancing the live mix. The copied voice runs the recovered ticks for 10 and 20 ms with the 40 ms field value 2, although both ticks originally used 1. Assess treats the recorded field and fixed interval as exact.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts, src/engine/history/tape/doubt.ts
- size: design
- cause: recorded host history is reduced to a single destination snapshot
- confidence: sure

## A taped cue cannot resolve an earlier announced mark that live history still retains
- where: src/engine/history/tape/project.ts:87 (projectAll)
- scenario: With history and tape enabled, announce a mark at 100 ms, then cue a voice in the 200 ms frame with an anchor starting after that mark. Seek back to before the mark and project past the cue. Live history retains the mark when the cue is made. The projection constructs history-free mixers, so their move into the cue's frame prunes the mark before the recorded cue can resolve its anchor.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts, src/engine/time/transport/announce.ts
- size: function
- cause: projected moves expire announcements at the history-free cutoff
- confidence: sure

## A taped pause can start a voice whose pinned host time is still in the future
- where: src/engine/history/tape/project.ts:49 (projectAll)
- scenario: On a transport with a tape, cue a voice pinned to host time 200 while the rate is 1, then record a pause at host and mix time 100. Seek back to a frame before the pause and project mix time 300. The copied clock starts at host time 300, calculated using the old rate. When the pause is replayed, that prematurely advanced host time makes repinning treat 200 as elapsed and map it to mix time 100. The projection then jumps from host time 300 and can show the voice. A seek plays the pause at host time 100 and jumps a held step from there, leaving the voice waiting for host time 200.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/ahead.ts
- size: function
- cause: speculative destination host time survives a replayed rate change
- confidence: sure

## A nested projection on another transport consumes the outer replay's frame flags
- where: src/engine/history/tape/ahead.ts:39 (playAhead)
- scenario: Extend the nested projection test so a reduction callback running during a replayed early fade call projects another mix on its own transport. The outer replay has already marked its mix as read after an early call. The inner read clears the shared frame flags. At the outer intermediate stop the mix is treated as unframed, so a fade at rest can miss the frame that originally took the resting subject out.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/tape.ts
- size: design
- cause: replay frame markers are shared across nested projections
- confidence: sure

## A numbered transport projection resurrects a mix dropped before that frame was read
- where: src/engine/history/tape/project.ts:77 (projectAll)
- scenario: With transport history enabled, sync a frame and immediately drop one of its member mixes before probing any member. Project the frame by number and call `of` with the dropped mix. The strict cut assumes all same-sequence drops happened after the read, so `of` returns a projection for a mix that was already off the transport when the frame was read.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts
- size: function
- cause: dropped membership carries no before-read ordering
- confidence: sure

## Files read

src/engine/history/tape/ahead.ts
src/engine/history/tape/copy.ts
src/engine/history/tape/doubt.ts
src/engine/history/tape/project.ts
src/engine/history/tape/standing.ts

<!-- done: 12 findings, files read: 5 -->
