## At-rest fade leaves an active duration control whose value it discards
- where: apps/playground/src/app/FadeControls.tsx:44 (fadeNodes)
- scenario: Turn off auto on “over”, enter 600 ms, then choose “at rest, per subject” and click fade → the editor still offers the 600 ms duration but the fade uses only the deadline. The duration should be unavailable for this fade mode.
- evidence: read
- severity: low
- fix: 
- size: line
- cause: duration enabled for an incompatible fade mode
- confidence: sure

## Mix timing settings carry over between compositions
- where: apps/playground/src/app/MixPanel.tsx:63 (MixPanel)
- scenario: Set a 10 ms fixed step and 25 ms cap in one composition, then open another composition with default mix settings in the same playground → the step field shows 10 ms even though the new composition runs at FRAME. Enabling the cap writes 25 ms into the new composition instead of starting with the 50 ms default. The panel should restore settings only within the composition that held them.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/VoiceColumn.tsx
- size: line
- cause: timing refs survive composition switches
- confidence: sure

## A live aim expression using around reads zero across an unplotted stage
- where: apps/playground/src/app/AimField.tsx:60 (AimField)
- scenario: Open a spring composition whose authored expressions do not name `around`, then retarget offset with `(s) => [80 * around(6)(s), 0]` → even at the pointer's center, the target is zero with no error. The live expression should read the same stage positions as the same expression authored on the patch.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/compile.ts, apps/playground/src/blits/player.ts
- size: design
- cause: plotting is decided before live expressions exist
- confidence: sure

## Whole-voice fade timing tooltips are missing from the generated docs
- where: apps/playground/src/app/FadeControls.tsx:24 (described)
- scenario: Run the playground's docs generator and open a live voice's fade controls → the “when” row gets no API description and “over” and “deadline” get only the generic auto hint. They should show the comments that explain when the fade begins, what duration defaults to, and what the deadline does.
- evidence: read
- severity: low
- fix: apps/playground/scripts/docs.mjs
- size: function
- cause: doc generator stops at a reference to an object union
- confidence: sure

## Live controls mark a finished voice's ignored changes as in force
- where: apps/playground/src/app/LivePanel.tsx:61 (LivePanel)
- scenario: Play past a short voice's end while the rest of the composition continues. Select that voice in live mode and press fade → its retained handle still lets the panel offer the action, and the transport reports “live changes in force” even though the handle ignored the fade. Controls should reflect that this handle can no longer take writes.
- evidence: read
- severity: low
- fix:
- size: function
- cause: handle presence used as a writability check
- confidence: sure

## Files read

apps/playground/src/app/AimField.tsx
apps/playground/src/app/FadeControls.tsx
apps/playground/src/app/LiveMix.tsx
apps/playground/src/app/LivePanel.tsx
apps/playground/src/app/MixPanel.tsx
apps/playground/src/app/Transport.tsx
apps/playground/src/app/docs.ts

<!-- done: 5 findings, files read: 7 -->
