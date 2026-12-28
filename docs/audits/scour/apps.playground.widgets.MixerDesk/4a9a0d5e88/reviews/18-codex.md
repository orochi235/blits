## Nested brackets stack toward the strips instead of upward
- where: apps/playground/src/widgets/MixerDesk/layout.ts:53 (layoutOf)
- scenario: Open the Lit story. The crossfade pair is nested inside everything, but depth 1 puts the pair at y=40 and depth 0 puts everything at y=22. The nested bracket appears below the outer bracket, although the playground README says nested groups stack upward.
- evidence: read
- severity: low
- fix: 
- size: line
- cause: SVG y increases with nesting depth
- confidence: sure

## Wide bus labels are cut off at the left edge of the SVG
- where: apps/playground/src/widgets/MixerDesk/MixerDesk.tsx:104 (MixerDesk)
- scenario: Render a desk with a Japanese bus label such as 音量調整出力信号. It is eight graphemes, so it passes the character limit unchanged. At a 12 px CJK glyph advance it is about 96 px wide but is right-aligned at x=46, leaving its beginning outside the SVG. The bus should show a legible label within its gutter.
- evidence: read
- severity: low
- fix:
- size: function
- cause: grapheme count substitutes for rendered width
- confidence: likely

## Leading whitespace removes the group name cue on a narrow bracket
- where: apps/playground/src/widgets/MixerDesk/layout.ts:90 (bracketText)
- scenario: Name a group ` Solo` using the group name field, put one strip in it on a crowded desk, and light it at weight 0.85. The 20 px bracket takes the first grapheme as its name cue, which is a space. SVG collapses the leading whitespace, so the bracket shows only `.85` instead of a visible cue such as `S .85`.
- evidence: read
- severity: low
- fix:
- size: line
- cause: name cue can be whitespace
- confidence: sure

## Selectable strips and brackets omit fault status from their accessible labels
- where: apps/playground/src/widgets/MixerDesk/MixerDesk.tsx:86 (MixerDesk)
- scenario: Tab to the broken strip in the Lit story with a screen reader. The button announces “voice broken” because that is the fixture's name. With an ordinary name such as “lift” and a compile fault, the button still announces only “voice lift” and its pressed state. Sighted users can distinguish the red dashed strip, but the button exposes no equivalent fault state. Group buttons at line 167 have the same omission.
- evidence: read
- severity: low
- fix:
- size: function
- cause: fault state is only encoded visually
- confidence: sure

## Files read

apps/playground/src/widgets/MixerDesk/MixerDesk.module.css
apps/playground/src/widgets/MixerDesk/MixerDesk.stories.tsx
apps/playground/src/widgets/MixerDesk/MixerDesk.tsx
apps/playground/src/widgets/MixerDesk/index.ts
apps/playground/src/widgets/MixerDesk/layout.ts
apps/playground/src/widgets/MixerDesk/types.ts

<!-- done: 4 findings, files read: 6 -->
