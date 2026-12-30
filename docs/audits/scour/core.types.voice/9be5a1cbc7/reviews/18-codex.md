## Upcasting an owner to a handle exposes fades that always throw
- where: src/types/voice.ts:525 (OwnerHandle)
- scenario: Put the handles returned by `mix.owns` and `mix.cue` in a `Handle<Subject>[]` to mute a group of performances at rest. Calling `fade({ at: 'rest' })` on each handle typechecks, but the owner throws and the walk stops. The shared handle type should expose only fades both kinds support, with the other forms available after narrowing to an ordinary voice.
- evidence: read
- severity: medium
- fix: src/types/mix.ts, src/engine/voice/handle.ts
- size: design
- cause: inherited method accepts a broader argument than the owner implements
- confidence: sure

## Arc and show subject lists can admit subjects the patch cannot read
- where: src/types/voice.ts:347 (Limited)
- scenario: In the mixed dog/cat setup from `test/strict-types.test.ts`, change the arc part from `{ patch: barks, subjects: [dog] }` to `{ patch: barks, subjects: [cat] }`. The narrow-patch branch of `Limited<Animal, Pose>` still accepts the part because it types the list as `readonly Animal[]` independently of the patch. The arc then calls the dog patch on the cat, where `bark` is missing. The equivalent direct cue already fails at compile time.
- evidence: read
- severity: medium
- fix: src/types/arc.ts, src/types/show.ts, src/types/mix.ts
- size: design
- cause: the limited patch and its subject restriction lose their shared subject type
- confidence: sure

## The archive schema omits the key used for per-subject host touches
- where: src/types/history.ts:113 (Paged.voice)
- scenario: Implement a history store with a composite key that omits the voice field for `host` rows as documented. Call `mix.touch(subject)` on an old frame whose patches read host fields, let that frame page out, then prepare and seek to it. The engine writes the per-subject host records with `voice: 0` and only restores them as subject touches when that field survives. A store that normalizes the documented host row shape drops that discriminator, and the historical subject-specific host values are not restored.
- evidence: read
- severity: low
- fix: src/types/history.ts
- size: line
- cause: the public field contract excludes a sentinel used by the paging protocol
- confidence: sure

## Widening an arc handle lets it typecheck as a cue owner
- where: src/types/voice.ts:307 (VoiceSpec.owner)
- scenario: Pass the result of `mix.arc(...)` to a helper taking `OwnerHandle<Subject>` that cues a child with `mix.cue({ patch, owner })`. The helper and its call both typecheck because widening erases `release`, so the optional `release?: never` constraint no longer distinguishes the arc. `holderOf` then throws because arcs accept only the parts supplied to `mix.arc`. The parent type should positively identify handles that accept separately cued children.
- evidence: read
- severity: low
- fix: src/types/arc.ts, src/types/mix.ts, src/engine/voice/handle.ts
- size: design
- cause: a negative structural constraint disappears when the handle is upcast
- confidence: sure

## Files read

src/types/history.ts
src/types/voice.ts

<!-- done: 4 findings, files read: 2 -->
