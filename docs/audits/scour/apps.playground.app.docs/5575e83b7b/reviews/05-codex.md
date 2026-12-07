## A picked-subject fade can fade the entire voice after the pick is cleared
- where: apps/playground/src/app/LivePanel.tsx:84 (LivePanel)
- scenario: Enable “only the picked subject,” then clear the stage selection and press Fade. The subject-only flag remains set, its timing controls stay hidden, and fadeOptions falls through to a whole-voice fade. The action should be unavailable until a subject is picked or subject-only mode is turned off.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/FadeControls.tsx
- size: function
- cause: retained subject-only state with whole-voice fallback
- confidence: sure

## Zero in the live duration field invokes the voices' default mute fades
- where: apps/playground/src/app/LiveMix.tsx:31 (LiveMix)
- scenario: Give an audible voice a 500 ms fade.out, enter 0 in the live over field, and press Mute. The number is discarded, so App passes undefined and the voice fades for 500 ms. An explicit zero should mute immediately, while clearing the field should use the voice's default.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: zero duration converted to an omitted option
- confidence: sure

## Rise does not reverse a picked-subject fade
- where: apps/playground/src/app/FadeControls.tsx:98 (fadeNodes)
- scenario: Select a subject, enable subject-only fade, start a long fade, and press Rise while the subject is still fading. The controls present Rise as the reversal, but Handle.rise only reverses whole-voice fades and leaves the subject's ramp running. The panel should indicate that Rise applies only to whole-voice fades.
- evidence: read
- severity: low
- fix: apps/playground/src/app/LivePanel.tsx
- size: function
- cause: shared Rise action for two different fade scopes
- confidence: sure

## Live retarget expressions ignore the current level sliders
- where: apps/playground/src/app/AimField.tsx:56 (AimField)
- scenario: Set a composition level named distance to 10, move its transport slider to 40, then retarget a scalar spring with level('distance'). The new expression scope reads 10 from the composition although the running mix and slider read 40. Live retarget and push should evaluate against the levels in force.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: live expression compiled with authored level values
- confidence: sure

## Live handle edits leave the stage stale while playback is paused
- where: apps/playground/src/app/LivePanel.tsx:63 (LivePanel)
- scenario: Pause with a visible voice, then set its weight to zero or seek its handle to a different pose. The handle changes and the frame counter redraws the stage, but Player.live never refreshes the cached stage columns and the paused playback loop does not sync. The stage keeps showing the old pose until another operation refreshes it. The live action should refresh the displayed pose at the held time.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/player.ts
- size: function
- cause: handle mutation followed by redraw without sampling
- confidence: sure

## Resuming within the final frame restarts the composition early
- where: apps/playground/src/app/usePlayback.ts:44 (usePlayback)
- scenario: In a 1,000 ms composition, pause and scrub to 990 ms, then press Play. The resume handler seeks to zero because 990 is within one nominal frame of the end. Playback should resume at 990 ms and restart only after reaching the end.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: end test subtracts one full frame
- confidence: sure

## Playback wraps the score in animation-frame math and loses elapsed laps
- where: apps/playground/src/app/usePlayback.ts:34 (usePlayback)
- scenario: Loop a 20 ms composition and let one frame advance the transport from 0 to 55 ms. The frame callback computes a 15 ms remainder but passes only one 20 ms lap to Player.lap. The plot's accumulated timestamp is 20 ms short. CLAUDE.md also requires blits to own demo looping instead of computing it in the draw loop.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/player.ts
- size: design
- cause: frame callback reduces multiple crossed boundaries to one lap
- confidence: sure

## Toggling mix timing options off and on discards their configured values
- where: apps/playground/src/app/MixPanel.tsx:75 (MixPanel)
- scenario: Set a fixed interval of 10 ms or a dt cap of 25 ms, then toggle the corresponding option off and back on. The panel discards the previous number and re-enables stepping at the default frame interval or the cap at 50 ms. Re-enabling should reuse the chosen value.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/composition.ts, apps/playground/src/blits/compile.ts, apps/playground/src/blits/load.ts
- size: design
- cause: enabled state and interval share a single setting
- confidence: sure

## Live rate inputs lose focus whenever a running ramp changes the displayed rate
- where: apps/playground/src/app/LivePanel.tsx:71 (LivePanel)
- scenario: Start a two-second rate ramp and focus a rate input to override it. Each tick that changes the rounded rate changes the section label. Labkit uses that label as the React key, so it unmounts the focused field, losing focus and any uncommitted input. The live readout should update without replacing the controls.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: mutable rate readout used as section identity
- confidence: sure

## Live controls cannot reverse an ordinary owner
- where: apps/playground/src/app/LivePanel.tsx:68 (LivePanel)
- scenario: Create an owner group with children, enter live mode, and try to set or ramp its rate to -1. Both fields have a minimum of zero for every group, although ordinary owners support negative rates and their authored rate field accepts them. The live lower bound should apply only to spans.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: owner and span rates treated as the same
- confidence: sure

## Playback continues syncing in an unfocused window
- where: apps/playground/src/app/usePlayback.ts:20 (usePlayback)
- scenario: Start playback, then focus another window while the playground remains visible. Its animation callbacks keep syncing and the score advances. The demo loop in CLAUDE.md stops on blur and rebases on focus. A score that seeks backward should use the rule's settle-false path to preserve its tape.
- evidence: read
- severity: low
- fix:
- size: function
- cause: frame scheduling ignores window focus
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

<!-- done: 11 findings, files read: 10 -->

