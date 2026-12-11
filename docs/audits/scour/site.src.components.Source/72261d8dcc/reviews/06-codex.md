## A GPU demo that recovers still has failed playback controls
- where: site/src/components/Live.tsx:94 (Live)
- scenario: A GPU-backed live demo sets `data-failed`, then its device-loss handler tears down the failed draw and rebuilds it successfully. The stage draws again, but Live ignores the removal of `data-failed`. Pause and the space-bar shortcut remain disabled until the whole Live run restarts.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: mutation handler only handles failure appearing
- confidence: sure

## Returning through browser history can restore the old debug-panel setting
- where: site/src/components/DebugPanel.astro:6 (panel setup)
- scenario: Open the debugging guide without any panel setting, then follow its "Open the debug panel" link. Press Back after the panel opens. If the browser restores the original document from its back-forward cache, the original page still has no panel even though it now reads as enabled on a fresh navigation. The script reads the remembered setting only on its initial execution.
- evidence: read
- severity: low
- fix:
- size: function
- cause: no reconciliation after back-forward cache restore
- confidence: sure

## Pager disappears on static hosts that serve a route without a trailing slash
- where: site/src/components/Pager.astro:8 (current-page lookup)
- scenario: Request `/guides/react` against the repository's static smoke server. It serves the directory's index without a redirect. Pager generates links with a trailing slash and compares them to the unnormalized pathname, so the navigation disappears when it should show the same neighbors as `/guides/react/`.
- evidence: read
- severity: low
- fix:
- size: line
- cause: literal pathname comparison against canonical href
- confidence: sure

## An explicit directory import can show the wrong source file
- where: site/src/components/sourceFiles.ts:36 (resolve)
- scenario: Use the documented Source component on an explainer with `import './widgets/'`, a directory containing `widgets/index.tsx`, and a sibling file `widgets.ts`. The trailing slash selects the directory entry in the app, but the source walker drops it and picks `widgets.ts` before trying `widgets/index.tsx`. The Source section shows the wrong module and misses the directory entry's dependencies.
- evidence: read
- severity: low
- fix:
- size: function
- cause: discards explicit directory suffix before extension lookup
- confidence: sure

## A relative stylesheet import breaks the explainer page's Source section
- where: site/src/components/Source.astro:11 (source glob)
- scenario: Add a normal Vite side-effect import such as `import './plot.css'` to an explainer with a colocated stylesheet, and use the documented Source component for that explainer. The island can import the stylesheet, but the glob excludes it and the source walker throws as if the file were outside the explainer directory. Rendering the page fails instead of showing its source.
- evidence: read
- severity: low
- fix:
- size: function
- cause: source glob excludes valid relative dependencies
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
