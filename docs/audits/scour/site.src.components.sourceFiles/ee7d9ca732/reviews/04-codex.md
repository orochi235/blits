## Live displays a disabled Pause control after a module fails to load
- where: site/src/components/Live.tsx:168 (Live)
- scenario: Open the Start page and have the browser fail to fetch the DOM demo's lazy chunk. The load error appears, but the normal-motion control still says Pause with a pause glyph and stays in the tab order even though the module never ran and the button cannot act.
- evidence: read
- severity: low
- fix: site/src/components/Live.tsx
- size: function
- cause: playback controls ignore the module-load error state
- confidence: sure

## Source can show a TypeScript sibling in place of an explicitly imported JavaScript file
- where: site/src/components/sourceFiles.ts:78 (resolve)
- scenario: An explainer imports `./palette.js` and both `palette.js` and `palette.ts` exist as typecheckable modules with different implementations. The site bundler resolves the existing explicit JavaScript path, but Source picks the TypeScript sibling, links to it and walks its imports. The same ordering issue applies to an existing JSX file with a TSX sibling.
- evidence: read
- severity: medium
- fix: site/src/components/sourceFiles.ts
- size: line
- cause: extension substitution precedes exact-file lookup
- confidence: likely

## Source misses valid CSS imports with comments beside the import keyword
- where: site/src/components/sourceFiles.ts:92 (cssDependencies)
- scenario: In a stylesheet reached from an explainer, write `@import/* shared styles */"./base.css";`. The CSS comment can separate the at-keyword from the quoted URL, but the scanner deletes the comment and then requires whitespace there. The valid import and its transitive dependencies disappear from Source. A normal `@IMPORT "./base.css";` is also skipped by the case-sensitive scanner.
- evidence: read
- severity: low
- fix: site/src/components/sourceFiles.ts
- size: function
- cause: CSS import matching does not follow CSS tokenization
- confidence: sure

## Source mistakes CSS string contents for stylesheet imports
- where: site/src/components/sourceFiles.ts:94 (cssDependencies)
- scenario: An explainer's stylesheet uses `.example::before { content: '@import "theme.css";'; }` to show CSS syntax. Source treats the displayed string as an import and throws during page rendering when no theme.css exists. With a file of that name it lists an unrelated dependency instead.
- evidence: read
- severity: low
- fix: site/src/components/sourceFiles.ts
- size: function
- cause: CSS import matching scans strings as rules
- confidence: sure

## A local JSON import can prevent an explainer page from rendering
- where: site/src/components/Source.astro:14 (text)
- scenario: An explainer imports `./presets.json` to keep its demo data next to the component. The site tsconfig enables JSON imports and the bundler can load the module. Source follows the import but its raw glob never loads JSON, so sourceFiles throws while rendering the page instead of showing the explainer and its source.
- evidence: read
- severity: medium
- fix: site/src/components/sourceFiles.ts
- size: function
- cause: the raw module inventory excludes JSON
- confidence: sure

## Files read

site/src/components/CopyCode.astro
site/src/components/DebugPanel.astro
site/src/components/Listing.astro
site/src/components/Live.tsx
site/src/components/Pager.astro
site/src/components/Source.astro
site/src/components/sourceFiles.ts

<!-- done: 5 findings, files read: 7 -->
