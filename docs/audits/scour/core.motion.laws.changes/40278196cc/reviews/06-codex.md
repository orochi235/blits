## A short history window can keep every rebuild of a stretch
- where: src/values/motion/laws/chain.ts:27 (insertStretch)
- scenario: Keep 100 ms of mix history on a long-lived tween. In each frame, commit a retarget at the current voice time, then commit a correction dated a few milliseconds before it. The correction rebuilds the retarget and links its old version. On later frames a correction dated before the previous retarget also rebuilds that retarget and attaches to its previous versions. Repeatedly correcting at a fixed earlier voice time can also rebuild the same retained successor indefinitely. The prior links retain the changes and their segment arrays after their authoring frames leave the history window. A bounded history should release versions that no retained frame can select.
- evidence: read
- severity: medium
- fix: src/values/motion/laws/changes.ts, src/values/motion/motions.ts
- size: design
- cause: prior versions have no history cutoff
- confidence: sure

## A callback's backdated set can supersede the later retarget in a history-free mix
- where: src/values/motion/laws/changes.ts:326 (commit)
- scenario: Use the setup from the comeback test where the duration callback queues a change ahead of the one being released, with history disabled. Start a linear tween from 0 to 100 over 1000 ms. While releasing a retarget to 200 at voice time 200, have its duration callback once queue a set to 0 at voice time 100. The retarget is written before the set is processed, so the original stretch is discarded. The set then inherits the retarget's goal and replaces it outright. At voice time 250 the result is 30, whereas ordering the set before the retarget gives 19.5.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: release publishes before checking for a new queue head
- confidence: sure

## An explicit motion read starts a first-read change before its live release
- where: src/values/motion/laws/chain.ts:63 (dueBy)
- scenario: Cue a linear tween from 0 to 0 with a 100 ms duration and enough history to retain its first stretch. At voice time 20, before probing a subject, call `to(subject, 100)`. A direct `read(subject, 40)` returns 20 because the shared queue reader uses the time the write was made. First probe the subject at voice time 50 and repeat `read(subject, 40)`. It now returns 0 because the live probe stamped the write at 50, as the motion API specifies. The direct read at 40 should leave the unstamped change waiting.
- evidence: read
- severity: medium
- fix: src/values/motion/laws/changes.ts, src/values/motion/motions.ts
- size: function
- cause: trace timing fallback is also used by direct reads
- confidence: sure

## A motion write wakes the mix before the write is visible
- where: src/values/motion/laws/changes.ts:57 (change)
- scenario: Probe a tween that holds at 0, let the mix become inert, and register an `onWake` callback that syncs to the waking frame and probes the subject. Call `set(subject, 10)` with no time. The call to `owner.revive` stirs the mix and invokes the callback before the change is queued or registered with `owner.doze`. The callback's waking frame shows 0. The set should be visible at that sync, which is where the API says an untimed sleeping change takes effect.
- evidence: read
- severity: medium
- fix: src/engine/voice/stagger/strays.ts
- size: function
- cause: revival notifies before motion change publication
- confidence: sure

## Files read

src/values/motion/laws/chain.ts
src/values/motion/laws/changes.ts
src/values/motion/laws/stretch.ts

<!-- done: 4 findings, files read: 3 -->
