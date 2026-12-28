## A renewed wire can leave the previous page's held clock active
- where: packages/panel/src/ui/Panel.tsx:119 (Panel)
- scenario: In a host using the documented wireSource and Panel pairing, refresh the source in place as the remote page is replaced while its clock is held. Until the asynchronous hello gets a snapshot, the old mix picker, plots and enabled clock controls are still presented as live. A hold reading already queued before renewal can even paint after renewal. If the replacement is delayed or fails to answer, that state persists and the controls still send commands over the renewed wire.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: renewal clears only the optimistic seek, leaving reducer state and queued readings intact
- confidence: sure

## A replacement page can inherit an older agent's scrub range
- where: packages/panel/src/ui/Panel.tsx:119 (Panel)
- scenario: An older agent without the optional frontier reports mix 1 held at 60 seconds. Reload through the same wire and let the replacement select its own mix 1 and report a held time of 2 seconds. The matching pick ID bypasses the frontier reset, so the scrub maximum stays at 60 seconds and advertises future history the new clock never visited.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: fallback frontier survives the connection epoch
- confidence: sure

## Collapsing a manually resized panel can leave a window-sized pill
- where: packages/panel/src/ui/Panel.tsx:144 (Panel)
- scenario: Drag the floating window's native resize grip to enlarge it, then collapse it. Native CSS resizing writes the dimensions to the element's inline style in browsers such as Chromium. Both branches render an unkeyed div in the same position, so React reuses that element and its unmanaged inline dimensions override the pill's content sizing.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: shared DOM element retains native resize dimensions
- confidence: sure

## A failed initial subscription leaves the failed panel listening for arm changes
- where: packages/panel/src/ui/Panel.tsx:91 (Panel)
- scenario: Mount another panel on an existing local agent whose picked mix's labelOf throws while collecting the initial snapshot, as exercised in the agent delivery tests. The agent rejects subscribe and the effect never returns its cleanup. The arm follower registered before subscribe remains in the live source's listener set, retaining the failed panel and attempting to dispatch on later pick actions. Retrying the mount accumulates followers.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: effect setup has no rollback for a failed subscription
- confidence: sure

## A layout shift can move the fallback panel off-screen without triggering measurement
- where: packages/panel/src/ui/place.ts:122 (usePlace)
- scenario: On a browser without popovers, mount the panel inside an app's translated container and then let an image or expanding section above that container move it down while the user remains at the same scroll position. The fixed containing block's origin moves and the panel follows it, possibly below the viewport. The window size, scroll position and observed panel dimensions can all stay unchanged, so the correction never runs.
- evidence: read
- severity: low
- fix:
- size: design
- cause: position changes are only measured on viewport events and panel size changes
- confidence: sure

## Reparenting the host can leave the floating panel out of the top layer
- where: packages/panel/src/ui/place.ts:122 (usePlace)
- scenario: An app moves the panel host to another container in a single task, removing and reinserting it. Removal closes the manual popover. When the panel has the same dimensions again by the next rendering update, ResizeObserver has no new size to report. With no scroll or resize, the panel never calls showPopover again and can be covered or displaced by the new host.
- evidence: read
- severity: low
- fix:
- size: function
- cause: reconnection is inferred from size or viewport changes
- confidence: likely

## Files read

packages/panel/src/ui/Clock.tsx
packages/panel/src/ui/Panel.tsx
packages/panel/src/ui/panel.css
packages/panel/src/ui/place.ts
packages/panel/src/ui/time.ts

<!-- done: 6 findings, files read: 5 -->
