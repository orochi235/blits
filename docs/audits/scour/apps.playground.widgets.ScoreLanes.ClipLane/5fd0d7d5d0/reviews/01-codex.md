## Clips outside the time viewport lose their keyboard selection target
- where: apps/playground/src/widgets/ScoreLanes/ClipLane.tsx:150 (ClipLane)
- scenario: In Controls, set duration to 1 s and tab to the spin clip, which starts at 2 s. Its label is hidden from assistive technology and only handles mouse presses. The keyboard button has empty polygon geometry, so there is no visible focus target on the lane. The lane label should provide a visible keyboard selection target when the body is outside the viewport.
- evidence: read
- severity: medium
- size: function
- cause: selection semantics attached only to the body polygon
- confidence: sure

## The selected clip's menu can be entirely outside the SVG
- where: apps/playground/src/widgets/ScoreLanes/ClipLane.tsx:162 (ClipLane)
- scenario: Use a score with labelWidth set to 0 and select any clip. With no group brackets menuRight is -4 and the foreignObject runs from x=-32 to x=-6, making grouping and hatch actions inaccessible by pointer. A selected clip needs an onscreen menu even when the label column is collapsed.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/ClipLane.tsx, apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx
- size: function
- cause: menu placement assumes a minimum label width
- confidence: sure

## Post-hatch can cover the score before time zero
- where: apps/playground/src/widgets/ScoreLanes/ClipLane.tsx:202 (ClipLane)
- scenario: Give a clip a visible end before zero and enable freezeAfter. The trailing hatch begins at scale.x(end), goes into the label column, and can run off the left edge. It should begin at time zero when the entire clip precedes the viewport.
- evidence: read
- severity: low
- size: line
- cause: trailing hatch only clamps the right endpoint of the clip
- confidence: sure

## Pass sliders omit Home and End
- where: apps/playground/src/widgets/ScoreLanes/ClipHandles.tsx:76 (ClipHandles)
- scenario: Focus wave's passes slider in Arrangement and press Home to set the minimum. Its handler delegates to nudge, which ignores Home and End, even though the slider exposes both endpoints. The keys should reach the smallest and largest allowed stops.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/ClipHandles.tsx, apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx, apps/playground/src/widgets/ScoreLanes/drag.ts
- size: function
- cause: slider only has incremental key handling
- confidence: sure

## Bounded fade sliders omit Home and End
- where: apps/playground/src/widgets/ScoreLanes/ClipHandles.tsx:50 (ClipHandles)
- scenario: Focus wave's fade-in slider and press Home to clear its fade or End to fill the available fade room. Both keys are ignored because its handler only handles arrow nudges.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/ClipHandles.tsx, apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx
- size: function
- cause: bounded fade uses incremental-only key editing
- confidence: sure

## An unsnappable open loop loses its continuation arrow
- where: apps/playground/src/widgets/ScoreLanes/ClipHandles.tsx:101 (ClipHandles)
- scenario: Render an open clip with a positive pass duration and stops set to an empty array. The empty array suppresses its editable range, and the passive continuation arrow also goes missing because that requires a nonpositive pass duration. The open clip should still show its continuation.
- evidence: read
- severity: low
- size: line
- cause: passive arrow condition ignores empty stop lists
- confidence: sure

## The skipped clip in Groups still accepts loop and fade edits
- where: apps/playground/src/widgets/ScoreLanes/ClipLane.tsx:213 (ClipLane)
- scenario: In Groups, tab to flash's passes control and press Right. The dashed outline grows by one pass even though flash was skipped by the fit. The README specifies that the dashed outline is shown at its natural length and has no edit action. Both fade handles also accept edits.
- evidence: read
- severity: medium
- size: line
- cause: unconditional handle rendering for a skipped clip
- confidence: sure

## Ending an open loop from the keyboard drops focus
- where: apps/playground/src/widgets/ScoreLanes/ClipHandles.tsx:79 (ClipHandles)
- scenario: Tab to pulse's end-loop button in Arrangement and press Enter. The edit makes the clip finite, so the focused SVG group unmounts and the newly rendered passes slider has no focus transfer. Keyboard users lose their place when trying to make a follow-up passes edit.
- evidence: read
- severity: medium
- size: function
- cause: mutually exclusive controls replace the focused DOM node
- confidence: sure

## The Stories own the scrub time instead of seeking a blits clock
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.stories.tsx:113 (usePlayhead)
- scenario: Scrub Arrangement or Groups and the cursor changes React state, or Forge args in Controls. No mix or voice receives a seek and there is no mix in the debug panel for the demo's cursor. CLAUDE.md requires demo scrubbing to use blits seek and the cursor to read the mix or voice time.
- evidence: read
- severity: medium
- size: design
- cause: story harness stores its own playhead instead of seeking
- confidence: sure

## The committed story edit shows a different fade from its drag preview
- where: apps/playground/src/widgets/ScoreLanes/story-edits.ts:42 (editClips)
- scenario: In Arrangement, extend wave's fade-in to 1500 ms and drag its right edge back from two passes to one. The preview keeps the 1500 ms fade as part of the new polygon, then release silently changes it to 1000 ms in story state and the slopes jump. Preview and commit should render the same passes edit.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/story-edits.ts, apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx
- size: function
- cause: only the commit clamps the fade when applying a passes edit
- confidence: sure

## The open-loop arrow intercepts the fade-in handle near the viewport edge
- where: apps/playground/src/widgets/ScoreLanes/ClipHandles.tsx:79 (ClipHandles)
- scenario: In Controls, set the duration to 1 s and inspect pulse, which starts at 1 s with a zero-length fade-in. With lane height 16, the arrow hit rectangle covers x=982 through 998 and y=top-6 through top+10. It is painted above the fade-in circle at x=1000, y=top and takes pointer presses on the circle's left edge, while the rest of that circle is largely clipped by the SVG boundary. Move or separate the hit targets so the visible fade control can reliably start a fade edit.
- evidence: read
- severity: low
- size: function
- cause: open-end arrow and clamped fade handle are laid out independently
- confidence: sure

## No hatch can restore a hatch from the owning group
- where: apps/playground/src/widgets/ScoreLanes/ClipLane.tsx:38 (menuItems)
- scenario: Set a group's hatch to before and override a member to after. The member now enables No hatch because its current hatch is explicit. Choosing it removes the member's override and immediately displays the group's before hatch. The menu should describe the inherited result of clearing the override.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/ClipLane.tsx, apps/playground/src/widgets/ScoreLanes/index.ts, apps/playground/src/blits/clip.ts
- size: design
- cause: the menu only knows whether the current hatch is inherited
- confidence: sure

## Negative-time fade-in handles enter the label column
- where: apps/playground/src/widgets/ScoreLanes/ClipHandles.tsx:25 (ClipHandles)
- scenario: Render a clip that starts before zero and continues into view with its fade-in already complete at zero. The body is clipped at the time origin, but the fade-in control is placed at the negative fade completion time. It lands over the lane label or outside the SVG, where a keyboard user can tab to an invisible control. The fade control should respect the same time viewport as the body.
- evidence: read
- severity: low
- size: line
- cause: fade-in position lacks the body's lower viewport clamp
- confidence: sure

## Files read
apps/playground/src/widgets/ScoreLanes/ClipHandles.tsx
apps/playground/src/widgets/ScoreLanes/ClipLane.tsx
apps/playground/src/widgets/ScoreLanes/ScoreLanes.stories.tsx
apps/playground/src/widgets/ScoreLanes/keys.ts
apps/playground/src/widgets/ScoreLanes/story-edits.ts
<!-- done: 13 findings, files read: 5 -->
