## Bounds overlay misrepresents circles under unequal axis scaling
- where: packages/panel/src/circles.ts:49 (Circles.draw)
- scenario: An app maps a 2D scene with screen(x, y) returning (2*x, y). A radius-10 bound is drawn 20 px from its center along both axes, so the overlay shows positions 11–20 px above and below the center as inside the bound even though they are outside.
- evidence: read
- severity: medium
- fix: packages/panel/src/circles.ts
- size: function
- cause: one transformed radius used for every direction
- confidence: sure

## Moving into the panel leaves the previous pick outline visible
- where: packages/panel/src/picking.ts:55 (onMove)
- scenario: Arm picking, hover an eligible subject, then move straight into the mounted panel. The subject remains outlined while the pointer is over the ignored panel and no page subject is hovered.
- evidence: read
- severity: low
- fix: packages/panel/src/picking.ts
- size: line
- cause: ignored pointer move skips outline clearing
- confidence: sure

## A negative-size DOMRect leaves an incorrect outline
- where: packages/panel/src/outline.ts:25 (Outline.show)
- scenario: A custom outline returns new DOMRect(100, 100, -20, 30), for example after projecting a box through a flipped axis. The left edge is correctly placed at 80, but CSS rejects the negative width and the box keeps its old width or uses auto instead of spanning 80–100.
- evidence: read
- severity: low
- fix: packages/panel/src/outline.ts
- size: line
- cause: signed rectangle dimensions assigned to CSS sizes
- confidence: sure

## Picking misses a registered element inside an open shadow root
- where: packages/panel/src/picking.ts:40 (at)
- scenario: A component animates a registered button inside its open shadow root. Clicking that button via the default picker hits the retargeted shadow host in document.elementsFromPoint, and the parentElement walk never reaches the registered button.
- evidence: read
- severity: medium
- fix: packages/panel/src/picking.ts
- size: function
- cause: hit testing stops at the document tree
- confidence: sure

## A voice that acquires its bound after the agent sees it stays unbounded in the panel
- where: packages/panel/src/agent.ts:101 (voices)
- scenario: Cue an around voice before the first mix.plot, let the panel list it, then plot the positions. The engine attaches the bound to the same handle, but the cached undefined within leaves the voice marked unbounded. If this is the only bounded voice, the UI disables the circles button, so the button-triggered cache reset cannot help. If circles were already on, the new circle stays missing.
- evidence: read
- severity: medium
- fix: packages/panel/src/agent.ts
- size: function
- cause: mutable bound cached as immutable cue metadata
- confidence: sure

## A subject read through pull is reported as read only by the panel
- where: packages/panel/src/agent.ts:185 (sampleOf)
- scenario: Pick an item whose position the app renders from mix.pull([item], { x: column }). The watched frame records the app's x value in pulled, but the panel ignores it, projects the subject again and labels the trace “read, not shown.” The plotted x can differ from the displayed value if the app also changes the mix before the frame is delivered.
- evidence: read
- severity: medium
- fix: packages/panel/src/agent.ts
- size: function
- cause: sample extraction only checks probed output
- confidence: sure

## A listed undefined subject cannot be selected
- where: packages/panel/src/agent.ts:254 (pickSubject)
- scenario: Use a mix with a single global subject keyed by undefined and list it explicitly in a cue's subjects. The registry returns it and the panel creates a row with a numeric ID, but clicking the row emits a null selection and never samples the subject.
- evidence: read
- severity: medium
- fix: packages/panel/src/ids.ts
- size: design
- cause: valid subject value used as the absence sentinel
- confidence: sure

## A NaN subject's app probes are ignored
- where: packages/panel/src/agent.ts:185 (sampleOf)
- scenario: Use NaN as a numeric subject key for missing IDs. The mix's maps and the panel's ID map recognize the key and the user can select it, but NaN never equals itself with ===, so sampleOf ignores the app's probe and emits a fallback read instead.
- evidence: read
- severity: low
- fix: packages/panel/src/agent.ts
- size: line
- cause: probe matching uses different equality from subject maps
- confidence: sure

