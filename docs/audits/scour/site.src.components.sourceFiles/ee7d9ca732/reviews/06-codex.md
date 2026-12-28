## The source listing can show a TypeScript sibling in place of the imported JavaScript file
- where: site/src/components/sourceFiles.ts:78 (resolve)
- scenario: An explainer uses an explicit `./chart.js` import during a JS-to-TS migration when both `chart.js` and `chart.ts` exist. Vite can load the exact JS file, but Source picks the TS sibling and traverses its dependencies. The same ordering applies to explicit JSX when a TSX sibling exists.
- evidence: read
- severity: low
- fix: site/src/components/sourceFiles.ts
- size: line
- cause: extension substitution precedes exact matches
- confidence: likely

## A CSS string containing example import syntax can break the source listing
- where: site/src/components/sourceFiles.ts:94 (cssDependencies)
- scenario: An explainer imports a stylesheet that prints an example with `.example::before { content: "@import './theme.css'"; }`. Source treats the string as an import and throws if that illustrative path does not exist, even though the stylesheet compiles and loads.
- evidence: read
- severity: low
- fix: site/src/components/sourceFiles.ts
- size: function
- cause: import regex scans string contents
- confidence: sure

## A comment immediately after a CSS import keyword hides a real dependency
- where: site/src/components/sourceFiles.ts:92 (cssDependencies)
- scenario: A stylesheet uses `@import/* base colors */"./base.css";`. CSS tokenization separates the at-keyword and the string, but Source removes the comment then requires whitespace after `@import`. The browser uses the base stylesheet and the Source listing omits it.
- evidence: read
- severity: low
- fix: site/src/components/sourceFiles.ts
- size: function
- cause: whitespace-dependent matching after comment removal
- confidence: sure

## A package stylesheet import is treated as a missing explainer file
- where: site/src/components/sourceFiles.ts:98 (cssDependencies)
- scenario: A local explainer stylesheet imports `@weasel-js/labkit/styles.css` with CSS `@import`, using the same package stylesheet that Explainer.tsx currently imports from TypeScript. The dependency walker turns the CSS form into `./@weasel-js/labkit/styles.css` and throws. The TypeScript form leaves the installed package out of the source listing and succeeds.
- evidence: read
- severity: low
- fix: site/src/components/sourceFiles.ts
- size: function
- cause: CSS import resolution treats package specifiers as local-only
- confidence: likely

## GitHub links can open a different revision from the source displayed on the page
- where: site/src/components/Source.astro:30 (source links)
- scenario: A commit changes an explainer on main while the previous static site is still deployed, or its deployment fails. The Source panel continues to show the deployed build's code, but both its entry and dependency links resolve to main, where the file can already have changed or moved.
- evidence: read
- severity: low
- fix: .github/workflows/site.yml
- size: function
- cause: mutable branch link for a build-time snapshot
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
