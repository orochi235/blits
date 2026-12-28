## A leading space can erase the group name cue on a live narrow bracket

- where: apps/playground/src/widgets/MixerDesk/layout.ts:90 (bracketText)
- scenario: Enter ` Solo` in the Group panel's name field for a group holding one strip, light the desk at weight 0.85, and narrow it to minimum strip pitch. The 20 px bracket takes the first grapheme, which is a space, so the visible label is just `.85`. It should retain a visible name cue alongside the level.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the fallback uses the first grapheme without skipping leading whitespace
- confidence: sure

## The voice button omits the voice's fault and live weight from its accessible information

- where: apps/playground/src/widgets/MixerDesk/MixerDesk.tsx:86 (MixerDesk)
- scenario: In the Lit story, tab to the broken voice with a screen reader. The button exposes “voice broken” and its selection state, but its fault flag and weight of 0.00 are rendered in a separate SVG group with no accessible association to the button. At the corresponding stop in a live desk, a screen-reader user cannot tell whether the voice faulted or simply has zero weight. The voice control should expose the status and weight that identify the same strip visually.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the interactive group and the visual status are separate, and the button label includes only the voice name
- confidence: sure

## Wide bus labels are cropped at the left edge of the desk

- where: apps/playground/src/widgets/MixerDesk/MixerDesk.tsx:104 (MixerDesk)
- scenario: Render a bus labeled `ミキサー出力音量` with the normal UI font size. The eight graphemes pass the character cap, but their combined width exceeds the 46 px to the left of the end anchor. The SVG crops the start of the label. The cell should fit or visibly truncate the label within its allotted width.
- evidence: read
- severity: low
- fix:
- size: function
- cause: the bus label has a grapheme cap without a rendered-width constraint
- confidence: likely

## Files read

apps/playground/src/widgets/MixerDesk/MixerDesk.module.css
apps/playground/src/widgets/MixerDesk/MixerDesk.stories.tsx
apps/playground/src/widgets/MixerDesk/MixerDesk.tsx
apps/playground/src/widgets/MixerDesk/index.ts
apps/playground/src/widgets/MixerDesk/layout.ts
apps/playground/src/widgets/MixerDesk/types.ts
<!-- done: 3 findings, files read: 6 -->
