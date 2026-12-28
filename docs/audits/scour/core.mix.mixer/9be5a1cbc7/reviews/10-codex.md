## An arc cued from an onWake listener inherits the previous arc’s reduced-motion answer
- where: src/engine/mix/mixer.ts:945 (arc)
- scenario: After a sync, cue an arc with a reduce callback reading a preference currently set to false. In its onWake listener, set the preference to true and cue a second arc. The outer arc still holds false when cueParts finishes its own wake dispatch, so the second arc inherits false and omits the initial reduced-motion interval. The second cue should sample the new preference, as a cue made after the first arc returns would.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: wake dispatch runs before the outer cue releases its reduced-motion snapshot
- confidence: sure

## A mix detached by replacing its join branch cannot project its stopped time
- where: src/engine/mix/mixer.ts:982 (project)
- scenario: On a transport with a history tape, join a second mix after a recorded call, seek back before the join, then make a new call that replaces that branch. The second mix detaches, so it still exposes its stopped now and seq, but project(m.now) tries the live transport’s frame. Branch replacement removes the mix without adding it to transport.dropped, so even while that frame is retained, the lookup throws that the mix is not on the transport. The stopped-time read should use the detached mix.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: stopped-time projection assumes every history-enabled detachment has a drop record
- confidence: sure

## A read callback can add a mix to its own transport
- where: src/engine/mix/mixer.ts:660 (constructor)
- scenario: A shared transport member’s patch lazily creates a second mix on that transport the first time the patch runs. Calling mix(kit, { transport }) from the patch immediately joins the new member and updates the transport’s roster and score index during the read. The callback rule requires the change to throw before it alters the transport, as dropping a member from the same callback does.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: joining a supplied transport skips the in-read guard
- confidence: sure

## A step can drain its own events before a throw rolls them back
- where: src/engine/mix/mixer.ts:1140 (drain)
- scenario: A stateful patch sends an event, then calls a host helper that drains the mix’s events and dispatches them, and then throws. The drain removes the event from the queue before runStep can discard that step’s sends. The failed step’s event has already reached the host. A drain from inside the read should be refused so it cannot consume or publish the in-progress events.
- evidence: read
- severity: low
- fix:
- size: line
- cause: draining mutates the event queue without checking the read scope
- confidence: sure

## Files read

src/engine/mix/mixer.ts

<!-- done: 4 findings, files read: 1 -->
