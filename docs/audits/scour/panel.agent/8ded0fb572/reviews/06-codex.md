## Disposing the panel from a wake callback can leave the clock held
- where: packages/panel/src/agent.ts:286 (send)
- scenario: An app registers an onWake callback that runs the panel's unmount cleanup when invoked. Clicking Hold invokes wake synchronously inside Watched.hold(), after it installs the hold. The agent's dispose sees its local hold still null. When the callback returns, send stores the new hold on the disposed agent, where no later command can free it.
- evidence: read
- severity: medium
- size: function
- cause: hold acquisition crosses a synchronous teardown boundary
- confidence: sure

## A rotated, nonuniform screen transform draws a circle with the wrong orientation
- where: packages/panel/src/circles.ts:48 (Circles.draw)
- scenario: An app plots a circle of radius 10 and supplies screen(x, y) = { x: 200 - y, y: 100 + 2*x }, a quarter turn with 2× scale on one axis. The displayed ellipse has horizontal radius 20 and vertical radius 10. The mapped boundary has horizontal radius 10 and vertical radius 20.
- evidence: read
- severity: medium
- size: function
- cause: transformed axis lengths assigned to fixed screen axes
- confidence: sure

## A registered shadow wrapper takes precedence over the registered element slotted into it
- where: packages/panel/src/picking.ts:46 (at)
- scenario: A custom element has an open shadow root containing a registered wrapper and a slot. A registered button in the host's light DOM fills that slot. Clicking the button skips it in the composed-path pass because its root is the document, then accepts the wrapper in the shadow root before DOM hit testing can reach the button. The panel selects the wrapper even though the click is on a more specific registered subject.
- evidence: read
- severity: low
- size: function
- cause: shadow-only path pass reverses hit precedence for slotted content
- confidence: sure

## A registry notification can install a watcher after the agent is disposed
- where: packages/panel/src/agent.ts:327 (registry change callback)
- scenario: A caller subscribes to the public Source and disposes the agent when the first mix appears. The registry change callback sends mixes, invoking that teardown, then resumes and calls pickOnly. The sole mix is watched after disposal has removed the previous watcher and registry listener. Repeating dispose does nothing, so the mix stays instrumented and the disposed agent keeps receiving frames.
- evidence: read
- severity: medium
- size: function
- cause: registry handler resumes setup after emitting a teardown-capable event
- confidence: sure

## A panel joining an existing selection gets an empty plot even when history is available
- where: packages/panel/src/agent.ts:373 (subscribe)
- scenario: Pick a subject on a mix with retained history and pause its updates. Mount another Panel against the same agent through the documented Source interface. The new Panel resets its local samples and receives the selected subject in its snapshot, but the snapshot sends no sample reset or backfill. Its plots stay empty while the mix is idle even though selecting the same subject again immediately fills them from history.
- evidence: read
- severity: medium
- size: function
- cause: subscriber snapshot omits selected-subject backfill
- confidence: sure

## A transformed body offsets the subject outline twice
- where: packages/panel/src/outline.ts:22 (Outline.show)
- scenario: A page translates its body 30 px horizontally with CSS. A subject whose client rectangle starts at x=130 is outlined at x=160. The body establishes the fixed overlay's containing block, so the client coordinate is interpreted in body space. The same containing-block mismatch shifts the circle SVG.
- evidence: read
- severity: medium
- fix: packages/panel/src/circles.ts
- size: design
- cause: fixed overlays mounted inside the app's transformed containing block
- confidence: sure

## The page hover outline stays visible when the pointer leaves the document
- where: packages/panel/src/picking.ts:87 (arm)
- scenario: Arm picking and hover a subject along the edge of the viewport, then move directly into browser chrome. No document pointermove follows the last hit. The outline stays over the subject after hover has ended, until the pointer returns and moves, or picking is disarmed.
- evidence: read
- severity: low
- size: function
- cause: arming listens for in-document movement but not pointer exit
- confidence: sure

## The panel labels and draws a one-axis bound as a circle
- where: packages/panel/src/agent.ts:35 (ringOf)
- scenario: Follow the signal guide's example using plot(all, xs, { axes: 1 }) and around({ x: 0, r: 120 }). The mix bounds the voice along a line. The panel marks it as circle-shaped and draws a radius-120 circle centered at y=0, inventing a vertical boundary absent from the mix.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/watch.ts, src/types/watch.ts
- size: design
- cause: ring conversion ignores the dimensionality of the plotted positions
- confidence: sure

## A custom picker cannot return an undefined subject
- where: packages/panel/src/picking.ts:39 (at)
- scenario: Use the supported undefined subject exercised by packages/panel/test/agent.test.ts, and provide a canvas pick function that returns that subject for a hit. The callback type accepts the return value and the mix can select it from the list, but the page picker treats undefined as a miss before consulting ownership. There is no alternate return value for selecting that subject through the hook.
- evidence: read
- severity: low
- fix: packages/panel/src/agent.ts, packages/panel/src/offer.ts, packages/panel/README.md
- size: design
- cause: the same return value represents a subject and a miss
- confidence: sure

## Scrolling leaves a visible outline at the subject's old screen coordinates
- where: packages/panel/src/picking.ts:21 (outline)
- scenario: Hover a subject in a docked panel to outline its DOM element, then scroll the inspected page through a keyboard shortcut or programmatic scroll while the row remains hovered. The fixed overlay keeps the original rectangle. It no longer marks the element until another outline command arrives.
- evidence: read
- severity: medium
- size: function
- cause: the selected subject's client rectangle is measured only when requested
- confidence: sure

## Files read

packages/panel/src/agent.ts
packages/panel/src/circles.ts
packages/panel/src/ids.ts
packages/panel/src/offer.ts
packages/panel/src/outline.ts
packages/panel/src/picking.ts

<!-- done: 10 findings, files read: 6 -->
