## Hovering or selecting a strip erases the buses behind it
- where: apps/playground/src/widgets/MixerDesk/MixerDesk.module.css:59 (strip hover and picked styles)
- scenario: Select “warm” in Lit. Its full-height hit rectangle becomes opaque and is painted after all the buses, breaking each horizontal line across the selected column, including the scale and color buses that warm taps. The highlight should preserve the visible signal path through both tap circles.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/MixerDesk/MixerDesk.tsx
- size: line
- cause: opaque highlight over bus layer
- confidence: sure

## The Controls story retains a selection after switching to a desk without it
- where: apps/playground/src/widgets/MixerDesk/MixerDesk.stories.tsx:55 (Picking)
- scenario: In Controls, select warm and switch to crowded. The same Picking instance retains its state, so it reports “picked: warm” while no strip or group can be selected with that id. The readout should clear when the selected item disappears.
- evidence: read
- severity: low
- fix:
- size: function
- cause: selection state outlives desk membership
- confidence: sure

## Keyboard users cannot clear a selection
- where: apps/playground/src/widgets/MixerDesk/MixerDesk.tsx:46 (MixerDesk)
- scenario: In Lit, tab to a voice and press Enter. Clicking the empty SVG can return the story to “picked: none,” but activating the selected button again only selects it again and there is no keyboard action to return to the unselected state.
- evidence: read
- severity: low
- fix:
- size: function
- cause: clear action bound only to background click
- confidence: sure

## Compact brackets silently hide live group weights
- where: apps/playground/src/widgets/MixerDesk/MixerDesk.tsx:95 (MixerDesk)
- scenario: In Controls, reduce the lit desk width to 160. The crossfade pair spans a 44 px bracket and gets seven characters of room. Its label drops the live weight entirely, and its tooltip only gives the name. Users can no longer read the group's weight even though the live sample still contains it.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: truncation discards the weight and tooltip omits it
- confidence: sure

## Long folded values spill out of their rule boxes
- where: apps/playground/src/widgets/MixerDesk/MixerDesk.tsx:82 (MixerDesk)
- scenario: An offset bus returning `-1000000.0, -1000000.0` is rendered at the right edge of its fixed 94 px rule box. The full 10 px numeric string extends left out of the box and into the strip columns, where selection highlighting can cover it. The readout should stay legible within its own area.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/MixerDesk/layout.ts
- size: function
- cause: unconstrained value text in fixed-width box
- confidence: sure

## Wide strip names can run into group brackets or off the top of the desk
- where: apps/playground/src/widgets/MixerDesk/MixerDesk.tsx:146 (MixerDesk)
- scenario: A strip named `WWWWWWWWWWWW` passes the 13-character cap unchanged. The rotated 12 px text is wider than the roughly 86 px available above the ungrouped label baseline and clips at the SVG edge. With a group, it extends into the bracket area. The label should fit its allocated band.
- evidence: read
- severity: low
- fix:
- size: function
- cause: character cap ignores rendered text width
- confidence: sure

## Truncation can split an emoji into malformed text
- where: apps/playground/src/widgets/MixerDesk/layout.ts:71 (clipped)
- scenario: Name a strip `abcdefghijkl🎵solo`. The 13-character cap slices off the first 12 letters and half of the emoji's surrogate pair before adding the ellipsis. The visible label contains a broken character where the intact emoji or ellipsis should appear.
- evidence: read
- severity: low
- fix:
- size: function
- cause: truncation by UTF-16 code units
- confidence: sure

## Files read

apps/playground/src/widgets/MixerDesk/MixerDesk.module.css
apps/playground/src/widgets/MixerDesk/MixerDesk.stories.tsx
apps/playground/src/widgets/MixerDesk/MixerDesk.tsx
apps/playground/src/widgets/MixerDesk/index.ts
apps/playground/src/widgets/MixerDesk/layout.ts
apps/playground/src/widgets/MixerDesk/types.ts

<!-- done: 7 findings, files read: 6 -->
