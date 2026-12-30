## Arc and show entries can pass the wrong subject type to a narrow patch
- where: src/types/voice.ts:347 (Limited)
- scenario: In a mix with text and image subjects, put a patch whose subject is the text variant in an arc's active part and give it the image subjects from the same scene. The narrow patch is accepted through the bivariant Patch methods, and the subjects are checked independently against the full union. Probing an image can then throw in the patch when it reads the text field. The entry should be rejected by the same subject compatibility check used for cue.
- evidence: read
- severity: medium
- fix: src/types/arc.ts, src/types/show.ts, src/types/mix.ts
- size: design
- cause: patch and selector subject types are checked independently
- confidence: sure

## Widening an owner to Handle permits fades that throw
- where: src/types/voice.ts:525 (OwnerHandle)
- scenario: Put the handles from owns and cue in one Handle array and fade each at rest, or fade an individual subject on each. Both calls typecheck, but the owner throws from VoiceHandle.fade. The handle type should require callers holding either kind to distinguish them before requesting a fade that only a voice supports.
- evidence: read
- severity: medium
- size: design
- cause: owner handle inherits an incompatible fade contract
- confidence: sure

## The replacement documentation promises a preview that mix.velocity does not give
- where: src/types/voice.ts:257 (VoiceSpec.replaces)
- scenario: Sync a mix and cue a tagged spring with initial velocity 400 for a named subject. Before probing, ask mix.velocity for that subject, tag and channel, then cue a replacement spring with initial velocity zero. The query returns undefined, but the replacement inherits 400. The replaces documentation says both read the same sum, so code using the query to preview the handoff gets the wrong answer.
- evidence: read
- severity: medium
- size: line
- cause: documentation omits the replacement-only first-frame read
- confidence: sure

## The paging docs hide the key that distinguishes scoped host snapshots
- where: src/types/history.ts:113 (Paged.voice)
- scenario: Use the sequence in test/engine/mix/touch.test.ts's scoped host paging test, with a store that omits voice from the key for host records as the field documentation implies. The mix-wide host snapshot and touch(undefined) snapshot share mix, stream, subject and seq. The store overwrites one with the other, so after prepare the unit and untouched subjects can no longer both recover the values they read. Host record keys must preserve the voice field, which is 0 for scoped snapshots and absent for mix-wide snapshots.
- evidence: read
- severity: medium
- size: line
- cause: documented host record identity omits its scope discriminator
- confidence: sure

## Files read

src/types/history.ts
src/types/voice.ts

<!-- done: 4 findings, files read: 2 -->
