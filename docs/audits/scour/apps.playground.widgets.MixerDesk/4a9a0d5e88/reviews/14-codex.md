## Bus names can be cut off at the SVG edge even after truncation
- where: apps/playground/src/widgets/MixerDesk/MixerDesk.tsx:104 (MixerDesk)
- scenario: A localized desk passes the bus label "オーディオ出力" (seven full-width characters). The eight-character limit leaves it intact, but the end-aligned text has only 46 px before the left edge. At ordinary UI font sizes the beginning of the label falls outside the SVG instead of fitting within the bus-label column.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/MixerDesk/MixerDesk.tsx
- size: line
- cause: character-count limit without fitting to measured width
- confidence: likely

## A leading space can erase the name cue from a live group bracket
- where: apps/playground/src/widgets/MixerDesk/layout.ts:90 (bracketText)
- scenario: In the playground, give a one-voice group the name " Crossfade" in the name field, pick a stage subject to light the desk, and view it at minimum strip pitch with group weight 1. The bracket uses the first grapheme, which is a space, leaving only "1" visible. The compact bracket should retain the first visible character of the name alongside the weight.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/MixerDesk/layout.ts
- size: line
- cause: fallback takes a whitespace grapheme as the name cue
- confidence: sure

## A strip and group with the same ID cannot be selected independently
- where: apps/playground/src/widgets/MixerDesk/MixerDesk.tsx:52 (MixerDesk)
- scenario: A caller builds a desk from separately numbered voice and group lists. The first strip and the first group both have ID "1", and the group spans that strip. Clicking either button emits "1". Passing it back as selected marks both buttons pressed, so the caller cannot select just the clicked item.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/MixerDesk/MixerDesk.tsx, apps/playground/src/widgets/MixerDesk/types.ts, apps/playground/src/widgets/MixerDesk/MixerDesk.stories.tsx, apps/playground/src/app/DeskPanel.tsx
- size: design
- cause: selection uses an ID shared across two item kinds
- confidence: sure

## Files read

apps/playground/src/widgets/MixerDesk/MixerDesk.module.css
apps/playground/src/widgets/MixerDesk/MixerDesk.stories.tsx
apps/playground/src/widgets/MixerDesk/MixerDesk.tsx
apps/playground/src/widgets/MixerDesk/index.ts
apps/playground/src/widgets/MixerDesk/layout.ts
apps/playground/src/widgets/MixerDesk/types.ts

<!-- done: 3 findings, files read: 6 -->
