## Removing the Turkish dotted-I mark leaves canonically equivalent filter text unmatched
- where: packages/panel/src/ui/Panel.tsx:27 (folded)
- scenario: A subject labeled `İ\u0301` and a search for `í` should match under the filter's documented dotted-I treatment. The label becomes decomposed `i\u0301` after dot removal, while the search remains composed `í`, so the subject is hidden.
- evidence: read
- severity: low
- fix: packages/panel/test/swap.test.ts
- size: line
- cause: normalization precedes removal of a combining mark
- confidence: sure

## A renewed connection can keep the previous page's scrub range
- where: packages/panel/src/ui/Panel.tsx:119 (Panel subscription)
- scenario: Keep a mounted Panel on a wireSource and refresh it after reconnecting to an older agent whose held reading omits frontier. If both page snapshots pick the same numeric mix ID, the previous page's 60-second maximum survives a new held snapshot at 2 seconds. The range offers times the replacement page never visited. The renewal clears the pending seek but leaves the old frontier and any queued clock reading intact.
- evidence: read
- severity: medium
- fix: packages/panel/test/scrub.test.ts
- size: function
- cause: renewal leaves clock state from the previous connection
- confidence: sure

## A failed source subscription leaks the panel's arm listener
- where: packages/panel/src/ui/Panel.tsx:91 (Panel subscription effect)
- scenario: Mount a Panel on a wireSource whose first hello throws while the wire is disconnected, as exercised by the wire tests. The effect has already registered its arm listener with follow. Because the effect throws before returning its cleanup, the listener and React dispatch stay retained as long as the source stays alive, including after a later remount.
- evidence: read
- severity: medium
- fix: packages/panel/test/swap.test.ts
- size: function
- cause: subscription setup has no rollback
- confidence: sure

## Reparenting the host can leave the floating panel out of the top layer
- where: packages/panel/src/ui/place.ts:122 (usePlace)
- scenario: After the pill has been measured, move its shadow host synchronously under a same-size container with a transform. Removing the host closes its popover, and reattaching can leave the pill's measured size unchanged. With no resize or scroll, again never reopens it, so the panel stays out of the top layer and can move or be covered with its new host.
- evidence: read
- severity: medium
- fix: packages/panel/test/place.test.ts
- size: function
- cause: reattachment is detected only through size or viewport events
- confidence: likely

## The non-popover placement fallback misses layout shifts without a scroll or resize
- where: packages/panel/src/ui/place.ts:131 (usePlace)
- scenario: In a browser without popovers, embed the floating panel in a transformed container and expand a banner above that container. The fixed containing block moves down while the panel's box size and viewport stay the same. No observer remeasures the origin, so the window can move partially or completely below the viewport until a later interaction.
- evidence: read
- severity: medium
- fix: packages/panel/test/place.test.ts
- size: design
- cause: element size observation does not track containing-block position
- confidence: sure

## Panning a zoomed viewport can keep showing the same half of the window
- where: packages/panel/src/ui/place.ts:159 (usePlace)
- scenario: On a 400 px layout viewport, put the pill at x=200, open it as a 400 px window, then zoom until 200 px are visible. Opening retains x=200 in kept. At every visual viewport offset from 0 through 200, onScreen clamps that stored x to the viewport's left edge. As the reader pans, the window moves with them, so panning never exposes the right half. The saved pill position needs to be bounded for the open window in the layout viewport before placing it within the zoomed view.
- evidence: read
- severity: medium
- fix: packages/panel/test/place.test.ts
- size: function
- cause: visual clamping starts from a position outside the layout bounds
- confidence: sure

## A paused mix without a tape advertises playback that cannot run
- where: packages/panel/src/ui/Panel.tsx:227 (Notes)
- scenario: Sync a mix with no history, set its own rate to zero, and hold it in the panel. The note says “playback available while held,” but changing the hold rate only scales the host sync gaps, so the zero-rate mix still cannot advance. Its step control is disabled and it has no tape to seek on.
- evidence: read
- severity: low
- fix: packages/panel/src/agent.ts, packages/panel/src/protocol.ts
- size: design
- cause: the note treats a failed step capability check as proof playback remains available
- confidence: sure

## Files read
packages/panel/src/ui/Clock.tsx
packages/panel/src/ui/Panel.tsx
packages/panel/src/ui/panel.css
packages/panel/src/ui/place.ts
packages/panel/src/ui/time.ts

<!-- done: 7 findings, files read: 5 -->
