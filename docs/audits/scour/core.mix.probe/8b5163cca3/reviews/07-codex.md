## A gain write blocks an otherwise exact projection without history
- where: src/engine/mix/gain.ts:24 (setGain)
- scenario: Cue a looping, stateless keys voice on a sum channel with no history, then sync at 0 and 100. A projection at 50 can read the voice from its current cue. Set gain to 0.5 at 100 and repeat the projection. The gain write calls stir, which raises the transport's settled cutoff to 100, so the same projection throws instead of showing the earlier pose at the current gain. No recorded voice or clock control changed.
- evidence: read
- severity: medium
- fix: src/engine/mix/mixer.ts
- size: function
- cause: untaped gain advances the retrospective control cutoff
- confidence: sure

## A nested probe can send a live event during a role-only read
- where: src/engine/mix/probe.ts:34 (probe)
- scenario: Cue a role patch on subject A whose callback probes subject B on the same mix. Give B an ordinary patch that sends an event through its setting when first sampled. After sync, probe only A's role. The role runs on a projection, but the nested probe of B enters the original mixer and calls readLive. B's patch runs against its live record and its event appears in drain(), even though the only host read was the documented side read of A's role.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/project.ts
- size: function
- cause: nested read of the source mix escapes the role projection
- confidence: sure

## A tween callback’s nested probe can discard its rewindable stretch
- where: src/engine/mix/probe.ts:82 (probe)
- scenario: Play a tween with history and no lanes. Its documented duration function probes a spring on a separate mix with no history. Retarget the tween for the first time in mid-flight, then probe it to release the new stretch. The nested spring probe sets the global motion horizon to Infinity and leaves it there. The outer insert takes its no-history fast path and overwrites the previous stretch, although a projection back to a frame before the retarget still needs that stretch.
- evidence: read
- severity: medium
- fix: src/engine/mix/signals/reading.ts
- size: function
- cause: the nested read does not restore the motion history horizon
- confidence: sure

## Files read

src/engine/mix/aside.ts
src/engine/mix/gain.ts
src/engine/mix/held-poses.ts
src/engine/mix/hosts.ts
src/engine/mix/probe.ts
src/engine/mix/refuse.ts
src/engine/mix/touch.ts

<!-- done: 3 findings, files read: 7 -->
