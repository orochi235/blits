## Reference documentation examples have no Copy button
- where: site/src/components/CopyCode.astro:50 (code block initialization)
- scenario: Open a reference entry with a fenced example rendered by `Doc.astro`. Its plain `<pre><code>` stays unwrapped and has no Copy button, although CopyCode promises a button on every code block.
- evidence: read
- severity: low
- fix:
- size: line
- cause: selector excludes unhighlighted code blocks
- confidence: sure

## Turning on reduced motion can erase a failed demo's explanation
- where: site/src/components/Live.tsx:103 (Live)
- scenario: Let the in-order demo fail during startup, as exercised by `Live.test.ts`, then turn on reduced motion without having requested Play. Teardown removes the alert and the next effect exits because playback is disallowed. The now-empty stage still shows Run again because `failedFile` is set. The failure explanation should remain visible while the stage is waiting for a retry.
- evidence: read
- severity: low
- fix:
- size: function
- cause: the failed state outlives the alert owned by the run
- confidence: sure

## Extensionless imports of JavaScript brand files break Source rendering
- where: site/src/components/sourceFiles.ts:75 (resolve)
- scenario: In the existing `site/src/explainers/hues.ts`, import `logoHues` from `@brand/hues` without the extension, as the site does for its `@pg/` imports. The alias and normal module resolution reach the existing `brand/hues.js`. Source already loads that file into its raw glob, but checks only the bare path, TypeScript extensions and TypeScript index files, so rendering the source section throws instead of showing the dependency.
- evidence: read
- severity: low
- fix:
- size: function
- cause: extensionless resolution omits supported JavaScript files
- confidence: sure

## Source labels repository dependencies as files from the site
- where: site/src/components/Source.astro:43 (Source)
- scenario: Open Source on the home page. The dependency list includes `brand/hues.js` through `site/src/explainers/hues.ts`, and the summary shows its repository path. The lead-in nevertheless says all the displayed dependencies are from the site, which misidentifies where shared brand code lives.
- evidence: read
- severity: low
- fix:
- size: line
- cause: dependency description predates sources outside the site
- confidence: sure

## Files read

site/src/components/CopyCode.astro
site/src/components/DebugPanel.astro
site/src/components/Listing.astro
site/src/components/Live.tsx
site/src/components/Pager.astro
site/src/components/Source.astro
site/src/components/sourceFiles.ts
<!-- done: 4 findings, files read: 7 -->
