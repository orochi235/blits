## The unlit desk fills every tap at full opacity
- where: apps/playground/src/widgets/MixerDesk/MixerDesk.tsx:189 (MixerDesk)
- scenario: Open the Unlit story or open the Desk tab before picking a stage subject. Each tap is filled at the same opacity as a live tap at weight 1 while its meter is empty. The playground README says the desk is drawn unlit without a subject. The tap outline can show the connection without implying full weight.
- evidence: read
- severity: medium
- fix: 
- size: line
- cause: missing level defaults to full tap fill
- confidence: sure

## A narrow live bracket can show only the weight for a named group
- where: apps/playground/src/widgets/MixerDesk/layout.ts:90 (bracketText)
- scenario: In the group name field enter " Echo" with a leading space. Put one strip in the group and use a crowded desk so its bracket is 20 px wide. At weight 0.85 the one-grapheme fallback selects the space. SVG collapses the leading spaces and draws only ".85", losing the name cue the narrow-bracket formatter promises.
- evidence: read
- severity: low
- fix: 
- size: line
- cause: name cue takes the first grapheme before skipping whitespace
- confidence: sure

## Long built-in color rules are cut off inside the rule box
- where: apps/playground/src/widgets/MixerDesk/MixerDesk.tsx:131 (MixerDesk)
- scenario: Choose the linearLight fold for a color channel a voice writes. The flow supplies "color(linearLight)" as the rule, but the desk prints "color(linearLig…". The rule box loses part of the selected mode even though its rule text can be fitted to the box, as the value on the next line already is.
- evidence: read
- severity: low
- fix: 
- size: line
- cause: fixed character cutoff on rule names
- confidence: sure

## The offset readout drops digits from the second coordinate
- where: apps/playground/src/widgets/MixerDesk/MixerDesk.tsx:150 (MixerDesk)
- scenario: In a composition with an offset keys patch, set both coordinates to -12000 at a key and seek to that key with a subject picked. The desk receives "-12000.0, -12000.0" but shows "-12000.0, -1200…". The documented x, y readout loses the second coordinate's magnitude at a glance. The text fitting runs after the numeric string has already been clipped.
- evidence: read
- severity: low
- fix: 
- size: line
- cause: hard character cutoff before fitting a numeric value
- confidence: sure

## Files read

apps/playground/src/widgets/MixerDesk/MixerDesk.module.css
apps/playground/src/widgets/MixerDesk/MixerDesk.stories.tsx
apps/playground/src/widgets/MixerDesk/MixerDesk.tsx
apps/playground/src/widgets/MixerDesk/index.ts
apps/playground/src/widgets/MixerDesk/layout.ts
apps/playground/src/widgets/MixerDesk/types.ts

<!-- done: 4 findings, files read: 6 -->
