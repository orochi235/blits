## Placement accepts two boundaries on the same side
- where: src/types/place.ts:128 (Placement)
- scenario: A caller combines reusable placement fragments into `{ start: 100, in: 150 }` or `{ out: 500, end: 600 }`. Both typecheck as a Placement and can be passed to cue, where checkPlacement throws. The type can represent the documented alternatives separately so the conflict is caught when composing the placement.
- evidence: read
- severity: low
- fix: src/show.ts, src/engine/mix/describe.ts
- size: design
- cause: independent optional fields for mutually exclusive boundaries
- confidence: sure

## KindCue accepts scheduling combinations play rejects
- where: src/types/show.ts:56 (KindCue)
- scenario: A show editor adds `end: 500` to a cue with `length: 500` or with `freeze: 'after'`. The resulting cue still typechecks, but play's preflight rejects the entire show. The constraints documented on length, end and freeze can be expressed by variants of KindCue.
- evidence: read
- severity: low
- size: design
- cause: independent optional fields for incompatible scheduling modes
- confidence: sure

## ArcVoice allows an ordinary voice spec whose placement the arc discards
- where: src/types/arc.ts:9 (ArcVoice)
- scenario: A caller reuses a typed `VoiceSpec` with `start: 300` and `freeze: 'after'` as an arc's enter part. Structural assignment to ArcVoice succeeds. The arc overwrites both fields with its own start and freeze. If the reused spec carries an anchored start instead, that anchor survives the spread and collides with the generated start. Explicitly forbidding the placement and freeze fields would catch both uses at the call site.
- evidence: read
- severity: low
- size: design
- cause: Omit permits extra fields on structurally assigned objects
- confidence: sure

## The outline drops a layered show cue's end dependency
- where: src/types/outline.ts:66 (OutlineVoice.anchor)
- scenario: Play a named two-layer cue and a second cue anchored after it. The named boundary voice has an end anchor that waits for both layers. describe() strips that end in copyPlacement, so an outline consumer can see the second cue depend on the boundary but cannot see the boundary depend on either layer.
- evidence: read
- severity: low
- fix: src/engine/mix/describe.ts, src/show.ts
- size: design
- cause: internal layer selectors have no representation in the outline
- confidence: sure

## The show easing docs rule out an endless patch that play accepts
- where: src/types/show.ts:78 (KindCue.ease)
- scenario: Play a cue with `ease: 'ease-in'` whose kind returns an endless function patch with no remap window. The field says the patch must have finite positive duration or a window. eased() instead leaves the patch unchanged and play succeeds at phase zero, the behavior covered by test/values/motion/show.test.ts. Piece.ease repeats the same requirement.
- evidence: read
- severity: low
- size: line
- cause: the documented remap prerequisite omits the phase-zero fallback
- confidence: sure

## Kind accepts a bare patch that requires a different host type
- where: src/types/show.ts:179 (Kind)
- scenario: Reuse a kind that returns a patch reading `setting.host.label.toUpperCase()` and declares `reads: ['label']`. Its bare patch return type fits a Kind for a mix whose host has `label: number`, because the return erases H. Cue validation finds the field by name and the first probe throws. The kind's bare patch return should preserve the mix's host type.
- evidence: read
- severity: medium
- fix: src/show.ts
- size: line
- cause: host type erased from bare patch return
- confidence: sure

## A show cue's after-freeze is silently ignored for motions
- where: src/types/show.ts:85 (KindCue.freeze)
- scenario: A show asks for `freeze: 'after'` and `length: 500` on a cue whose kind returns a tween. playKind treats the cue as frozen when it chooses placement, so it drops the length-based end and forwards freeze to the voice. The voice explicitly ignores freeze for motions. The cue should either honor its stated freeze or specify the motion exception and keep placement consistent with the effective freeze.
- evidence: read
- severity: low
- fix: src/show.ts
- size: function
- cause: end scheduling uses requested freeze while the voice uses effective freeze
- confidence: sure

## ArcCue permits a show cue with no playable part
- where: src/types/show.ts:109 (ArcCue)
- scenario: A show editor deletes the last active layer and keeps `{ name: 'intro', active: [] }`, or retains the cue with only its base fields. Either typechecks as a Cue, but play rejects the show in preflight. A required nonempty part in each ArcCue variant would express the documented constraint.
- evidence: read
- severity: low
- size: design
- cause: every part is optional and each layer list can be empty
- confidence: sure

## Files read

src/types/arc.ts
src/types/outline.ts
src/types/place.ts
src/types/show.ts
<!-- done: 8 findings, files read: 4 -->
