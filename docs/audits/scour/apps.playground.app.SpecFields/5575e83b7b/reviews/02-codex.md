## The anchor menu offers targets outside the scope of a plain name
- where: apps/playground/src/app/AnchorRow.tsx:20 (AnchorRow)
- scenario: Put A in an owner and leave B as the only other voice at the score root. The row identifies B as “it” and inserts a plain-name anchor after B, which searches A's siblings and cannot resolve B. The menu should offer a resolvable target.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/groups.ts
- size: function
- cause: target discovery checks score and ancestry but ignores sibling scope
- confidence: sure

## The anchor menu disables presets that need no other voice
- where: apps/playground/src/app/AnchorRow.tsx:44 (AnchorRow)
- scenario: Edit the only voice in a score. “start at 1 s, be gone by 3 s” is unavailable even though it requires no other voice and the same placement works when typed by hand.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/anchor.ts
- size: function
- cause: menu-wide target requirement applied to independent presets
- confidence: sure

## The anchor menu can take a span child out of playback
- where: apps/playground/src/app/AnchorRow.tsx:49 (AnchorRow)
- scenario: Put two voices in a span, select one and use “start after it ends”. The row writes a start anchor and the composition compiler refuses to cue the child because the span sets its start. The menu should only offer placements the child can use.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/anchor.ts
- size: function
- cause: span ownership only affects the hint
- confidence: sure

## Re-inserting the saved anchor can leave rejected text displayed as valid
- where: apps/playground/src/app/AnchorRow.tsx:23 (AnchorRow)
- scenario: Insert “start with it”, replace its JSON with an unmatched brace, and press Enter. Insert “start with it” again. The error clears, but the input still displays the brace because its saved value string did not change and the draft only resets when that string changes. The field should show the newly inserted anchor.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ExprInput/ExprInput.tsx, apps/playground/src/widgets/draft.ts
- size: function
- cause: explicit replacement relies on a changed saved value to reset the draft
- confidence: sure

## Blend stop readouts include voices that never enter the blend
- where: apps/playground/src/app/BlendField.tsx:28 (BlendRow)
- scenario: Blend three voices, then rename the middle voice to the first one's name. The compiler excludes the duplicate and cues two members. The last member still shows “stop 3 of 3” and the excluded voice still claims to have a full-weight stop at 0.50. The readout should reflect the actual cued members.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/cueGroups.ts, apps/playground/src/app/VoicePanel.tsx
- size: design
- cause: stop display uses all role members while cueing filters rejected members
- confidence: sure

## The fit menu marks a saved default pipeline as custom when steps have extra fields
- where: apps/playground/src/app/FitSteps.tsx:37 (same)
- scenario: Open a shared span whose fit is [{"kind":"condense","cap":2},{"kind":"shed"}]. The loader accepts the extra property and the compiler executes the default pipeline, but the preset menu displays “custom”. Matching should use the fields the fit compiler reads.
- evidence: read
- severity: low
- fix:
- size: function
- cause: preset comparison includes fields ignored by the fit compiler
- confidence: sure

## The level weight preset makes the selected voice silent in the default composition
- where: apps/playground/src/app/WeightField.tsx:9 (PRESETS)
- scenario: Open Stagger Wave, switch a voice's weight to signal and insert “follow a level”. The preset selects “mouse”, which is absent from the composition, so the signal reads zero and there is no corresponding level to move. The preset should reference an available level or be unavailable until one exists.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: fixed level name regardless of composition
- confidence: sure

## One pending numeric burst can prevent another history from settling
- where: apps/playground/src/app/drafting.ts:28 (settleOnEnd)
- scenario: Two mounted playgrounds or two consumers of burstOf draft edits in separate histories before either settles. Releasing the key or waiting for timeout settles only the first history. The second edit remains pending, so undo drops it and redo cannot restore it. Each history must settle its own edits.
- evidence: read
- severity: low
- fix:
- size: function
- cause: singleton timer retains the first history's callback
- confidence: sure

## Unrelated key releases split a held spinner edit into multiple undo steps
- where: apps/playground/src/app/drafting.ts:21 (settleOnEnd)
- scenario: During a spinner's held pointer press, press and release Shift, then keep holding the spinner until it repeats again. The Shift keyup settles the first part and subsequent repeats form another undo step. Undo should revert the whole held spinner edit in one step.
- evidence: read
- severity: low
- fix:
- size: design
- cause: window keyup listeners settle on every key
- confidence: sure

## Canceling invalid anchor text leaves its error on the restored value
- where: apps/playground/src/app/AnchorRow.tsx:36 (AnchorRow)
- scenario: Start with a valid anchor, enter invalid JSON, and press Enter to show the error. Press Escape. The input restores the valid saved JSON but still renders the rejected draft's error and invalid state. Canceling should clear that error.
- evidence: read
- severity: low
- fix: apps/playground/src/app/SpecFields.tsx, apps/playground/src/widgets/ExprInput/ExprInput.tsx
- size: function
- cause: draft cancellation does not clear the anchor row's validation state
- confidence: sure

## Files read
apps/playground/src/app/AnchorRow.tsx
apps/playground/src/app/BlendField.tsx
apps/playground/src/app/FitSteps.tsx
apps/playground/src/app/Group.module.css
apps/playground/src/app/PanelTabs.module.css
apps/playground/src/app/PanelTabs.tsx
apps/playground/src/app/SpecFields.tsx
apps/playground/src/app/WeightField.tsx
apps/playground/src/app/drafting.ts

<!-- done: 10 findings, files read: 9 -->
