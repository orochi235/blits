## Failed subscription initialization leaves its callback registered
- where: packages/panel/src/agent.ts:367 (subscribe)
- scenario: A subscriber throws while processing any initial event, or a selected mix's label callback throws while the initial subjects event is built. The caller receives no unsubscribe function, but the agent retains the callback and invokes it again on future events.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: registration before fallible initialization without rollback
- confidence: sure

## Disposing an armed agent can leave its hold, watcher, and timer running
- where: packages/panel/src/agent.ts:346 (dispose)
- scenario: Hold a mix, arm page picking, and subscribe a callback that throws on the disarming event. Calling dispose removes the picking listeners, then the event throws before the agent releases the clock, detaches its watcher and registry listener, or clears its interval.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: synchronous notification before teardown completes
- confidence: sure

## A voice bounded after it is first listed stays unbounded in the panel
- where: packages/panel/src/agent.ts:102 (voices)
- scenario: Enable circles and list an around-weight voice before the mix first calls plot or place. The engine adds the voice's bound in placesOf, but subsequent voice lists still report bounded false and the circle stays missing until the user toggles circles or switches mixes.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: mutable bound cached with immutable cue metadata
- confidence: sure

## Page picking can select a mix that has already been removed
- where: packages/panel/src/agent.ts:269 (picking owner hook)
- scenario: Arm picking with multiple mixes, with A selected and B owning a visible subject. Remove B while leaving its element in the DOM, then click that element before the next subject poll. The stale owner ID passes through to pickMix, which clears A, and pickSubject emits a subject with no mix.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: cached owner trusted after registry removal
- confidence: sure

## A listed undefined subject cannot be selected
- where: packages/panel/src/agent.ts:254 (pickSubject)
- scenario: Cue a mix with subjects [undefined], or probe undefined while watching a mix keyed by undefined. The panel lists the subject with a numeric ID, but choosing that ID clears selection and produces no plot or weights.
- evidence: read
- severity: low
- fix: packages/panel/src/ids.ts, packages/panel/src/picking.ts
- size: design
- cause: valid subject value doubles as the missing-selection sentinel
- confidence: sure

## A selected NaN subject loses its ID when its list entry expires
- where: packages/panel/src/agent.ts:174 (sendSubjects)
- scenario: Pick a numeric NaN subject, then have the host stop listing or reading it. Once it leaves the subject list, the next prune drops its ID even though it remains selected. An outline command using that ID clears the outline, and a late subscriber receives a different ID for the same selection.
- evidence: read
- severity: low
- fix:
- size: line
- cause: strict equality used with SameValueZero subject keys
- confidence: sure

## A throwing custom picker can leave page clicks intercepted
- where: packages/panel/src/picking.ts:62 (onClick)
- scenario: Arm picking and click the page while the app's supplied picker throws, for example during scene replacement. The click is already canceled and the exception bypasses disarming, so subsequent page clicks continue to be intercepted until the user cancels picking.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: one-shot listener teardown follows fallible hit testing
- confidence: sure

## Moving the pointer into the panel leaves the previous page outline visible
- where: packages/panel/src/picking.ts:55 (onMove)
- scenario: While armed, hover a pickable element and then move directly into the mounted panel. The ignored pointer move leaves the last outline visible on the page even though the pointer is no longer on a pickable subject.
- evidence: read
- severity: low
- fix:
- size: line
- cause: ignored pointer move skips hover cleanup
- confidence: sure

## Bounds draw at the wrong size with unequal horizontal and vertical scaling
- where: packages/panel/src/circles.ts:49 (Circles.draw)
- scenario: Supply screen(x, y) = { x: 2 * x, y } for a scene stretched horizontally. A radius-five bound should extend ten client pixels horizontally and five vertically, but the overlay extends ten in both directions.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: horizontal scale applied to both dimensions
- confidence: sure

## Negative DOMRect dimensions produce an invalid outline size
- where: packages/panel/src/outline.ts:27 (Outline.show)
- scenario: An app returns new DOMRect(100, 40, -30, 20) from its outline callback, for example after a drag from right to left. The rectangle's left edge is 70, but CSS rejects the assigned negative width and the outline uses its previous or automatic width.
- evidence: read
- severity: low
- fix:
- size: line
- cause: signed rectangle dimensions passed directly to CSS
- confidence: sure

## Backfill can loop forever at large finite mix times
- where: packages/panel/src/agent.ts:207 (backfill)
- scenario: Give a mix 10,000 ms of history, sync at 2 ** 61 and then at 2 ** 61 + 4096, and pick a subject. Backfill starts at the earlier time, where adding 100 rounds back to the same number. The loop never reaches the later time and blocks the page.
- evidence: read
- severity: low
- fix:
- size: function
- cause: floating-point loop increment can make no progress
- confidence: sure

## Disposed agents retain the subjects from their last owner scan
- where: packages/panel/src/agent.ts:354 (dispose)
- scenario: Keep an agent reference after disposing it, then remove the mixes and their scene objects. The agent's last owners map still strongly references every subject it had listed, and stopping the polling interval means that map will never be replaced.
- evidence: read
- severity: low
- fix:
- size: function
- cause: teardown leaves strong subject references in selection caches
- confidence: sure

## Subscribers can change the tags reported by subsequent voice events
- where: packages/panel/src/agent.ts:124 (voices)
- scenario: A subscriber sorts or splices the tags array in a voice event, whose protocol type exposes a mutable array. The mutation affects the cached tags, so a second subscriber or a later voice refresh receives altered cue metadata.
- evidence: read
- severity: low
- fix:
- size: line
- cause: event payload aliases the persistent metadata cache
- confidence: sure

## Files read

packages/panel/src/agent.ts
packages/panel/src/circles.ts
packages/panel/src/ids.ts
packages/panel/src/offer.ts
packages/panel/src/outline.ts
packages/panel/src/picking.ts
<!-- done: 13 findings, files read: 6 -->
