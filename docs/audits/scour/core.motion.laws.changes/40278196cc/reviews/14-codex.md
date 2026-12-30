## A sleeping write can lose to an already queued write at its wake time on another mix
- where: src/values/motion/laws/chain.ts:58 (wakeOrder)
- scenario: Let a settled tween's mix sleep at a low frame number and queue an untimed set to 10. Cue the same tween on an independent mix with a higher frame number, sample before voice time 200, and queue an explicit set to 20 at voice time 200. Wake the first mix so its sleeping set lands at 200. A projected wake puts it after the booked set and yields 10. The live wake compares unrelated frame numbers, inserts the sleeping set first, and yields 20.
- evidence: read
- severity: medium
- fix: src/values/motion/laws/changes.ts
- size: design
- cause: tied wake ordering compares frame numbers from unrelated clocks
- confidence: sure

## Rewinding one clock leaves another clock's stretch based on the removed edit
- where: src/values/motion/laws/changes.ts:247 (cut)
- scenario: Share a 100 ms linear tween from 0 to 0 between two independent mixes with history. After recording voice time 250 on the first mix, make and commit a backdated set to 50 at voice time 150 there. On the second mix, commit a retarget to 100 at voice time 200. Seek the first mix back to the recorded frame at 250. The cut removes the set and keeps the other clock's retarget with its stored starting value of 25. It gives 62.5 at 250 where it should give 50, starting from the restored value of 0.
- evidence: read
- severity: medium
- fix: src/engine/history/then.ts, src/values/motion/laws/chain.ts
- size: design
- cause: a frame cut filters releases without repairing retained releases that depend on removed predecessors
- confidence: sure

## A retry reuses callback answers from a discarded release
- where: src/values/motion/laws/changes.ts:371 (released)
- scenario: Follow the standalone nested-sample sequence in test/callbacks.test.ts. Have the 200 ms retarget's duration callback capture 1000 ms, set a predecessor at 100 ms, sample to commit it, and switch the duration source to 500 ms. The outer commit sees the revision change and releases the retarget again from the new predecessor. The discarded attempt already stored 1000 ms in asked, so the retry skips the duration callback and takes twice as long as a release from the accepted predecessor.
- evidence: read
- severity: low
- size: function
- cause: callback answers are published before revision validation and insertion succeed
- confidence: sure

## Seeking one mix can undo a subject drop on another mix
- where: src/values/motion/laws/changes.ts:200 (rewind)
- scenario: Play a shared tween from 0 to 0 on two independent mixes with history. On the newer owner, advance to a higher frame number than the first mix, retarget to 40 and sample until the tween settles, then drop the subject. The drop archives the old run and clears the slot, so the first mix's next sample starts from the authored 0. Record frames on the first mix after the drop, with voice time beyond the retarget and its duration, and seek back to one of those frames. Rewind passes its smaller frame number to unrelease without the clock, so it restores the other mix's dropped run. The subsequent cut keeps the retarget because it was made on another clock. The seek should keep the post-drop run at 0.
- evidence: read
- severity: medium
- fix: src/engine/voice/gone/lives.ts
- size: function
- cause: archived subject releases are rewound by an unqualified frame number
- confidence: sure

## Files read

src/values/motion/laws/chain.ts
src/values/motion/laws/changes.ts
src/values/motion/laws/stretch.ts

<!-- done: 4 findings, files read: 3 -->
