## Switching the Controls story to a different desk leaves a nonexistent item selected
- where: apps/playground/src/widgets/MixerDesk/MixerDesk.stories.tsx:56 (Picking)
- scenario: Select warm on the lit desk and switch the desk control to crowded. The readout still says warm while every strip is unselected. Switching back also restores the obsolete selection. The readout and selected item should stay in sync with the desk being shown.
- evidence: read
- severity: low
- fix:
- size: function
- cause: selection survives a desk replacement that removes the selected id
- confidence: sure

## Hovering or selecting a strip erases the buses underneath it
- where: apps/playground/src/widgets/MixerDesk/MixerDesk.module.css:59 (.strip:hover .hit and .strip.picked .hit)
- scenario: Hover over or select warm in the Lit story. Its hit rectangle gets a surface fill and is painted over all four horizontal buses, interrupting them across that column even where the strip has no tap. The buses should stay visible through a highlighted strip so readers can follow them to their rule boxes.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/MixerDesk/MixerDesk.tsx
- size: function
- cause: opaque highlighting painted above the bus lines
- confidence: sure

## The desk exposes selection clearing only to pointer users
- where: apps/playground/src/widgets/MixerDesk/MixerDesk.tsx:47 (MixerDesk)
- scenario: In the Lit story, focus a strip, press Enter, then try to restore the initial none selection using only the keyboard. The group and strip handlers can only select an id, while clicking SVG background can emit null. Keyboard users should be able to clear the selection too.
- evidence: read
- severity: low
- fix:
- size: function
- cause: selection clearing is bound only to a background click
- confidence: sure

## Narrow brackets discard live group levels entirely
- where: apps/playground/src/widgets/MixerDesk/MixerDesk.tsx:95 (MixerDesk)
- scenario: Open the Lit story at width 360. The crossfade pair has a level of 1, but the bracket shows only the abbreviated label and its hover title contains only the full label. The group level should remain readable even when the bracket cannot fit the full label and number together.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: truncated label branch and tooltip both omit the level
- confidence: sure

## Long folded values spill out of the rule box and onto the bus
- where: apps/playground/src/widgets/MixerDesk/MixerDesk.tsx:83 (MixerDesk)
- scenario: A bus supplies a folded vector value such as "-12345678.9, -12345678.9". The full text is right-aligned within the fixed 94-pixel box and extends left past the swatch area and box edge at normal UI font sizes. The readout should stay within its allotted area and expose the full value on demand.
- evidence: read
- severity: low
- fix:
- size: function
- cause: unbounded text in a fixed-width readout
- confidence: likely

## Truncating labels can leave a broken emoji or split an accented letter
- where: apps/playground/src/widgets/MixerDesk/layout.ts:71 (clipped)
- scenario: Give a bus the label "Output🎚️ A". The eight-character cap slices at seven UTF-16 code units, leaving only the emoji's high surrogate before the ellipsis. The label should truncate at a complete visible character.
- evidence: read
- severity: low
- fix:
- size: function
- cause: truncation uses UTF-16 code units instead of grapheme boundaries
- confidence: sure

## Files read

apps/playground/src/widgets/MixerDesk/MixerDesk.module.css
apps/playground/src/widgets/MixerDesk/MixerDesk.stories.tsx
apps/playground/src/widgets/MixerDesk/MixerDesk.tsx
apps/playground/src/widgets/MixerDesk/index.ts
apps/playground/src/widgets/MixerDesk/layout.ts
apps/playground/src/widgets/MixerDesk/types.ts

<!-- done: 6 findings, files read: 6 -->
