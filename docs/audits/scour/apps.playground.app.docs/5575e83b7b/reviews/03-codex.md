## Losing the stage selection turns a subject-only fade into a whole-voice fade
- where: apps/playground/src/app/FadeControls.tsx:116 (fadeOptions)
- scenario: Enable “only the picked subject”, then clear the stage selection and click fade. The toggle becomes disabled while remaining checked, and the timing rows remain hidden. The action falls through to the whole-voice options, potentially using a previously selected schedule, when it should wait for a subject or visibly reset to whole-voice mode.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/LivePanel.tsx
- size: function
- cause: stale subject-only selection with a whole-voice fallback
- confidence: sure

## A zero live duration uses the voice's default mute fade
- where: apps/playground/src/app/LiveMix.tsx:31 (LiveMix)
- scenario: A voice has a 500 ms fade-out. Enter 0 in the live duration field and click mute. The field converts 0 to undefined, so the voice fades for 500 ms just as if the field were blank. Zero should reach mute as an explicit immediate fade.
- evidence: read
- severity: medium
- size: line
- cause: zero conflated with a cleared field
- confidence: sure

## Resuming within the final frame rewinds the score
- where: apps/playground/src/app/usePlayback.ts:44 (play)
- scenario: Pause a 2,000 ms score, scrub to 1,990 ms, then press Play. The hook seeks to zero even though the score has yet to reach its end. It should resume at the scrubbed position. This also applies when stepping to within one frame of the end.
- evidence: read
- severity: medium
- size: line
- cause: end detection uses a one-frame tolerance on explicit resume
- confidence: sure

## Fade duration and deadline cannot be switched back to auto
- where: apps/playground/src/app/FadeControls.tsx:42 (fadeNodes)
- scenario: Open the live fade panel and follow the tooltip to click the over label. The duration initially uses blits' default internally, but its row shows a numeric value and offers no auto toggle. Editing pins the value, after which the label cannot restore the default. Deadline has the same problem in at-rest mode. Labkit ignores auto flags for leaves that did not opt into auto.
- evidence: read
- severity: medium
- size: line
- cause: fade schema leaves omit auto capability
- confidence: sure

## Live retarget expressions read the old value after moving a level slider
- where: apps/playground/src/app/AimField.tsx:57 (AimField)
- scenario: Author a level x with value 0, move its transport slider to 1, and retarget an offset with `(s) => [100 * level('x')(s), 0]`. The retarget sends [0, 0] while the transport shows 1 and the running mix's level signal reads 1. The live expression should use the slider value in force.
- evidence: read
- severity: medium
- size: function
- cause: aim rebuilds the scope from authored levels alone
- confidence: sure

## A sparse target bypasses validation and sends an undefined coordinate
- where: apps/playground/src/app/AimField.tsx:44 (aimOf)
- scenario: Enter `(s) => [100, ,]` as an offset retarget. Its length is two, but the validator's every call skips the empty slot. The handle spreads the array into a target with an undefined second coordinate and accepts its axis count. The invalid coordinate goes into the motion instead of showing the field's “takes 2 numbers” error.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/spec.ts
- size: function
- cause: sparse array holes skip the numeric predicate
- confidence: sure

## A rejected aim sets the live-changes badge without changing any subject
- where: apps/playground/src/app/AimField.tsx:59 (AimField)
- scenario: With no live changes in force, enter `(s) => 100` as an offset retarget. The field reports that the target needs two numbers and rejects every result, but still calls Player.live, which sets the live-changes flag after all callbacks skip every subject. Only the field error should change.
- evidence: read
- severity: low
- size: line
- cause: all-skipped result treated as an applied live action
- confidence: sure

## The animation frame implements score looping with modulo and loses time across multiple laps
- where: apps/playground/src/app/usePlayback.ts:34 (usePlayback)
- scenario: Give the score a 10 ms length and play it at 4×. A normal 16 ms frame crosses six laps, but the callback reduces the clock modulo 10 and tells Player.lap to account for just one lap. The plot's running sample time loses five laps. CLAUDE.md also assigns looping motion to blits' cues and loop settings and limits frame callbacks to syncing, probing, and drawing.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/player.ts
- size: design
- cause: loop boundaries implemented as frame-loop math
- confidence: sure

## Files read

apps/playground/src/app/AimField.tsx
apps/playground/src/app/FadeControls.tsx
apps/playground/src/app/FitReadout.tsx
apps/playground/src/app/LiveMix.tsx
apps/playground/src/app/LivePanel.tsx
apps/playground/src/app/MixPanel.tsx
apps/playground/src/app/SpanFields.tsx
apps/playground/src/app/Transport.tsx
apps/playground/src/app/docs.ts
apps/playground/src/app/usePlayback.ts
<!-- done: 8 findings, files read: 10 -->
