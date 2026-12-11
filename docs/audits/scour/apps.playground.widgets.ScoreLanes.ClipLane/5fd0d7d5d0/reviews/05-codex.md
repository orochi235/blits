## The fade-in slider can announce two different lengths for a group-cut clip
- where: apps/playground/src/widgets/ScoreLanes/ClipHandles.tsx:60 (ClipHandles)
- scenario: In Groups, select settle and use End on its fade-in slider to set 900 ms. Move settle right by 100 ms with the body’s ArrowRight shortcut. The cut stays at 4200 ms, so the fade-in handle is drawn at 800 ms and the slider reports a maximum and numeric value of 800 ms, but its value text says 900 ms. Assistive technology should get the effective handle value, with the requested fade identified separately if it is exposed.
- evidence: read
- severity: low
- fix:
- size: line
- cause: unclamped fade value text
- confidence: sure

## A pending clip cannot be selected from its lane
- where: apps/playground/src/widgets/ScoreLanes/ClipLane.tsx:98 (ClipLane)
- scenario: In the playground, place a voice after an open-ended voice so its placement is pending. Clicking its “waiting for placement” label bubbles to the score’s background handler and clears the selection. The label also has no keyboard target. The lane should let the user select the waiting voice for inspection, just as the label does when a placed clip has no visible body.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: pending branch omits label selection
- confidence: sure

## The clip menu offers hatch edits that motion voices ignore
- where: apps/playground/src/widgets/ScoreLanes/ClipLane.tsx:35 (menuItems)
- scenario: Open the playground’s spring retarget preset, select the spring lane, and choose Hatch before. The edit is saved as the voice’s freeze setting, but clipOf discards freeze for motion patches. The lane shows no hatch and the reopened menu still says No hatch. The menu should omit or disable unsupported hatch actions.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/ScoreLanes/index.ts, apps/playground/src/blits/clip.ts
- size: design
- cause: clip menu has no hatch capability
- confidence: sure

## The story playhead scrubs a time owned by the harness
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.stories.tsx:113 (usePlayhead)
- scenario: Scrub Arrangement or Groups. The harness updates a React number, and in Controls it writes the Forge playhead arg. No blits seek occurs and the playhead does not reflect a mix that the debug panel can seek. CLAUDE.md requires demos to use blits time and route scrubbing through blits.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: harness owns score time
- confidence: sure

## The arrangement accepts a circular wait through an any-join
- where: apps/playground/src/widgets/ScoreLanes/story-edits.ts:25 (editLink)
- scenario: In Arrangement, Alt-drag wave’s pass handle to the end half of drift to make wave.end wait on drift.end. Drift already waits on either wave.end or settle.end, so settle still gives the wait a way out. Then Alt-drag settle’s pass handle to the end half of wave. Now both alternatives for drift.end depend on drift.end. The cycle check accepts the second edit because revisiting wave.end returns false, which it treats as an independent alternative. It should keep the prior links when the second edit closes the last way out.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: recursive revisit treated as a resolved dependency
- confidence: sure

## An open-loop arrow steals part of the previous lane’s fade target
- where: apps/playground/src/widgets/ScoreLanes/ClipHandles.tsx:42 (ClipHandles)
- scenario: In arrangement Controls, set laneHeight to 16 and duration to 2000, then focus wave’s fade-in slider and press End. Wave’s two fade controls clamp to x=996, so fade-in moves to y=37. Pulse’s 16-unit arrow box spans x=982–998 and y=38–54. It is painted later, so pressing the lower portion of wave’s visible fade handle starts pulse’s end gesture. Each control should receive presses within its visible target.
- evidence: read
- severity: low
- fix:
- size: function
- cause: arrow hit box taller than its lane allocation
- confidence: sure

## Arrangement’s anchored clips stay put when their dependencies move
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.stories.tsx:121 (useEdits)
- scenario: In Arrangement, drag wave’s body one second later. Spin is marked anchored and its start links to wave’s end. The connector moves on the wave side, but spin still starts at 2000 ms, before wave’s new end. The demo should recompute the dependent position so the link continues to represent its stated wait.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/story-edits.ts
- size: design
- cause: clip geometry is independent of its placement links
- confidence: sure

## Files read

apps/playground/src/widgets/ScoreLanes/ClipHandles.tsx
apps/playground/src/widgets/ScoreLanes/ClipLane.tsx
apps/playground/src/widgets/ScoreLanes/ScoreLanes.stories.tsx
apps/playground/src/widgets/ScoreLanes/keys.ts
apps/playground/src/widgets/ScoreLanes/story-edits.ts

<!-- done: 7 findings, files read: 5 -->
