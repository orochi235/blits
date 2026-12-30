## Owner handles expose motion methods that always throw
- where: src/types/voice.ts:525 (OwnerHandle)
- scenario: Create a plain owner with mix.owns and call owner.to(subject, 100), owner.push(subject, 100), or owner.set(subject, 100). All three typecheck through Handle, but the owner has no motion patch and each call throws. The owner type should expose only controls applicable to an owner.
- evidence: read
- severity: medium
- fix: src/types/voice.ts, src/types/arc.ts, src/types/show.ts, src/types/mix.ts
- size: design
- cause: owner inherits motion-only controls
- confidence: sure

## The subject-fade type accepts an absent subject from a lookup
- where: src/types/voice.ts:620 (SubjectFade.subject)
- scenario: A host using the default unknown subject type passes handle.fade({ subject: selection.get(id), over: 100 }) after a selection has been removed. The lookup can return undefined, which SubjectFade permits, but handleFade throws for the explicitly supplied field. The fade type should require a defined subject, while preserving valid falsy subjects.
- evidence: read
- severity: low
- size: design
- cause: subject type includes explicitly forbidden undefined
- confidence: sure

## A store following the load contract can discard the snapshot a numbered seek needs
- where: src/types/history.ts:60 (HistoryStore.load)
- scenario: Page an accumulator's snapshot at mix time 400, then pause at 480. Select an early frame at 480 with no snapshot of its own, and let a later paused frame write a new snapshot at 480, for example after rebuilding the handle's state. Resume and let all those frames page out. The documented prepare(480) followed by seek({ frame: early }) loads the later 480 snapshot under the documented timestamp filter and omits the 400 snapshot. Restore rejects the later snapshot by sequence, leaving it without the earlier state it needs.
- evidence: read
- severity: medium
- fix: src/types/history.ts, src/types/mix.ts, src/types/transport.ts, src/engine/history/paging.ts
- size: design
- cause: timestamp-only lower bound for sequence-sensitive restoration
- confidence: sure

## A forward stagger can keep sampling a finished subject past its promised last frame
- where: src/types/voice.ts:187 (VoiceSpec.stagger)
- scenario: Cue a 100 ms function patch that computes position from setting.elapsed, naming two subjects staggered at 0 and 100 ms. At mix time 150 the first subject is documented to hold its frame from 100 while the other finishes. Without freeze: 'after', shownAt leaves its raw time at 150. The phase clamps to 1 but contribution passes 150 to setting.elapsed, so the subject keeps moving. A stateful patch can also continue stepping past that subject's endpoint.
- evidence: read
- severity: medium
- fix: src/engine/voice/voice.ts, src/engine/fold/contribution.ts, src/values/motion/easing/velocity.ts
- size: design
- cause: finite-pass hold clamps phase only
- confidence: sure

## The remap documentation conflates clamped phase with elapsed source time
- where: src/types/voice.ts:174 (VoiceSpec.remap)
- scenario: Cue a 100 ms function patch with remap.window [0, 200]. At 150 ms the patch sees phase 1 but setting.elapsed 150. The VoiceSpec description says the patch is held to its pass and setting.elapsed is that same time, leading a caller to expect 100. Setting and Patch.velocity explicitly describe the unclamped source time that the implementation supplies.
- evidence: read
- severity: low
- size: line
- cause: one sentence describes two different clock readings
- confidence: sure

## Widening an owner handle makes unsupported fades typecheck
- where: src/types/voice.ts:525 (OwnerHandle.fade)
- scenario: Put the results of mix.owns and mix.cue in a Handle array for a group-level control. Calling h.fade({ at: 'rest' }) on each typechecks because OwnerHandle extends Handle, but the owner entry throws. The same happens for a subject-only fade. The shared handle type needs to expose the common whole-voice fade or preserve the distinction when accepting the wider options.
- evidence: read
- severity: medium
- fix: src/types/voice.ts, src/types/mix.ts
- size: design
- cause: subtype narrows a bivariant method parameter
- confidence: sure

## A limited arc patch can be paired with subjects outside its input type
- where: src/types/voice.ts:347 (Limited)
- scenario: In a mix whose subjects are image layers and text layers, put a patch that reads subject.text.length in an arc's active part and set subjects to an image layer. The limited branch accepts the narrower Patch via method bivariance and checks subjects only as members of the full mix union. The arc reaches the named image layer and the patch throws on the first read. The limited spec should tie its subject list or type guard to the patch's input type.
- evidence: read
- severity: medium
- fix: src/types/voice.ts, src/types/arc.ts, src/types/show.ts, src/types/mix.ts
- size: design
- cause: authoring branch erases the relationship between patch and filter
- confidence: sure

## Files read

src/types/history.ts
src/types/voice.ts

<!-- done: 7 findings, files read: 2 -->
