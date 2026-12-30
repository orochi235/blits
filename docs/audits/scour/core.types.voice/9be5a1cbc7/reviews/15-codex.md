## Arc and show voice restrictions can admit subjects the patch cannot read
- where: src/types/voice.ts:347 (Limited)
- scenario: In a mix of text and image subjects, build a text patch whose at callback reads subject.text.length. Use it in an arc part with subjects containing the image subject. Limited's fallback compares Patch methods bivariantly and checks the subject list against the entire mix union, so the part typechecks. When the arc probes the image, the text patch throws. The patch and the restriction should be checked against the same narrowed subject type, as they are for a direct cue.
- evidence: read
- severity: medium
- fix: src/types/arc.ts, src/types/show.ts, src/types/mix.ts
- size: design
- cause: the restricted patch falls back to bivariant Patch without relating its subject to the restriction
- confidence: sure

## Owner specs accept a ballast flag that the parent fit always discards
- where: src/types/voice.ts:403 (OwnerSpec)
- scenario: Nest an owner, arc, or span inside a budgeted span and give the nested owner ballast: true. The spec accepts the flag through SpanHints, but planFit forces ballast false for children that hold voices, so the flag can never influence the fit. The owner spec should reject the flag at compile time, consistent with the rule that an owner is never skipped.
- evidence: read
- severity: low
- fix: 
- size: design
- cause: owners inherit a skip hint that applies only to leaf voices
- confidence: sure

## A function patch reports velocity while a staggered subject holds its last frame
- where: src/types/voice.ts:729 (Handle.read)
- scenario: Cue a 100 ms function patch that moves linearly and reports a constant nonzero velocity. Name two subjects and stagger one by 80 ms. On successive frames between 100 and 180 ms, the earlier subject holds the last pose while the other finishes. handle.read on the earlier subject returns the last pose but still reports the patch's nonzero velocity. fnRead only zeros velocity after the end for a remap or freeze-after, so the read disagrees with the held pose.
- evidence: read
- severity: medium
- fix: src/values/motion/easing/velocity.ts
- size: line
- cause: the end-of-pass speed check omits an ordinary stagger hold
- confidence: sure

## The played promise documentation omits how owner handles resolve
- where: src/types/voice.ts:760 (Handle.played)
- scenario: Cue a plain owner with two finite child voices and await the owner's played promise. It resolves true when both children have played, although the owner itself has no passes. The inherited documentation describes only a finite voice's last pass and its stagger, leaving out the owner's completion rule.
- evidence: read
- severity: low
- fix: 
- size: line
- cause: owner handles inherit the leaf voice's promise documentation
- confidence: sure

## Files read
src/types/history.ts
src/types/voice.ts

<!-- done: 4 findings, files read: 2 -->
