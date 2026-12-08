## The rail logo paints over the focused skip link on desktop
- where: site/src/layouts/Page.astro:57 (Page)
- scenario: Open a docs page in a desktop-width window and press Tab to focus “Skip to the page.” The focused link moves to the upper left, inside the painted area of the rail logo. The later sticky rail paints over the link, obscuring its text and focus indicator. Keyboard users should be able to see the focused bypass control before activating it.
- evidence: read
- severity: medium
- fix: site/src/styles/site.css
- size: line
- cause: focused skip link has no stacking priority over the sticky rail
- confidence: sure

## The final pager step opens a page with no Previous control
- where: site/src/nav.ts:75 (reading)
- scenario: Follow Next from Built on blits. The pager goes to Playground because it includes every entry in extra, but the standalone Playground page renders neither the pager nor the rail. The final step should support walking back to Built on blits, or Playground should be reachable through the rail without being a pager step.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the pager includes a standalone app through the shared extras list
- confidence: sure

## Files read

site/src/layouts/Page.astro
site/src/nav.ts

<!-- done: 2 findings, files read: 2 -->
