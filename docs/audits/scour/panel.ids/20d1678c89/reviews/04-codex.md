## A pick callback that cancels picking can still select a subject and consume the click
- where: packages/panel/src/picking.ts:139 (onClick)
- scenario: A custom pick callback sends the panel's disarm command and returns a listed canvas subject. The handler still prevents the click's default action and selects the returned subject after cancellation. Hover already discards a result returned after cancellation.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: no arming validation after the callback
- confidence: sure

## Pointer capture makes hover disagree with the next refresh
- where: packages/panel/src/picking.ts:127 (onMove)
- scenario: A drag begins on a listed element that captures the pointer, then crosses another listed element while picking is armed. The movement handler outlines the captor from the event path. The next refresh outlines the element under the pointer from hit testing, so continued movement repeatedly switches the selection between the two.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: movement uses the event target while refresh uses coordinates
- confidence: sure

## A throwing row outline leaves the panel reporting that picking is armed after disarming
- where: packages/panel/src/picking.ts:167 (arm)
- scenario: A row is outlined while picking is armed, and the app's outline callback throws when Escape is pressed. Disarming removes the listeners, but leave redraws the row and throws before the arming-off notification. The panel still shows the armed state although page picking has stopped.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: notification follows a redraw that can throw
- confidence: sure

## A transformed document root offsets and scales the subject outline twice
- where: packages/panel/src/outline.ts:22 (show)
- scenario: A page scales its document root for a zoom preview. The subject rectangle already includes the root transform, but the fixed outline is appended inside that transformed root, which establishes a containing block and applies the transform again. The resulting box misses the subject.
- evidence: read
- severity: low
- fix:
- size: function
- cause: viewport rectangle applied in a transformed containing block
- confidence: sure

## Disposing a retained panel leaves its reverse ID table for live objects allocated
- where: packages/panel/src/ids.ts:31 (Ids.prune)
- scenario: An app uses a panel to inspect a long-lived collection of DOM or scene objects and retains the returned panel handle after disposal. The agent calls ids.prune(() => false), but the object branch ignores that predicate and keeps a reverse map entry and WeakRef for every still-live object. The disposed handle continues to retain the table, which can grow with the number of objects visited before disposal.
- evidence: read
- severity: low
- fix: packages/panel/src/agent.ts
- size: function
- cause: disposal uses pruning that preserves live object IDs
- confidence: sure

## A partial frame can plot a later pose under the earlier frame's timestamp
- where: packages/panel/src/samples.ts:35 (sampleOf)
- scenario: A host pulls only x for the picked subject, and a watcher registered before the panel seeks the mix with history before the panel receives that frame. The panel combines the recorded x with y from e.read(subject) at the new playhead, then labels both with the old frame.now. Reading the missing channel at the delivered frame's time would keep the fallback on the same frame.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: fallback read uses the live playhead
- confidence: sure

## Files read

packages/panel/src/ids.ts
packages/panel/src/outline.ts
packages/panel/src/picking.ts
packages/panel/src/pose.ts
packages/panel/src/samples.ts

<!-- done: 6 findings, files read: 5 -->
