## Strip and group buttons repeatedly select while Space is held
- where: apps/playground/src/widgets/MixerDesk/MixerDesk.tsx:60 (MixerDesk button)
- scenario: Give MixerDesk an onSelect callback and hold Space on a focused strip or group. Selection fires on the initial keydown and on each auto-repeated keydown. A Space activation of a button should run the callback once on release, as a single click does.
- evidence: read
- severity: low
- fix: —
- size: function
- cause: Space activates directly on every keydown
- confidence: sure

## Faulted strips and groups expose the same accessible name as healthy ones
- where: apps/playground/src/widgets/MixerDesk/MixerDesk.tsx:86 (MixerDesk)
- scenario: Navigate the Unlit story's broken strip with a screen reader, or select a faulted voice after a compile error in the playground. The fault appears visually as danger-colored text and a dashed line, but the button's accessible name only contains the voice label. The same omission affects faulted groups, so the user cannot learn the desk's fault status from either control.
- evidence: read
- severity: low
- fix: —
- size: line
- cause: fault status only affects CSS classes
- confidence: sure

## A leading space can hide the group name on a narrow live bracket
- where: apps/playground/src/widgets/MixerDesk/layout.ts:90 (bracketText)
- scenario: Name a group " Solo" in the playground and give it a single strip at the 24 px pitch used in crowded desks. With the subject picked and the group at level 1, the 20 px bracket has room for a one-grapheme name cue. The function uses the leading space, which SVG collapses, leaving only the weight. The bracket should show the S cue alongside the weight.
- evidence: read
- severity: low
- fix: —
- size: line
- cause: name fitting counts leading whitespace as a visible cue
- confidence: sure

## Fitted labels can overflow after a hidden desk is shown
- where: apps/playground/src/widgets/MixerDesk/MixerDesk.tsx:28 (FittedText)
- scenario: Mount a desk with a long strip or bracket label in a kept-mounted tab panel while the panel is hidden with display:none. The SVG text has no measurable length during the layout effect. When the panel opens at the same width with the same labels and its fonts already loaded, neither effect dependency changes and there is no font-load event to trigger another measurement. The label can spill into the neighboring row on reveal instead of fitting its slot.
- evidence: read
- severity: low
- fix: —
- size: function
- cause: fitting only reacts to text, allocated room, and font loading
- confidence: likely

## The fitted bus readout cuts off part of the authored value before measuring
- where: apps/playground/src/widgets/MixerDesk/MixerDesk.tsx:150 (MixerDesk)
- scenario: Use the documented swatch and value fields for a bus displaying a translucent color as "rgba(20,30,40,.5)". The 12-character cut removes part of the last channel and the opacity before FittedText can measure and fit the string. The full folded value is present only in the hover title, so the desk cannot show the opacity in its readout even when the text can be fitted.
- evidence: read
- severity: low
- fix: —
- size: line
- cause: a fixed character cap runs before pixel fitting
- confidence: sure

## Files read

apps/playground/src/widgets/MixerDesk/MixerDesk.module.css
apps/playground/src/widgets/MixerDesk/MixerDesk.stories.tsx
apps/playground/src/widgets/MixerDesk/MixerDesk.tsx
apps/playground/src/widgets/MixerDesk/index.ts
apps/playground/src/widgets/MixerDesk/layout.ts
apps/playground/src/widgets/MixerDesk/types.ts

<!-- done: 5 findings, files read: 6 -->
