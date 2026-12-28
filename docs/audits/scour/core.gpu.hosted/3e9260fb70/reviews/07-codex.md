## A CPU probe loses the last hosted patch sample
- where: src/gpu/hosted.ts:214 (Hosted.commit)
- scenario: While a new shader compiles, fold a subject through a cached kernel at 16 ms and 32 ms with a constant voice weight. At 48 ms, probe that subject for the first time. The shader's JS callback sees dt measured from the cue, because the CPU record's gpuSample hook only consults Reads, which has no sample for a constant weight. It should see the 16 ms since the hosted callback last sampled that subject.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts
- size: function
- cause: hosted sample clock not exposed to CPU records
- confidence: sure

## Seeking across a drop cannot restore the hosted subject's sample clock
- where: src/gpu/hosted.ts:251 (Hosted.drop)
- scenario: With history enabled and a shader still using a stand-in, sample a registered subject before and after time 32, drop it later, and seek back to 32. If the subject has only been sampled through the stand-in, its hosted clock is gone and the next callback counts dt from the cue. An undropped subject with the same sample history keeps its stepped time across that seek. The earlier subject life should recover its clock as Reads does for weight signals.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts
- size: design
- cause: drop deletes hosted clock without a history snapshot
- confidence: sure

## A stable registration keeps accumulating weak references to expired motion patches
- where: src/gpu/mirrors.ts:88 (Mirrors.of)
- scenario: Keep the same registered subjects in a long-lived GPU mix and cue a new spring for each successive interaction. After completed voices and their patches are collected, one WeakRef wrapper per spring remains strongly held in motions. Neither ordinary frame placement nor clear sweeps them, so memory grows with total interactions until registration changes.
- evidence: read
- severity: medium
- size: function
- cause: dead weak references swept only on registration changes
- confidence: sure

## Removing a subject from one GPU mix evicts another mix's shared first stretch
- where: src/gpu/mirrors.ts:143 (Mirrors.relist)
- scenario: Cue the same spring on two mixes using the same subject, with a from initializer that reads the subject's current position. Both GPU mixes fold without a CPU probe, so the spring still has only a cached first stretch. Change the position field and unregister the subject on the first mix. This deletes the spring's cached stretch globally and the second mix rebuilds it from the new position even though its registration and voice never changed. Its subject should retain the first stretch.
- evidence: read
- severity: medium
- size: design
- cause: registration cleanup ignores other sides using a shared motion
- confidence: sure

## The native values budget rules out shaders whose hosted rows fit
- where: src/gpu/prepare.ts:52 (roomOf)
- scenario: Use a compiled stand-in on a device with a 128 MiB storage binding limit and cue two new authored shaders writing the same channel on a small subject list. Each binds a 72 MiB lookup table. Admission removes the channel when the second native table makes their combined values exceed the limit. The stand-in needs only the masks and a few per-subject values because the JS callbacks already hold the tables, so it could still fold the channel.
- evidence: read
- severity: low
- fix: src/gpu/side.ts, src/gpu/eligible.ts
- size: design
- cause: admission charges native storage before considering hosted placement
- confidence: sure

## The hosted shader skips the subject-specific host lookup
- where: src/gpu/hosted.ts:167 (Hosted.values)
- scenario: Use the subject-specific Mixer.hostFor pattern from test/rest.test.ts with a GPU shader whose JS callback reads the active flag from setting.host and whose WGSL reads the corresponding subject field. CPU probes resolve the host for each subject. A stand-in reads the shared voice setting before looping, so it uses an undefined or previously sampled subject's host and can throw or write the wrong value.
- evidence: read
- severity: low
- size: line
- cause: hosted callback setup bypasses hostFor
- confidence: sure

## Files read

src/gpu/hosted.ts
src/gpu/lay.ts
src/gpu/mirrors.ts
src/gpu/prepare.ts

<!-- done: 6 findings, files read: 4 -->
