## The fade panel accepts a duration that an at-rest fade discards
- where: apps/playground/src/app/FadeControls.tsx:44 (fadeNodes)
- scenario: On a voice, choose “at rest, per subject”, take “over” out of auto, enter 500 ms, and press fade. The duration remains editable but fadeOptions sends only at and the optional deadline. VoiceFade forbids over in this mode, so the panel should indicate that the duration applies to rise only while this fade mode is selected.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: shared fade and rise duration lacks a mode-specific applicability cue
- confidence: sure

## Fade option tooltips look up keys the docs generator never emits
- where: apps/playground/src/app/FadeControls.tsx:25 (described)
- scenario: Generate docs as the playground README describes and open the fade panel. The tooltips for when and picked subject have no engine description, and over and deadline show only the auto note. The generator follows FadeOptions' references by reading their immediate children, but VoiceFade is itself a union alias and SubjectFade is the only reference with immediate members. The resulting lookup cannot supply the VoiceFade at or deadline comments.
- evidence: read
- severity: low
- fix: apps/playground/scripts/docs.mjs
- size: function
- cause: TypeDoc member collection stops at referenced union aliases
- confidence: likely

## The shared duration field promises an immediate mute when blank
- where: apps/playground/src/app/LiveMix.tsx:29 (LiveMix)
- scenario: Give a voice a 500 ms fade.out, clear the live over field, and click mute. The field displays “at once”, but App passes undefined to mute and the voice fades over its own 500 ms. The placeholder should communicate the distinct defaults for rate and mute.
- evidence: read
- severity: low
- fix:
- size: line
- cause: shared control presents only the rate default
- confidence: sure

## A live aim using around returns zero for every subject unless the composition already uses around
- where: apps/playground/src/app/AimField.tsx:60 (AimField)
- scenario: On an offset spring in an ordinary composition with no authored around expression, move the pointer over a subject and retarget with s => [100 * around(4)(s), 0]. The input compiles and reports success but sends [0, 0] even to the subject under the pointer. compile only plots positions when it sees around in the composition, and the engine's around signal returns zero on an unplotted mix. The live expression never reaches that detection.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/player.ts, apps/playground/src/blits/compile.ts
- size: function
- cause: position setup scans authored code only
- confidence: sure

## Clicking push again while a changed expression is pending can apply two pushes
- where: apps/playground/src/app/AimField.tsx:80 (AimField)
- scenario: Commit a glide push, edit the expression to a new nonzero velocity, and click “push again” before idle commit fires. The button is already enabled from the previous committed expression. Moving focus to it commits the edit on blur and pushes, then its click pushes again. A single button press should issue one push.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ExprInput/ExprInput.tsx
- size: function
- cause: blur and click both execute the live action
- confidence: likely

## The Live panel claims a completed voice changed when its handle ignored the action
- where: apps/playground/src/app/LivePanel.tsx:60 (LivePanel)
- scenario: With no live changes in force, let a finite voice finish, select it, enable live mode, and press Set on its rate row. The retained handle has state done and ignores the ramp, but the enabled control calls Player.liveRate, which sets livened and makes the transport claim there are live changes in force. The completed handle should be visibly unavailable for writes.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: handle existence is treated as writability
- confidence: sure

## The mix panel carries a previous composition’s timing values into a newly opened composition
- where: apps/playground/src/app/MixPanel.tsx:63 (MixPanel)
- scenario: Open a composition with a 10 ms fixed step and a 25 ms cap, then open a second composition with default mix settings. VoiceColumn keeps the same MixPanel mounted. The second composition displays the first one's 10 ms fixed step although playback uses 1000/60 ms, and switching the step off and back on installs 10 ms. Enabling the cap also picks up 25 ms from the other composition.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/VoiceColumn.tsx
- size: line
- cause: remembered toggle values have component lifetime across file opens
- confidence: sure

## An editable fixed-step value can be rounded up by the panel even though the same value works when loaded
- where: apps/playground/src/app/MixPanel.tsx:87 (MixPanel)
- scenario: Set up a stateful patch and try to configure a 0.5 ms integration step. The mix panel applies a 1 ms minimum, while a composition with mix.stepMs set to 0.5 loads and compiles at 0.5 ms. The same ordinary submillisecond integration interval should have the same result on both paths.
- evidence: read
- severity: low
- fix: apps/playground/test/docsControls.test.ts
- size: design
- cause: the editor and loader use different fixed-step input bounds
- confidence: sure

## Files read

apps/playground/src/app/AimField.tsx
apps/playground/src/app/FadeControls.tsx
apps/playground/src/app/LiveMix.tsx
apps/playground/src/app/LivePanel.tsx
apps/playground/src/app/MixPanel.tsx
apps/playground/src/app/Transport.tsx
apps/playground/src/app/docs.ts

<!-- done: 8 findings, files read: 7 -->
