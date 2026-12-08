## The install button's copy confirmation can sit offscreen
- where: site/src/components/CopyCode.astro:96 (inline copy status styling)
- scenario: Open the home page on a narrow phone where the install button wraps onto its own row, then tap the npm command. The button can fit while the space to its right cannot fit the confirmation. The absolutely positioned, nonwrapping status extends past the viewport, hiding some or all of the confirmation until it expires. The result should remain readable at the width where the command can be copied.
- evidence: read
- severity: low
- fix:
- size: line
- cause: status forced outside the button without viewport space
- confidence: sure

## Code-block copy results are only conveyed as changes to the button name
- where: site/src/components/CopyCode.astro:51 (code-block copy feedback)
- scenario: Activate a code block's Copy button with a screen reader, especially when the browser denies clipboard access. The asynchronous result only renames the focused button temporarily, so a reader that does not announce focused-button name mutations gives no feedback. The success or fallback message should be delivered as a status, as it is for the inline install button.
- evidence: read
- severity: low
- fix:
- size: function
- cause: missing live status for code-block buttons
- confidence: sure

## Touch users on hybrid devices get invisible code-block copy buttons
- where: site/src/components/CopyCode.astro:116 (copy button visibility)
- scenario: Use the touchscreen on a convertible whose primary input reports hover support. The touch input has no hover preview, but the Copy button starts transparent and only the primary input's hover capability controls the touch fallback. The user can tap the invisible button by chance, but cannot discover it before tapping.
- evidence: read
- severity: low
- fix:
- size: line
- cause: visibility depends on the primary pointer while the fallback is needed for touch
- confidence: sure

## A JavaScript-spelled import of a TypeScript helper breaks the source panel build
- where: site/src/components/sourceFiles.ts:28 (resolve)
- scenario: An explainer imports `./helper.js` with `helper.ts` beside it. The TypeScript/Vite project can resolve that import, but the source panel tries `helper.js`, `helper.js.ts`, and other paths that retain the wrong suffix, then throws while rendering the page. It should include `helper.ts`.
- evidence: read
- severity: low
- fix:
- size: function
- cause: candidate generation has no JavaScript-to-TypeScript extension substitution
- confidence: sure

## The source panel omits dependencies imported inside expressions and types
- where: site/src/components/sourceFiles.ts:10 (dependencies)
- scenario: An explainer lazy-loads a sibling with `import('./scene')` or references a sibling type with `type Pose = import('./scene').Pose`. The actual import resolves, but the source panel omits that helper and its transitive files unless another static declaration happens to reach it. The panel promises to show every file reached by a relative import.
- evidence: read
- severity: low
- fix:
- size: function
- cause: only top-level import and export declarations are traversed
- confidence: sure

## A trailing slash on a relative directory import breaks the source panel build
- where: site/src/components/sourceFiles.ts:24 (resolve)
- scenario: An explainer imports `./widgets/` and Vite loads `widgets/index.ts`. Source discovery keeps the final empty segment and looks for `widgets//index.ts`, which cannot match the glob key. The page build throws instead of showing the directory entry.
- evidence: read
- severity: low
- fix:
- size: line
- cause: empty path segments survive normalization
- confidence: sure

## A startup exception escapes the live-demo island
- where: site/src/components/Live.tsx:75 (Live)
- scenario: A live module loads successfully but its runner throws during setup. For example, a browser privacy script can throw from canvas context creation after the Get started runner appends its canvas. The load-error state only handles import failures. The setup exception instead reaches React's effect error handling, which can unmount the entire island and its controls. The island should remain present with a startup error, with partial setup unwound by the runner.
- evidence: read
- severity: low
- fix: site/src/live/start-canvas.ts, site/src/live/start/field.ts
- size: function
- cause: startup is outside the component's error handling
- confidence: likely

## A replacement demo inherits permission to animate under reduced motion
- where: site/src/components/Live.tsx:27 (Live)
- scenario: With reduced motion enabled, press Play on one demo, then update the same Live instance's `of` prop to another file. The previous run stops, but the replacement starts automatically because the first file's Play request is still set. The replacement should wait for its own Play request.
- evidence: read
- severity: low
- fix:
- size: function
- cause: playback consent survives file replacement
- confidence: sure

## Files read

site/src/components/CopyCode.astro
site/src/components/DebugPanel.astro
site/src/components/Listing.astro
site/src/components/Live.tsx
site/src/components/Pager.astro
site/src/components/Source.astro
site/src/components/sourceFiles.ts

<!-- done: 8 findings, files read: 7 -->
