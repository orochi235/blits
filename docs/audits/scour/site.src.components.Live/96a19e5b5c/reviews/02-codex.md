## Rapid repeat copies clear the newest feedback early
- where: site/src/components/CopyCode.astro:16 (copy)
- scenario: Click Copy successfully, wait one second, then click it again → the first click's timer erases the second click's confirmation after only half a second. The latest result should remain visible for its own feedback interval.
- evidence: read
- severity: low
- fix: —
- size: function
- cause: overlapping reset timers
- confidence: sure

## The focus prompt claims a manually paused demo will resume on focus
- where: site/src/components/Live.tsx:77 (Live)
- scenario: Pause a demo, then switch to another window → the controls change to “Paused — focus to resume.” When focus returns, the demo remains paused because its held state is still true. The focus prompt should reflect the manual pause and the need to press Play.
- evidence: read
- severity: low
- fix: —
- size: line
- cause: focus status takes precedence over manual pause
- confidence: sure

## A late module import can replace the currently requested demo
- where: site/src/components/Live.tsx:36 (Live)
- scenario: Render Live with demo A and update its `of` prop to B before A's dynamic import finishes → if B resolves first and A resolves last, A replaces B and stays mounted until another prop change. The mounted demo should follow the current `of` prop.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: superseded imports can still update state
- confidence: sure

## A failed demo import leaves an empty stage with working-looking controls
- where: site/src/components/Live.tsx:36 (Live)
- scenario: Open a guide on a connection where its separately loaded demo chunk fails → the rejection goes unhandled, the stage remains empty, and Run again changes only the run counter. The component should show the load failure and let the reader retry loading the demo.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: import rejection has no visible error or retry path
- confidence: sure

## Listing exposes the checker-only preamble in CRLF checkouts
- where: site/src/components/Listing.astro:23 (Listing)
- scenario: Run the site from a Windows checkout with Git converting line endings to CRLF and open the Three guide → the separator in `snippets/guides/three/meshes.ts` becomes `// ---\r` after splitting on LF. The exact match fails, so the listing exposes declarations meant only for the typechecker.
- evidence: read
- severity: low
- fix: —
- size: line
- cause: line splitting retains carriage returns
- confidence: sure

## Source can treat an import in a comment as a real dependency
- where: site/src/components/Source.astro:34 (Source)
- scenario: Add a comment such as `// To use the alternative, import { demo } from './alternate';` to an explainer shown with Source → if the file does not exist, the docs renderer throws. If it exists, the listing incorrectly claims the explainer uses it.
- evidence: read
- severity: low
- fix: —
- size: function
- cause: import detection searches comments and code alike
- confidence: sure

## Source omits valid relative import forms from its dependency listing
- where: site/src/components/Source.astro:34 (Source)
- scenario: Lazy-load a local explainer helper with `import('./helper')` or use a double-quoted relative import → the helper loads in the demo but is missing from Source's claimed full source listing.
- evidence: read
- severity: low
- fix: —
- size: function
- cause: import scan accepts only a subset of module syntax
- confidence: sure

## Source cannot resolve a relative import through an index.tsx
- where: site/src/components/Source.astro:25 (resolve)
- scenario: Move an explainer's child React component into `widget/index.tsx` and import it with `from './widget'` → the module is available in the source glob, but expanding Source's dependencies throws during page rendering because the resolver only tries `index.ts`.
- evidence: read
- severity: low
- fix: —
- size: line
- cause: missing TSX directory entry candidate
- confidence: sure

## The pager leads to a final page with no Previous link
- where: site/src/components/Pager.astro:10 (Pager)
- scenario: Follow Next from Built on blits to Playground → the sequence ends on a standalone layout without the pager. A reader opening Playground directly cannot use Previous to reach Built on blits, even though both pages are adjacent in the declared reading order.
- evidence: read
- severity: low
- fix: site/src/pages/playground.astro
- size: design
- cause: reading order includes a page outside the shared layout
- confidence: sure

## Live ignores reduced-motion changes while the page is open
- where: site/src/components/Live.tsx:24 (Live)
- scenario: Open the examples with the system motion preference off, then enable reduced motion without reloading → currently running stages keep animating, and later stages can autoplay as they enter the viewport. The demos should respect the new preference and wait for Play.
- evidence: read
- severity: low
- fix: —
- size: function
- cause: motion preference is sampled only at mount
- confidence: sure

## Live can act on a stale visibility entry when the observer batches updates
- where: site/src/components/Live.tsx:42 (Live)
- scenario: An enter and a subsequent exit for the stage reach the same observer delivery → the callback reads only the enter, so an offscreen demo starts or keeps running until another threshold crossing. The most recent entry should determine whether the demo runs.
- evidence: read
- severity: low
- fix: —
- size: line
- cause: observer callback discards later entries
- confidence: likely

## The debug panel silently fails to open when its module fails to load
- where: site/src/components/DebugPanel.astro:33 (panel startup)
- scenario: Visit a guide with `?panel` while a stale deployment or an interrupted connection prevents the panel chunk from loading → the preference is saved but the panel never appears. The page gives no indication that the requested panel failed to load.
- evidence: read
- severity: low
- fix: —
- size: function
- cause: panel startup promise has no rejection handler
- confidence: sure

## Keyboard users lose focus when starting a reduced-motion demo
- where: site/src/components/Live.tsx:98 (Live)
- scenario: With reduced motion enabled, tab to a demo's Play button and press Enter → React removes the focused button and replaces it with a new control group. Focus falls back to the page, so the reader cannot immediately use the keyboard to pause from the same control.
- evidence: read
- severity: low
- fix: —
- size: function
- cause: activating Play replaces the focused control
- confidence: sure

## Files read

site/src/components/CopyCode.astro
site/src/components/DebugPanel.astro
site/src/components/Listing.astro
site/src/components/Live.tsx
site/src/components/Pager.astro
site/src/components/Source.astro

<!-- done: 13 findings, files read: 6 -->
