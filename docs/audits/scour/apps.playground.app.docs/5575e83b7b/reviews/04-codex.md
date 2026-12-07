## Clearing the stage selection can turn a single-subject fade into a whole-voice fade
- where: apps/playground/src/app/FadeControls.tsx:116 (fadeOptions)
- scenario: Enable “only the picked subject,” then click empty stage space to clear the pick. The checkbox stays checked but disabled, the timing rows stay hidden, and pressing Fade schedules a whole-voice fade using the hidden timing settings. The single-subject action should require a picked subject.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/FadeControls.tsx, apps/playground/src/app/LivePanel.tsx
- size: function
- cause: missing subject falls through to whole-voice options
- confidence: sure

## Live retarget and push read authored levels after the user moves a level slider
- where: apps/playground/src/app/AimField.tsx:57 (AimField)
- scenario: With an authored level named gain at 1, move its transport slider to 2 and commit an offset retarget such as `(s) => [level('gain')(), 0]`. The expression sends an x target of 1 even though the running level reads 2. Pressing Retarget Again still sends 1.
- evidence: read
- severity: medium
- size: function
- cause: expression scope rebuilt from authored values only
- confidence: sure

## Setting the shared live duration to zero cannot mute immediately
- where: apps/playground/src/app/LiveMix.tsx:31 (LiveMix)
- scenario: With a voice that fades out over 500 ms, enter 0 in the live over field and press Mute. Zero is accepted by the field's minimum but sent as undefined, so the voice fades over 500 ms instead of muting at once.
- evidence: read
- severity: medium
- size: line
- cause: zero treated as a blank duration
- confidence: sure

## The fade duration and deadline cannot be switched back to Auto
- where: apps/playground/src/app/FadeControls.tsx:42 (fadeNodes)
- scenario: Open the live panel and enter a fade duration, or choose “at rest” and enter a deadline. The panel starts with those paths in its Auto set, but neither field opts into labkit Auto. Labkit ignores the initial marks for display, and the label offers no way to restore the library default after an edit, despite the tooltip and README instructions.
- evidence: read
- severity: medium
- size: line
- cause: numeric leaves lack the Auto opt-in
- confidence: sure

## The live motion inputs suggest invalid expressions for scalar and color voices
- where: apps/playground/src/app/AimField.tsx:73 (AimField)
- scenario: Select an opacity spring in live mode and enter the displayed example `(s) => [0, 40]`. The field refuses its own example because opacity takes one number. The analogous push example fails for a scalar glide, and both examples have too few components for color.
- evidence: read
- severity: low
- size: function
- cause: placeholders hard-code the offset channel's value shape
- confidence: sure

## Immediate live voice changes leave the paused stage showing the old pose
- where: apps/playground/src/app/LivePanel.tsx:63 (LivePanel)
- scenario: Pause with a visible voice, enable live mode, and set its weight to zero. The handle updates and the panel redraws, but the stage still draws Player.columns from the previous frame. The action only requests a React redraw, and pausing has stopped the sync that would repopulate those columns.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/LivePanel.tsx, apps/playground/src/blits/player.ts
- size: function
- cause: live actions redraw without sampling the modified mix
- confidence: sure

## The live status promises to preserve changes on a scrub that can drop them
- where: apps/playground/src/app/Transport.tsx:116 (Transport)
- scenario: With “transport.seek” selected, hold the mix from the debug panel, make a live weight change, and scrub backward on the score. The held transport refuses the seek and the player rebuilds by replay, dropping the weight change. The badge promised transport.seek would replay the change even though the selected strategy has a replay fallback.
- evidence: read
- severity: low
- size: line
- cause: badge describes the selected strategy as a guarantee
- confidence: sure

## Resuming from a pause during the final frame jumps back to the start
- where: apps/playground/src/app/usePlayback.ts:44 (usePlayback)
- scenario: Pause a 1,000 ms score at 990 ms and press Play. The resume handler seeks to 0 because the playhead is within one nominal frame of the end, even though the frame callback has yet to reach the end and playback should resume from 990 ms.
- evidence: read
- severity: medium
- size: line
- cause: frame-wide threshold for restarting completed playback
- confidence: sure

## Playground playback keeps advancing when its window loses focus
- where: apps/playground/src/app/usePlayback.ts:20 (usePlayback)
- scenario: Start playback, then bring another window to the foreground while the playground remains visible and receives animation frames. The callback continues syncing and can loop the score in the background. The repository's demo rules require playback to stop on blur and rebase on focus, with settling disabled when a demo seeks back through its tape.
- evidence: read
- severity: medium
- size: function
- cause: animation loop does not observe window focus
- confidence: sure

## A very small fixed step can hang the playground on a built-in preset
- where: apps/playground/src/app/MixPanel.tsx:76 (MixPanel)
- scenario: Open “marks and hits,” leave the dt cap off, and enter 0.000000001 ms as the fixed step. The panel accepts it because it is finite and positive. The preset's count voice has a step callback, so sampling a normal frame at this interval asks blits to execute billions of steps synchronously on the UI thread.
- evidence: read
- severity: low
- size: function
- cause: fixed-step field validates positivity but leaves per-frame work unbounded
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

<!-- done: 10 findings, files read: 10 -->
