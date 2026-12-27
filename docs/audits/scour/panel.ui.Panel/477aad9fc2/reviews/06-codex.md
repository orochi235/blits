## The floating panel clips its inspection panes in a short viewport
- where: packages/panel/src/ui/panel.css:46 (.bp-window)
- scenario: Open a selected mix in a narrow browser window and shorten the viewport until the wrapped toolbar and history note fill the available height, as can happen with a mobile keyboard open. The window is capped at 100dvh, its body can shrink to zero, and the window clips overflow. The subjects, voices, and plots have no usable scrollport even though the panel is open. The reader should be able to scroll to the panes, as in the short dock.
- evidence: read
- severity: medium
- size: line
- cause: floating overflow clipping with a zero-minimum body
- confidence: sure

## Voice names disappear in the sidebar at phone widths
- where: packages/panel/src/ui/panel.css:193 (.bp-voice)
- scenario: Open the panel in a 240 CSS pixel viewport, such as a 960px desktop viewport at 400% browser zoom, with a named parked voice. The sidebar is capped at 96px including its padding and border. The row also spends 12px on padding and 12px on grid gaps before reserving an intrinsic state column and a 5ch numeric column. The first track can shrink below a glyph or to zero. The name has no usable column even though it is allowed to wrap. The row should reflow so the name, state, and weight remain readable.
- evidence: read
- severity: medium
- size: design
- cause: fixed three-column layout in a width-capped sidebar
- confidence: likely

## Files read

packages/panel/src/ui/panel.css
<!-- done: 2 findings, files read: 1 -->
