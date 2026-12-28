## A renewed connection can keep the previous page’s forward scrub limit
- where: packages/panel/src/ui/Panel.tsx:119 (Panel)
- scenario: A host keeps its docked panel mounted and calls `wireSource.refresh()` after replacing the page. Both pages have one picked mix with the same numeric id and use an older agent that omits `hold.frontier`. If the replacement snapshot is already held at 500 ms, the previous page’s 10 s frontier survives: renewal only clears the pending seek, the equal-id pick does not reset the frontier, and the held reading only raises it. The slider offers times the replacement clock has never visited.
- evidence: read
- severity: medium
- fix: 
- size: line
- cause: fallback frontier survives connection renewal
- confidence: sure

## A failed send leaves the scrubber showing an unexecuted seek
- where: packages/panel/src/ui/Clock.tsx:58 (useScrub)
- scenario: A host’s wire fails while sending a seek, then resumes delivering held readings without an acknowledgment for that command. The seek handler installs its optimistic position before calling `send`, so a thrown send leaves that position in place until another seek, a release, or a renewal. The slider should fall back to the reported position when the send fails.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: optimistic seek has no send-failure cleanup
- confidence: sure

## A thrown opening snapshot leaks the panel’s arm subscription
- where: packages/panel/src/ui/Panel.tsx:91 (Panel)
- scenario: An app’s `labelOf` throws while the agent builds the opening snapshot for a panel. The agent removes its failed subscriber and rethrows from `subscribe`. The panel already registered with `follow`, but has yet to return its effect cleanup. If an error boundary recovers and mounts another panel against the same live source, the old dispatch remains registered and continues receiving arm updates.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: effect setup acquires a subscription before a throwing operation
- confidence: sure

## A reattached floating panel can stay outside the top layer
- where: packages/panel/src/ui/place.ts:122 (usePlace)
- scenario: A host moves the mounted panel subtree into a container with paint containment in the same task. Removing the subtree closes the manual popover. The element and its measured size can remain identical across rendering steps, so the effect and ResizeObserver need not run, and no scroll or resize is necessary. The panel stays outside the top layer until a later trigger, where its new ancestor can clip it.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: popover recovery depends on geometry notifications
- confidence: likely

## A floating panel over a modal dialog can be visible but unusable
- where: packages/panel/src/ui/Panel.tsx:167 (Panel)
- scenario: With a native modal dialog already open, mount the debugger in its usual host under the document root. Its manual popover can appear over the dialog, but the host is outside the modal’s subtree and remains inert. The debugger’s buttons cannot receive clicks or keyboard focus even though they are painted above the app. The closed pill has the same problem.
- evidence: read
- severity: medium
- fix: packages/panel/src/ui/place.ts, packages/panel/src/mount.tsx
- size: design
- cause: visual top-layer placement leaves the debugger in the inert tree
- confidence: sure

## Mix-list grid labels round nonzero intervals or frequencies to zero
- where: packages/panel/src/ui/time.ts:21 (gridText)
- scenario: A mix uses the 0.001 ms grid exercised in `test/engine/time/grid.test.ts` and the picker labels it `grid 0 ms · 1000000/s`, even though zero disables the grid. The month-long grid exercised in the same test file instead displays a frequency of `0/s`. The picker should preserve a nonzero interval and frequency for enabled grids.
- evidence: read
- severity: low
- fix: 
- size: function
- cause: fixed decimal rounding erases nonzero values
- confidence: sure

## Files read

packages/panel/src/ui/Clock.tsx
packages/panel/src/ui/Panel.tsx
packages/panel/src/ui/panel.css
packages/panel/src/ui/place.ts
packages/panel/src/ui/time.ts
<!-- done: 6 findings, files read: 5 -->