## A failing initial subscription leaves a callback registered
- where: packages/panel/src/agent.ts:367 (subscribe)
- scenario: A callback throws while processing its initial mixes event, or labelOf throws when subscribe builds the initial subject list. The caller receives an exception and no unsubscribe function, but subsequent agent events still invoke the registered callback.
- evidence: read
- severity: medium
- fix: packages/panel/src/agent.ts
- size: function
- cause: subscription retained when initial delivery fails
- confidence: sure

## A failed automatic mix selection stays installed after startup
- where: packages/panel/src/agent.ts:342 (registry change callback)
- scenario: An agent already exists with two mixes and no selection. Dispose one mix, leaving a mix whose labelOf throws for a listed subject. Automatic selection sets curId and installs a watch before the throw, so disposal of the first mix surfaces the debugger's exception and the new mix is left partially selected. The constructor's cleanup only covers its own pickOnly call.
- evidence: read
- severity: medium
- fix: packages/panel/src/agent.ts
- size: function
- cause: automatic selection commits state before invoking app code
- confidence: sure

## A throwing arming subscriber prevents disposal from releasing resources
- where: packages/panel/src/agent.ts:346 (dispose)
- scenario: Arm picking, hold a mix, and have a subscriber throw when it receives the arming-off event. dispose disarms picking but the exception aborts teardown before releasing the hold, removing the watch and registry listener, or stopping the subject poll.
- evidence: read
- severity: medium
- fix: packages/panel/src/agent.ts
- size: function
- cause: teardown delivers a callback before cleaning up remaining resources
- confidence: sure

## Invalid rate commands propagate engine exceptions out of the agent
- where: packages/panel/src/agent.ts:306 (send)
- scenario: A Source client acquires a hold then sends a rate command with -1. The hold setter throws a RangeError through send, so the command handler stops before sending the authoritative hold state, unlike rejected step and seek commands.
- evidence: read
- severity: low
- fix: packages/panel/src/agent.ts
- size: line
- cause: rate is forwarded without the other clock commands' rejection handling
- confidence: sure

## Backfill can hang on a finite clock value
- where: packages/panel/src/agent.ts:207 (backfill)
- scenario: Sync a mix with history across two advancing timestamps near 2 ** 60, then select a subject. When from is below now in that range, the distance between representable timestamps exceeds twice the 100 ms increment. Adding the step rounds back to the same t and selection never finishes.
- evidence: read
- severity: low
- fix: packages/panel/src/agent.ts
- size: line
- cause: floating-point loop increment can stop advancing
- confidence: likely

## Stale owner entries override a subject's current mix during a pick
- where: packages/panel/src/agent.ts:268 (owner)
- scenario: Arm picking while mix A lists a subject, then finish its voice and cue the same subject on mix B before the next 500 ms poll. Clicking the subject returns the stale cached owner A without checking either mix's current membership. The agent highlights and samples A instead of B.
- evidence: read
- severity: medium
- fix: packages/panel/src/agent.ts
- size: function
- cause: polled ownership used as authoritative at click time
- confidence: sure

## The panel keeps reporting an external hold after it has been released
- where: packages/panel/src/agent.ts:90 (holdInfo)
- scenario: Hold a mix from one panel and try to hold it from a second, then release from the first. The second panel keeps reporting held elsewhere on every subsequent frame until it retries or switches mixes, even while the clock is running freely.
- evidence: read
- severity: medium
- fix: src/types/watch.ts, src/engine/mix/debug/watch.ts
- size: design
- cause: last acquisition failure cached as live hold state
- confidence: sure

## Files read
packages/panel/src/agent.ts
packages/panel/src/circles.ts
packages/panel/src/ids.ts
packages/panel/src/offer.ts
packages/panel/src/outline.ts
packages/panel/src/picking.ts

<!-- done: 15 findings, files read: 6 -->
