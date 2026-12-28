## Restoring a page whose URL says `?panel=off` can turn the panel on
- where: site/src/components/DebugPanel.astro:64 (pageshow handler)
- scenario: Open a page with `?panel=off`, follow a link, and enable the panel on the next page with `?panel`. Go back until the browser restores the original page from its back-forward cache. Its URL still says `?panel=off`, but the restore handler mounts the panel from the stored preference. Loading that same address fresh turns it off.
- evidence: read
- severity: low
- fix: —
- size: function
- cause: cache restores bypass the explicit URL option
- confidence: sure

## The React demo can collapse its stage while restarting after a scroll
- where: site/src/components/Live.tsx:98 (Live run effect)
- scenario: On the React guide, scroll the running card demo out of view and then return from below. Cleanup pins the stage to its old height, but the restart removes that pin before `guides/react.ts` schedules the cards in a separate React root. The stage temporarily holds only the counters, so the returning stage can shrink above the viewport and move the surrounding text until the cards commit.
- evidence: read
- severity: low
- fix: —
- size: function
- cause: pinned height released before the new output mounts
- confidence: likely

## Direct requests for the built index file lose the reading-order links
- where: site/src/components/Pager.astro:8 (reading-order lookup)
- scenario: Open the built site at `/guides/react/index.html` on a static server that serves the file directly, as the site's smoke server does. The React guide renders, but Pager compares `/guides/react/index.html/` against `/guides/react/`, finds no match, and omits both links.
- evidence: read
- severity: low
- fix: —
- size: line
- cause: file and directory URLs are normalized differently
- confidence: sure

## An extensionless type import can break the Source block even though it typechecks
- where: site/src/components/sourceFiles.ts:76 (resolve)
- scenario: Put a type in `site/src/explainers/widget.d.ts` and reference it with `import type { Widget } from './widget'` from an explainer shown by Source. TypeScript resolves the type and the bundler erases the import. The source glob includes the declaration file, but the walk never tries `widget.d.ts`, so rendering the page throws.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: declaration files missing from extension lookup
- confidence: sure

## CSS content can be mistaken for an import and break the site build
- where: site/src/components/sourceFiles.ts:94 (cssDependencies)
- scenario: An explainer imports a stylesheet with `code::before { content: '@import "theme.css"'; }` to illustrate CSS syntax. The CSS renders the text without importing anything, but the source walk treats it as a dependency and throws when there is no adjacent `theme.css`.
- evidence: read
- severity: low
- fix: —
- size: function
- cause: the import scan matches inside CSS strings
- confidence: sure

## Source omits stylesheets imported with an uppercase CSS at-rule
- where: site/src/components/sourceFiles.ts:94 (cssDependencies)
- scenario: Use `@IMPORT url("./base.css");` in a stylesheet imported by an explainer. The CSS at-rule is case-insensitive, so the build applies the stylesheet, but the case-sensitive walk leaves `base.css` out of the Source block.
- evidence: read
- severity: low
- fix: —
- size: line
- cause: case-sensitive CSS at-rule match
- confidence: sure

## Files read

site/src/components/CopyCode.astro
site/src/components/DebugPanel.astro
site/src/components/Listing.astro
site/src/components/Live.tsx
site/src/components/Pager.astro
site/src/components/Source.astro
site/src/components/sourceFiles.ts

<!-- done: 6 findings, files read: 7 -->
