## A throwing arming subscriber leaves the agent partially disposed
- where: packages/panel/src/agent.ts:346 (dispose)
- scenario: Arm page picking and hold a clock, then dispose while a subscriber throws in response to arming becoming false. The page listeners are removed, but the clock stays held and the mix watcher, interval, registry subscription and circle overlay are left active. Disposal should release them even when the callback throws.
- evidence: read
- severity: medium
- fix: packages/panel/src/agent.ts
- size: function
- cause: a subscriber notification interrupts teardown
- confidence: sure

## An initial subscription error leaves the callback subscribed
- where: packages/panel/src/agent.ts:367 (subscribe)
- scenario: Subscribe while the selected mix's label callback throws for a newly added subject → subscribe throws before returning the unsubscribe function, yet future updates still call the registered callback. Failed initialization should leave no subscription behind.
- evidence: read
- severity: medium
- fix: packages/panel/src/agent.ts
- size: function
- cause: registration is not rolled back when snapshot delivery fails
- confidence: sure

## Circle overlays misrepresent bounds under unequal axis scaling
- where: packages/panel/src/circles.ts:49 (Circles.draw)
- scenario: Supply screen coordinates using x * 2 and y * 3 for a bound of radius 10 → the overlay uses a radius of 20 in both directions, but the bound extends 30 pixels vertically.
- evidence: read
- severity: medium
- fix: packages/panel/src/circles.ts
- size: function
- cause: horizontal radius is reused for every direction
- confidence: sure

## Page picking can use an obsolete mix owner
- where: packages/panel/src/agent.ts:268 (page owner hook)
- scenario: With B selected, arm picking while a voice in mix A is the only reason A lists an element. Dispose A before the next subject refresh while B remains live and knows that element only through an earlier pull. Clicking the element in that interval uses the removed mix's cached id and clears the mix and subject selection. Picking should resolve to B.
- evidence: read
- severity: medium
- fix: packages/panel/src/agent.ts
- size: function
- cause: cached owners bypass live registry and subject checks
- confidence: sure

## An around voice can stay unbounded in the panel after the first plot
- where: packages/panel/src/agent.ts:100 (voices)
- scenario: Cue a voice with an around weight, let the panel list it and enable circles, then call mix.plot for the first time. The mix creates the voice's bound, but periodic voice updates still say it is unbounded and never draw its ring until circles are re-enabled or the mix is picked again.
- evidence: read
- severity: medium
- fix: packages/panel/src/agent.ts
- size: function
- cause: the voice cache treats the initial absence of a bound as permanent
- confidence: sure

## The agent cannot select an undefined subject from its own list
- where: packages/panel/src/agent.ts:254 (pickSubject)
- scenario: Use undefined as a subject in a mix, for example by pulling [undefined]. When a watched frame lists it, click its subject row. The agent translates the assigned id back to undefined, reports a null selection, and sends no samples. A listed subject should be selectable by its id.
- evidence: read
- severity: low
- fix: packages/panel/src/agent.ts, packages/panel/src/ids.ts
- size: design
- cause: undefined represents both a valid subject and no selection
- confidence: sure

## Pull-only samples are reported as panel reads
- where: packages/panel/src/agent.ts:185 (sampleOf)
- scenario: Select a particle whose position the app reads every frame with mix.pull. Its recorded row is in frame.pulled, but the agent ignores it, projects another pose, and marks every point as a panel read. The sample should reflect the host's recorded output and identify it as a host read.
- evidence: read
- severity: medium
- fix: packages/panel/src/agent.ts
- size: function
- cause: frame sampling handles probe records only
- confidence: sure

## Moving over the panel leaves the last page subject outlined
- where: packages/panel/src/picking.ts:55 (onMove)
- scenario: Arm the page picker, hover a tracked element, and move directly onto the floating panel. Picking ignores the panel as intended, but the previous subject's box stays visible even though the pointer is over no pickable subject. The page hover outline should clear on entering the ignored panel.
- evidence: read
- severity: low
- fix: packages/panel/src/picking.ts
- size: line
- cause: the ignored-panel early return skips clearing the hover outline
- confidence: sure

## Failed custom picking swallows the click and leaves picking armed
- where: packages/panel/src/picking.ts:60 (onClick)
- scenario: An app-supplied pick callback throws while handling a click, for example when its scene reference was removed after arming. The listener has already canceled and stopped the click, and the throw bypasses disarming, leaving the listeners active for subsequent clicks. The one-shot picker should disarm even if the hit test fails.
- evidence: read
- severity: medium
- fix: packages/panel/src/picking.ts
- size: function
- cause: disarming is conditional on a successful hit test return
- confidence: sure

## Function subjects are held strongly and can change ids after a temporary disappearance
- where: packages/panel/src/ids.ts:9 (Ids.of)
- scenario: Use a function as a subject and keep a reference to it in the app. If it drops out of the lists long enough for pruning, then returns, it gets a different id even though the same live object would keep its id. While listed its identity record also holds it strongly. Callable objects should receive the same weak identity handling as other objects.
- evidence: read
- severity: low
- fix: packages/panel/src/ids.ts
- size: line
- cause: typeof check excludes callable objects
- confidence: sure

## An external hold still appears active after it is released
- where: packages/panel/src/agent.ts:90 (holdInfo)
- scenario: Panel A tries to take the clock while panel B holds it and receives an elsewhere status. B releases it and the host resumes rendering. Every subsequent frame still reports elsewhere to A until A retries taking the clock or repicks the mix. The hold status should reflect that the clock is free.
- evidence: read
- severity: low
- fix: packages/panel/src/agent.ts, src/types/watch.ts, src/engine/mix/debug/watch.ts
- size: design
- cause: external ownership is latched from the previous failed attempt
- confidence: sure

## A stale subject command can select a subject from another mix
- where: packages/panel/src/agent.ts:254 (pickSubject)
- scenario: With a live element selected from mix A's subject list, send a switch to mix B followed by a delayed subject command carrying A's element id. The agent accepts the id because the shared reverse lookup still holds the element, reports it selected in B, and tries to sample B for it even though B has never met it. The stale selection should be ignored or cleared.
- evidence: read
- severity: medium
- fix: packages/panel/src/agent.ts
- size: function
- cause: reverse lookup verifies identity without verifying selection scope
- confidence: sure

## Files read

packages/panel/src/agent.ts
packages/panel/src/circles.ts
packages/panel/src/ids.ts
packages/panel/src/offer.ts
packages/panel/src/outline.ts
packages/panel/src/picking.ts

<!-- done: 12 findings, files read: 6 -->
