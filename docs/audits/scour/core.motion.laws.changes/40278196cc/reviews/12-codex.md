## Rewind retains the effect of a backdated change in an older booking’s starting pose
- where: src/values/motion/laws/changes.ts:247 (cut)
- scenario: On a history mix with lanes disabled, initialize a linear tween at 0 with target 0 and book `to(subject, 100, 200)`. Sync to 220 without reading the subject, then on a later frame book `set(subject, 50, 100)` and first read both changes at 250. The 200 ms release is built from 50. Seek back to the 220 frame and read: the cut removes the set but keeps the 200 ms release, including its starting pose of 50. The surviving retarget should start from 0. A frame projection can inherit the same contaminated stretch.
- evidence: read
- severity: medium
- fix: src/engine/history/then.ts, src/values/motion/laws/chain.ts
- size: design
- cause: first releases lack predecessor dependencies for frame cuts
- confidence: sure

## Nested reads can apply changes beyond the release whose callback is running
- where: src/values/motion/laws/chain.ts:120 (land)
- scenario: Commit a tween retarget at 200 ms that starts from 0. Queue a backdated set to 50 at 100 ms and another set to 900 at 300 ms. Preview at 300 ms. The preview inserts the 100 ms set and rebuilds the 200 ms release, evaluating custom easing on the 100 ms stretch. Have that easing make a nested `patch.read(subject, 300)` at this point, with a guard around the nested call. The nested read applies the 100 ms set and truncates its scratch chain at the in-progress 200 ms release, but then continues its due loop and applies the 300 ms set. The callback sees 900 even though the 300 ms change should wait until the 200 ms release finishes.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: preview insertion truncates the chain without stopping the due loop
- confidence: sure

## Seeking one mix can undo a subject release on a separate mix
- where: src/values/motion/laws/changes.ts:200 (rewind)
- scenario: Cue one tween patch on two independent history mixes with disjoint subject lists. Cue it on B first and on A second so A owns the patch. Advance A to a high frame number and fade out one of its subjects to completion while keeping another active, leaving the faded subject’s run in release history. Seek B backward to a lower frame number while B still plays the patch. `rewind` calls `unrelease` with B’s bare frame number, which consumes A’s release record and reinstalls the removed subject’s run. A’s subject should stay released, and A’s own history should retain the record.
- evidence: read
- severity: medium
- fix: src/engine/voice/gone/lives.ts
- size: function
- cause: release rewind compares frame numbers across independent clocks
- confidence: sure

## Tape projections lose the pre-start time of an unseen staggered subject’s sleeping change
- where: src/values/motion/laws/changes.ts:94 (change)
- scenario: On a history mix asleep at 100 ms, retarget an unread subject whose stagger starts it at 150 ms. Seek back before the retarget before any waking sync records its landing, then project forward through the taped retarget and a hypothetical wake at 200 ms. The taped change has the clamped first time of 0 but has lost the original −50 ms. The projected wake adds the 100 ms shift to 0 and starts the retarget at subject time 100 instead of 50, so a read at the wake shows no new tween until a further 50 ms has elapsed.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: tape payload omits firstUnclamped
- confidence: likely

## Files read
src/values/motion/laws/chain.ts
src/values/motion/laws/changes.ts
src/values/motion/laws/stretch.ts

<!-- done: 4 findings, files read: 3 -->
