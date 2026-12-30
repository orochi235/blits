## Clearing one hover can strand every later pointer outline
- where: packages/panel/src/ui/Side.tsx:29 (useOutline)
- scenario: A mouse and pen hover separate rows. The app's agent outline callback throws when clearing the mouse exposes the pen's outline. Filtering both rows out aborts the loop before clearing the pen, and the mouse remains in the hover map even though the agent removed it. On unmount the cleanup loop can similarly stop at the first exception, leaving a later viewer's outline active.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: hover bookkeeping and later clears depend on each send returning normally
- confidence: sure

## A collapse off is missing from the pick button's pending state
- where: packages/panel/src/ui/arm.ts:53 (publish)
- scenario: Press pick over a delayed connection, collapse, then reopen before the page answers. The collapse has already sent an off after the original on, but the reopened button still shows pressed and the next press sends another off. The UI should show the outstanding off and let that next press arm picking again.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the closing map affects ownership only
- confidence: sure

## A lost collapse acknowledgment can prevent disarming on later collapses
- where: packages/panel/src/ui/arm.ts:59 (publish)
- scenario: Arm picking, collapse while the connection drops the named off, then reopen. Press pick to cancel and press again to arm, and let both regular commands receive their modern acknowledgments. The old closing entry still excludes the viewer even after its new on is confirmed. Collapse again and the page stays armed, so clicks can still be intercepted while the panel is closed.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: an old closing sequence masks newer confirmed ownership
- confidence: sure

## Leaving one panel hides its in-flight circles toggle from the other panels
- where: packages/panel/src/ui/arm.ts:139 (leave)
- scenario: With two panels sharing a delayed source, turn circles on from the first and unmount it before the reply. The second panel's button falls back to off even though the on is still in flight and teardown sends no circles command. A press on the second panel sends a duplicate on instead of canceling the outstanding request.
- evidence: read
- severity: low
- fix:
- size: line
- cause: leaving drops circles requests along with teardown-owned arms
- confidence: sure

## A refreshed wire can leave a stationary hover without an outline
- where: packages/panel/src/ui/Side.tsx:39 (useOutline)
- scenario: Use a wire whose refresh delivers renewed and the replacement agent's snapshot in one batch. The new agent lists the same row ID under a stationary pointer. React keeps the row and the hook sees the same Source and listed ID, so it sends no outline to the new agent until the pointer leaves and re-enters.
- evidence: read
- severity: low
- fix: packages/panel/src/ui/Panel.tsx
- size: function
- cause: outline transfer tracks source identity but misses connection renewal
- confidence: sure

## A new wire subscriber can display the previous subject's voice weights
- where: packages/panel/src/ui/state.ts:54 (reduce)
- scenario: Pick another subject through a delayed wire and open a second panel on that source after the picked event arrives but before its voices event. The existing panel clears the old weights. The wire snapshot sends the new pick followed by the cached voices for the old subject, and the new panel displays their weights as the new subject's.
- evidence: read
- severity: low
- fix: packages/panel/src/wire.ts
- size: function
- cause: wire replay retains subject-specific weights that live reduction invalidates
- confidence: sure

## Files read

packages/panel/src/ui/Side.tsx
packages/panel/src/ui/arm.ts
packages/panel/src/ui/panel.css
packages/panel/src/ui/state.ts

<!-- done: 6 findings, files read: 4 -->
