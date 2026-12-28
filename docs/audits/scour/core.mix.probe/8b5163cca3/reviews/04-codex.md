## Changing gain makes an otherwise readable past time require history
- where: src/engine/mix/gain.ts:24 (setGain)
- scenario: Cue a stateless looping sum patch on a mix without history, sync at 0 and 100, and project to 50. The projection works. Set gain to 0.5 at 100 and project to 50 again. The write advances the transport's settled time through stir(), so the same projection throws. The projection should still work and apply the current gain, as documented for gain writes.
- evidence: read
- severity: medium
- fix: src/engine/mix/mixer.ts
- size: function
- cause: gain invalidation also advances the transport's standing limit
- confidence: sure

## A role probe can publish a nested probe on the live mix
- where: src/engine/mix/probe.ts:24 (probe)
- scenario: Cue a role patch for subject A whose callback calls the same mix's ordinary probe for B. Cue a separate, non-role voice for B. After sync, call only the role probe for A. The role patch runs on a copy, but its nested call reads the live mix. The live mix has no sending subject for the role callback, so the read for B can pass enter() as an ordinary nested read and publish B's live weight. The B handle's weightOf(B) changes from 0 to its contributing weight even though the host only made a side read.
- evidence: read
- severity: medium
- size: function
- cause: the projection marks the live mix as being read without marking the role read as an aside
- confidence: sure

## A nested probe can make a tween discard a stretch needed for history
- where: src/engine/mix/probe.ts:35 (probe)
- scenario: Play a tween on a mix with history. Give it a per-subject duration callback that probes a second, history-free mix playing its own motion. Read the tween once, then retarget it and probe it as the new stretch starts. Releasing that stretch calls the duration callback before inserting the stretch. The nested probe leaves reading.horizon at Infinity, so the insertion takes the history-free branch and discards the original stretch. A subsequent read of the tween before the retarget still needs that stretch.
- evidence: read
- severity: medium
- fix: src/engine/mix/signals/reading.ts
- size: function
- cause: probe and pull restore the surrounding read context without restoring the motion history horizon
- confidence: sure

## A cue made while enumerating a pull is recorded as coming after the read
- where: src/engine/mix/probe.ts:137 (pull)
- scenario: On a mix with history, sync to 100 and make its first read a pull from a generator that cues a constant sum voice before yielding its first subject. The generator runs while host writes are allowed, and the pulled row includes the voice. After syncing to 200, project back to 100. The projection can omit the voice because pull set looked before asking the generator, so the cue was logged as late even though it preceded every row.
- evidence: read
- severity: medium
- fix: src/engine/lanes/pull/pull.ts
- size: function
- cause: the history read marker is set before subject enumeration
- confidence: sure

## Files read

src/engine/mix/aside.ts
src/engine/mix/gain.ts
src/engine/mix/held-poses.ts
src/engine/mix/hosts.ts
src/engine/mix/probe.ts
src/engine/mix/refuse.ts
src/engine/mix/touch.ts

<!-- done: 4 findings, files read: 7 -->
